import type { CodeLanguage, IRunRequest, IRunResult } from '@/types';
import type { ICodeRunner } from './code-runner';
import { isBasicPython } from '@/features/lesson/python-support';
import workerSource from './pyodide-worker.js?raw';
import harness from './trace.py?raw';

// No allow-same-origin: the learner's code has no access to the site's notes or storage.
// A fresh realm and a fresh Python filesystem per run. Only static runtime files may load.
const framePage = `<!doctype html><meta http-equiv="Content-Security-Policy"
content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob: https://cdn.jsdelivr.net/pyodide/v0.27.7/full/; worker-src blob:; connect-src https://cdn.jsdelivr.net/pyodide/v0.27.7/full/;">
<script>
addEventListener('message', function boot(e) {
  if(e.source !== parent || !e.ports[0]) return;
  removeEventListener('message',boot);
  const port = e.ports[0];
  try {
    const url = URL.createObjectURL(new Blob([e.data.worker],{type:'text/javascript'}));
    const task = new Worker(url);
    task.onmessage = event => port.postMessage(event.data);
    task.onerror = () => port.postMessage({type:'failed',error:'Worker unavailable'});
    task.postMessage(e.data.cell);
  } catch(err) { port.postMessage({type:'failed',error:String(err)}); }
});
</script>`;

export function explainError(stderr: string) {
  const hints = [
    ['AttributeError', '检查点号左侧的数据类型。例如 join 属于字符串，用分隔符.join(列表)。'],
    ['ModuleNotFoundError', '这个包不在基础解释器中。请在本机项目环境安装依赖后运行。'],
    ['TypeError', '检查参数类型。用 type() 确认类型，join 的每一项都必须是字符串。'],
    ['IndexError', '检查下标是否越界。第一个元素的下标是 0。'],
    ['KeyError', '请检查字典里是否存在这个键，留意大小写。'],
    ['NameError', '检查变量名是否拼错，定义它的上一段代码也需要一起运行。'],
    ['ValueError', '检查输入值或拆分后的元素个数，确认文本能转换为目标类型。'],
    ['ZeroDivisionError', '请先判断除数是否为零。'],
    ['IndentationError', '检查缩进，同一层统一使用四个空格。'],
    ['SyntaxError', '检查上一行和当前行的引号、括号、冒号。'],
    ['FileNotFoundError', '本次运行使用空的临时文件系统，不会自动读取电脑上的文件。'],
    ['EOFError', '程序在等待 input()。在编辑区填写输入，每行对应一次 input()。'],
  ] as const;
  const lastLine = stderr.trimEnd().split('\n').pop() ?? '';
  return hints.find(([name]) => lastLine.startsWith(name + ':'))?.[1] ?? '查看最后一行错误类型和 practice.py 中的行号。';
}

export class PyodideRunner implements ICodeRunner {
  readonly id = 'pyodide';
  readonly capabilities = { languages: ['python'] as const, realExecution: true, requiresNetwork: true, supportsStdin: true };
  supports(language: CodeLanguage) { return language === 'python'; }
  async run(req: IRunRequest): Promise<IRunResult> {
    const began = Date.now();
    const base = { stdout: '', stderr: '', simulated: false, runnerId: this.id, durationMs: 0 };
    if (!this.supports(req.language)) return { ...base, status: 'unsupported' };
    if (req.signal?.aborted) return { ...base, status: 'cancelled' };
    if (req.originalCode === req.code && !isBasicPython(req.code)) {
      return { ...base, status: 'unsupported', message: '这个示例需要完整项目环境。' };
    }
    return new Promise<IRunResult>((resolve) => {
      const frame = document.createElement('iframe');
      const {port1, port2} = new MessageChannel();
      let done = false;
      const finish = (status: IRunResult['status'], detail: Partial<IRunResult> = {}) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        req.signal?.removeEventListener('abort', cancel);
        port1.close();
        frame.remove();
        resolve({ ...base, status, durationMs: Date.now() - began, ...detail });
      };
      const cancel = () => finish('cancelled');
      const loadError = (error: string) => finish('error', {
        message: 'Python 解释器未能启动。首次运行需联网访问 jsDelivr，请检查网络后重试，或复制到本机运行。',
        stderr: error,
      });
      let timer = setTimeout(() => loadError('加载超时'), 45000);
      req.signal?.addEventListener('abort', cancel, {once:true});
      port1.onmessage = ({data}) => {
        if (done) return;
        if (data?.type === 'ready') {
          clearTimeout(timer);
          timer = setTimeout(() => finish('timeout', {message:'程序已停止，请检查是否有无限循环。'}), req.timeoutMs ?? 6500);
        } else if (data?.type === 'result') {
          const r = data.result;
          if (typeof r?.stdout !== 'string' || typeof r.stderr !== 'string' || !Array.isArray(r.trace)) return loadError('输出格式异常');
          finish(r.ok ? 'success' : 'error', {
            stdout:r.stdout, stderr:r.stderr, trace:r.trace,
            message:r.ok ? (!r.stdout ? '执行完成。想看到值时请使用 print()。' : undefined) : explainError(r.stderr),
          });
        } else if (data?.type === 'failed') loadError(String(data.error));
      };
      frame.hidden = true;
      frame.title = 'Python 临时运行环境';
      frame.setAttribute('sandbox','allow-scripts');
      frame.onload = () => frame.contentWindow?.postMessage({
        worker: workerSource, cell: { code:req.code, stdin:req.stdin ?? '', harness }
      }, '*', [port2]);
      frame.srcdoc = framePage;
      document.body.appendChild(frame);
    }).catch((): IRunResult => ({...base,status:'error',message:'此浏览器无法启动 Python 运行环境。'}));
  }
}

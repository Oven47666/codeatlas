import { useEffect, useRef, useState } from 'react';
import { useAdapters } from '@/app/adapters-context';
import { RunOutputPanel } from '@/components/code/RunOutput';
import { challenges, requestFor, matchesExample } from '@/features/lesson/challenges';
import type { IRunResult } from '@/types';

interface Feedback { index: number; result: IRunResult; passed: boolean }

export function PracticeLab({ lessonId }: { lessonId: string }) {
  const items = challenges[lessonId];
  const { runner } = useAdapters();
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState(() => items?.map(item => item.starter) ?? []);
  const [passed, setPassed] = useState<boolean[]>([]);
  const [feedback, setFeedback] = useState<Feedback>();
  const [warning, setWarning] = useState('');
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => {
    controller.current?.abort();
    controller.current = null;
  }, []);
  const item = items?.[index];
  if (!item || !items) return null;
  const draft = drafts[index] ?? '';
  const shown = item.examples[feedback?.index ?? 0]!;
  const python = typeof shown.expected === 'string';
  function clear() { setFeedback(undefined); setWarning(''); }
  function edit(text: string) {
    clear();
    setDrafts(old => old.map((v, i) => i === index ? text : v));
    setPassed(old => { const next = [...old]; next[index] = false; return next; });
  }
  async function check() {
    if (!item || busy || !draft.trim()) return;
    const c = new AbortController();
    controller.current = c;
    clear();
    setBusy(true);
    try {
      for (const [n, example] of item.examples.entries()) {
        const result = await runner.run({ ...requestFor(example, draft), signal: c.signal });
        if (controller.current !== c) return;
        if (c.signal.aborted) { setWarning('已停止，草稿已保留。'); return; }
        if (result.simulated || result.status === 'unsupported') {
          setWarning('当前环境无法实际运行代码，本次不判分。');
          return;
        }
        const ok = matchesExample(result, example);
        if (!ok || n === item.examples.length - 1) {
          setFeedback({ result, index: n, passed: ok });
          setPassed(old => { const next = [...old]; next[index] = ok; return next; });
          break;
        }
      }
    } catch {
      if (controller.current === c) setWarning('运行器暂时不可用，草稿已保留。');
    } finally {
      if (controller.current === c) { controller.current = null; setBusy(false); }
    }
  }

  return <div className="mt-6 border-t border-line pt-5 text-sm">
    <div className="mb-3 flex flex-wrap gap-2" aria-label="编程任务">
      {items.map((task, i) => <button key={task.title} type="button" disabled={busy} aria-pressed={index === i}
        className={index === i ? 'rounded-md bg-accent-soft px-3 py-2 font-medium text-accent' : 'rounded-md bg-subtle px-3 py-2 text-ink-muted hover:text-accent'}
        onClick={() => { setIndex(i); clear(); }}>{passed[i] ? '✓ ' : ''}{i + 1} · {task.title}</button>)}
    </div>
    <p className="mb-3 leading-relaxed">{item.goal}</p>
    <div className="rounded-t-lg border border-line bg-subtle/55 p-3 text-[13px]">
      <p className="text-xs text-ink-muted">{feedback?.index ? '第二组数据' : '示例数据'} · {python ? '已放在第 1 行，下面从第 2 行开始' : '已建表并写入数据'}</p>
      <pre className="my-2 whitespace-pre-wrap break-all font-mono text-ink">{shown.input}</pre>
      <p className="break-words text-ink-muted">预期输出　<code>{python ? String(shown.expected) : JSON.stringify(shown.expected)}</code></p>
    </div>
    <textarea readOnly={busy} spellCheck={false} aria-label={item.title + '代码'} rows={python ? 4 : 6} value={draft}
      onChange={e => edit(e.target.value)} placeholder={python ? '在这里写 Python，使用 print 输出结果' : '在这里写 SELECT 查询'}
      onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); void check(); } }}
      className="block w-full rounded-b-lg border border-t-0 border-line bg-code p-3 font-mono text-[14px] leading-6 text-ink focus:border-accent" />
    <div className="my-3 flex flex-wrap items-center gap-3">
      {busy ? <button type="button" className="rounded-md border border-line px-3 py-2 text-danger" onClick={() => controller.current?.abort()}>停止运行</button> :
        <button type="button" disabled={!draft.trim()} className="rounded-md bg-accent px-3 py-2 font-medium text-white disabled:opacity-50" onClick={() => void check()}>运行并检查</button>}
      <button type="button" disabled={busy} onClick={() => edit(item.starter)} className="text-ink-muted hover:text-accent">重置本题</button>
      <span className="text-xs text-ink-muted">{python ? '首次需联网加载 Python · ' : ''}用两组数据检查输出</span>
    </div>
    <div role="status" className="mb-2">
      {busy ? '正在运行，切换题目前请先停止…' : warning}
      {feedback && (feedback.passed
        ? <span className="font-medium text-mvp">两组数据都通过了。{index < items.length - 1 && <button className="text-accent hover:underline" onClick={() => { setIndex(index + 1); clear(); }}>继续下一题 →</button>}</span>
        : feedback.result.status === 'success' ? '第 ' + (feedback.index + 1) + ' 组输出不一样。对照上面的预期值再试一次。' : '这次没有得到可核对的结果。')}
    </div>
    {feedback && <RunOutputPanel result={feedback.result} onClose={clear} />}
    <div key={item.title} className="mt-3 space-y-2 text-ink-muted">
      <details><summary className="cursor-pointer hover:text-accent">给我一点提示</summary><p className="mt-2">{item.hint}</p></details>
      <details><summary className="cursor-pointer hover:text-accent">查看参考写法</summary><pre className="mt-2 overflow-auto rounded bg-subtle p-3">{item.solution}</pre></details>
    </div>
  </div>;
}

import { Database, LoaderCircle, PencilLine, Play, RotateCcw, Square } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { isBasicPython } from '@/features/lesson/python-support';
import { useAdapters } from '@/app/adapters-context';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { codeLanguageName } from '@/lib/labels';
import { databaseNames } from '@/adapters/runner/sqljs-code-runner';
import type { CodeLanguage, IPresetOutput, IResultTable, IRunResult, ISqlRunSpec, IStatementResult, ResultCell } from '@/types';

export interface IRunSource {
  language: CodeLanguage;
  code: string;
  sourceKey: string;
  preset?: IPresetOutput | undefined;
  setupCode?: string | undefined;
  /** 内容声明的 SQL 运行环境（示例库、运行方式）。 */
  sqlRun?: ISqlRunSpec | undefined;
}

type RunState = { phase: 'idle' } | { phase: 'running' } | { phase: 'done'; result: IRunResult };

/**
 * 运行状态与动作：
 * - 支持真实执行的语言（由运行器 `supportsRealExecution` 动态判定，组件零语言硬编码）：可执行任意编辑后的代码；
 * - 其余语言走 MockCodeRunner：只回放作者写好的真实输出，界面明确标注“模拟输出”。
 */
export function useCodeRun(source: IRunSource | null): {
  state: RunState;
  isLive: boolean;
  canRun: boolean;
  run: (overrideCode?: string, stdin?: string) => void;
  stop: () => void;
  reset: () => void;
} {
  const { runner } = useAdapters();
  const [state, setState] = useState<RunState>({ phase: 'idle' });
  const controller = useRef<AbortController | null>(null);

  // 只适用于其他数据库的 SQL 不在本地沙盒执行，只能回放作者写好的输出
  const isLive = Boolean(
    source &&
      source.sqlRun?.mode !== 'other-database' &&
      (source.language !== 'python' || isBasicPython(source.code)) &&
      (runner.supportsRealExecution
        ? runner.supportsRealExecution(source.language)
        : runner.supports(source.language) && runner.capabilities.realExecution),
  );
  const canRun = Boolean(source && (isLive || source.preset !== undefined));

  useEffect(() => {
    setState({ phase: 'idle' });
    return () => {
      controller.current?.abort();
      controller.current = null;
    };
  }, [source?.sourceKey]);

  const run = (overrideCode?: string, stdin?: string): void => {
    if (!source) return;
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setState({ phase: 'running' });
    void runner
      .run({
        language: source.language,
        code: overrideCode ?? source.code,
        stdin,
        originalCode: source.code,
        ...(source.preset ? { preset: source.preset } : {}),
        ...(source.setupCode ? { setupCode: source.setupCode } : {}),
        ...(source.sqlRun ? { sqlRun: source.sqlRun } : {}),
        sourceKey: source.sourceKey,
        signal: current.signal,
      })
      .then((result) => {
        // 用户点“停止”时同一个控制器被中止，运行器返回“已停止”的结果，照常展示；
        // 切换到其他片段或重新运行时控制器已被替换，旧结果直接丢弃
        if (controller.current === current) setState({ phase: 'done', result });
      })
      .catch(() => {
        if (controller.current === current) setState({ phase: 'done', result: {
          status:'error', runnerId:runner.id, durationMs:0, simulated:false,
          stdout:'', stderr:'', message:'运行器暂时不可用，请稍后重试。',
        } });
      });
  };

  const stop = (): void => controller.current?.abort();

  return { state, isLive, canRun, run, stop, reset: () => setState({ phase: 'idle' }) };
}

export function RunButton({
  running,
  onRun,
  onStop,
  live = false,
  language,
}: {
  running: boolean;
  onRun: () => void;
  /** 提供时，运行中按钮变为“停止”。 */
  onStop?: () => void;
  live?: boolean;
  language?: CodeLanguage;
}) {
  const idleText = live ? `运行 ${language ? codeLanguageName(language) : '代码'}` : '模拟运行';
  if (running && onStop) {
    return (
      <button
        type="button"
        onClick={onStop}
        className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-danger hover:bg-danger-soft"
      >
        <Square size={12} aria-hidden />
        停止
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onRun}
      disabled={running}
      className={cn(
        'inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium disabled:opacity-60',
        live ? 'text-mvp hover:bg-mvp-soft' : 'text-accent hover:bg-accent-soft',
      )}
    >
      {running ? <LoaderCircle size={14} className="animate-spin" aria-hidden /> : <Play size={14} aria-hidden />}
      {running ? '运行中' : idleText}
    </button>
  );
}

export function EditTrialToggleButton({ active, onToggle }: { active: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onToggle}
      className={cn(
        'inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors',
        active ? 'bg-accent-soft text-accent' : 'text-ink-muted hover:bg-subtle hover:text-ink',
      )}
    >
      <PencilLine size={13} aria-hidden />
      {active ? '收起编辑' : '编辑试跑'}
    </button>
  );
}

/**
 * 可编辑交互试运行区：支持修改代码并在本地隔离内存沙盒中真运行，以及一键“恢复示例代码”。
 */
export function LiveTrialEditor({
  language,
  originalCode,
  draftCode,
  running,
  onChangeDraft,
  onRunDraft,
  onResetDraft,
  onStop,
}: {
  language: CodeLanguage;
  originalCode: string;
  draftCode: string;
  running: boolean;
  onChangeDraft: (next: string) => void;
  onRunDraft: (stdin?: string) => void;
  onResetDraft: () => void;
  onStop?: () => void;
}) {
  const [stdin,setStdin] = useState('');
  const modified = draftCode !== originalCode;
  const langLabel = codeLanguageName(language);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (!running && (event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      onRunDraft(stdin);
    }
  };

  return (
    <div className="border-t border-line bg-subtle/35 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="mvp">本地沙盒试运行区</Badge>
          {modified && <Badge tone="accent">已修改</Badge>}
          <span className="text-ink-faint">{language === 'python' ? '临时环境，仅支持基础 Python 与内置模块。首次运行需联网。' : '每次从同一个示例库重新开始。'} Ctrl/Cmd + Enter 运行</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => { setStdin(''); onResetDraft(); }}
            disabled={running || (!modified && !stdin)}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-surface px-2.5 text-xs text-ink-muted hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw size={12} aria-hidden />
            恢复示例代码
          </button>
          {running && onStop ? (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex h-7 items-center gap-1.5 rounded-md bg-danger px-2.5 text-xs font-medium text-white hover:opacity-90"
            >
              <Square size={12} aria-hidden />
              停止
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onRunDraft(stdin)}
              disabled={running}
              className="inline-flex h-7 items-center gap-1.5 rounded-md bg-mvp px-2.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
            >
              {running ? <LoaderCircle size={13} className="animate-spin" aria-hidden /> : <Play size={13} aria-hidden />}
              {running ? '运行中' : `运行 ${langLabel}`}
            </button>
          )}
        </div>
      </div>
      {language === 'python' && <details className="mb-2 text-xs text-ink-muted" open={draftCode.includes('input(') || undefined}>
        <summary className="cursor-pointer">标准输入 · 每个 input() 占一行</summary>
        <textarea className="mt-1 w-full rounded border border-line bg-surface p-2 font-mono" aria-label="标准输入" disabled={running} value={stdin} onChange={e=>{setStdin(e.target.value); onChangeDraft(draftCode);}} rows={2} />
      </details>}
      <textarea
        readOnly={running}
        value={draftCode}
        onChange={(event) => onChangeDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        aria-label={`${langLabel} 可编辑试运行代码`}
        rows={Math.min(16, Math.max(4, draftCode.split('\n').length + 1))}
        className="scrollbar-thin w-full rounded-md border border-line bg-code px-3 py-2 font-mono text-[12.5px] leading-[1.65] text-ink focus:border-accent focus:outline-none"
      />
    </div>
  );
}

function TracePlayer({ steps }: { steps: NonNullable<IRunResult['trace']> }) {
  const [at, setAt] = useState(0);
  const i = Math.min(at, steps.length - 1);
  const step = steps[i]!;
  return <details className="mx-3 mb-3 rounded-lg border border-line p-3 text-[13px]">
    <summary className="cursor-pointer font-medium text-accent">逐步回看变量 · {steps.length} 步{steps.length === 50 ? '（仅前 50 步）' : ''}</summary>
    <div className="my-3 flex items-center gap-3">
      <button className="rounded bg-subtle px-2 py-1 disabled:opacity-40" disabled={!i} onClick={()=>setAt(i-1)}>上一步</button>
      <span>{i+1} / {steps.length}</span>
      <button className="rounded bg-accent-soft px-2 py-1 text-accent disabled:opacity-40" disabled={i===steps.length-1} onClick={()=>setAt(i+1)}>下一步</button>
    </div>
    <div aria-live="polite">
      <pre className="mb-2 overflow-x-auto rounded bg-code p-2">第 {step.line} 行 · {step.code}</pre>
      {Object.entries(step.variables).map(([key,value])=><div key={key} className="flex gap-3 border-t border-line py-1 font-mono break-all"><strong>{key}</strong><span>{value}</span></div>)}
      {!Object.keys(step.variables).length && <p>这一行后没有可显示的基础变量。</p>}
    </div>
  </details>;
}

function formatCell(value: ResultCell): string {
  if (value === null) return 'NULL';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  return String(value);
}

export function ResultTable({ table }: { table: IResultTable }) {
  return (
    <div className="scrollbar-thin overflow-x-auto">
      <table className="w-max min-w-full border-collapse font-mono text-[12.5px]">
        <thead>
          <tr>
            {table.columns.map((column) => (
              <th key={column} className="border-b border-line px-3 py-1.5 text-left font-semibold text-ink">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-b border-line last:border-0">
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className={cn(
                    'px-3 py-1.5 whitespace-pre',
                    cell === null ? 'text-ink-faint italic' : typeof cell === 'number' ? 'text-right tabular-nums' : '',
                  )}
                >
                  {formatCell(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-3 pt-1.5 pb-0.5 text-[11.5px] text-ink-faint">共 {table.rows.length} 行</p>
    </div>
  );
}

function statementSummary(sql: string): string {
  const oneLine = sql.replace(/--[^\n]*/g, ' ').replace(/\s+/g, ' ').trim();
  return oneLine.length > 60 ? `${oneLine.slice(0, 60)}…` : oneLine;
}

/** 多条语句：按执行顺序列出每张结果表与写操作的影响行数。 */
function StatementResults({ results }: { results: IStatementResult[] }) {
  return (
    <ol className="space-y-2 px-3 pb-2">
      {results.map((step) => (
        <li key={step.index} className="rounded-md border border-line">
          <p className="flex flex-wrap items-baseline gap-x-2 border-b border-line bg-subtle/50 px-2.5 py-1 text-[12px]">
            <span className="font-medium text-ink">第 {step.index} 条</span>
            <code className="font-mono text-ink-muted">{statementSummary(step.sql)}</code>
            {step.rowsAffected !== undefined && <span className="ml-auto text-ink">影响 {step.rowsAffected} 行</span>}
            {!step.table && step.rowsAffected === undefined && <span className="ml-auto text-ink-faint">已执行</span>}
          </p>
          {step.table && <ResultTable table={step.table} />}
          {step.truncated && <p className="px-3 pb-1.5 text-[11.5px] text-ink-muted">结果超过 500 行，只显示前 500 行</p>}
        </li>
      ))}
    </ol>
  );
}

/** 输出面板：示例库说明 / 每条语句的结果 / stdout / stderr；必须显示“模拟输出”标识。 */
export function RunOutputPanel({
  result,
  onClose,
  sqlRun,
}: {
  result: IRunResult;
  onClose?: () => void;
  /** 内容声明的 SQL 运行方式，用于说明“预期报错”与“适用于其他数据库”。 */
  sqlRun?: ISqlRunSpec | undefined;
}) {
  const failed = result.status !== 'success';
  const steps = result.results ?? [];
  const showSteps = steps.length > 1 || steps.some((step) => step.rowsAffected !== undefined || step.truncated);
  const expectedErrorMet =
    sqlRun?.mode === 'expected-error' && result.status === 'error' && Boolean(sqlRun.expectedError && result.stderr.includes(sqlRun.expectedError));
  return (
    <div className="border-t border-line bg-surface" role="region" aria-label="运行输出">
      <div className="flex items-center gap-2 px-3 py-2 text-xs">
        <span className={cn('size-2 rounded-full', failed ? 'bg-danger' : 'bg-mvp')} aria-hidden />
        <span className="font-medium text-ink">
          {result.status === 'success'
            ? '运行成功'
            : result.status === 'error'
              ? '运行报错'
              : result.status === 'unsupported'
                ? '无法运行'
                : result.status === 'timeout'
                  ? '运行超时'
                  : '已取消'}
        </span>
        {result.simulated ? (
          <Badge tone="eco" title="离线模式回放的是内容作者预先写好的真实输出，并未在浏览器中执行代码">
            模拟输出
          </Badge>
        ) : (
          <Badge tone="mvp" title="运行环境位于浏览器中">
            {result.status === 'success' ? '本地运行' : '本地环境'} · {result.durationMs}ms
          </Badge>
        )}
        {onClose && (
          <button type="button" onClick={onClose} className="ml-auto rounded px-1.5 text-ink-faint hover:bg-subtle hover:text-ink">
            收起
          </button>
        )}
      </div>
      {!!result.trace?.length && <TracePlayer key={result.trace.length + result.stdout} steps={result.trace} />}
      {result.environment && (
        <p className="flex flex-wrap items-center gap-x-1.5 px-3 pb-2 text-[12px] text-ink-muted">
          <Database size={12} aria-hidden />
          <span className="text-ink">{result.environment.label}</span>
          {result.environment.tables.length > 0 && (
            <span>· 运行前 {result.environment.tables.map((table) => `${table.name} ${table.rows} 行`).join('、')}</span>
          )}
          {result.environment.hasSetup && <span>· 已执行本示例的前置脚本</span>}
        </p>
      )}
      {sqlRun?.mode === 'expected-error' && (
        <p className={cn('mx-3 mb-2 rounded-md px-2.5 py-1.5 text-[12.5px]', expectedErrorMet ? 'bg-mvp-soft text-ink' : 'bg-subtle text-ink-muted')}>
          {expectedErrorMet
            ? `这是故意写错的示例，报错原因与预期一致（${sqlRun.expectedError}）。`
            : `这是故意写错的示例，预期报错包含“${sqlRun.expectedError ?? ''}”。`}
        </p>
      )}
      {sqlRun?.mode === 'other-database' && result.simulated && (
        <p className="mx-3 mb-2 rounded-md bg-subtle px-2.5 py-1.5 text-[12.5px] text-ink-muted">
          这段代码适用于 {databaseNames(sqlRun.databases)}，下面是作者提供的结果，不是本地 SQLite 沙盒的运行结果。
        </p>
      )}
      {result.message && <p className="px-3 pb-2 text-[12.5px] text-ink-muted">{result.message}</p>}
      {result.stdout && !showSteps && (
        <pre className="scrollbar-thin overflow-x-auto px-3 pb-3 font-mono text-[12.5px] leading-relaxed whitespace-pre text-ink">
          {result.stdout.replace(/\n$/, '')}
        </pre>
      )}
      {showSteps ? (
        <StatementResults results={steps} />
      ) : (
        result.table && (
          <div className="pb-2">
            <ResultTable table={result.table} />
          </div>
        )
      )}
      {result.stderr && (
        <pre className="scrollbar-thin overflow-x-auto border-t border-line bg-danger-soft px-3 py-2.5 font-mono text-[12.5px] leading-relaxed whitespace-pre text-danger">
          {result.stderr.replace(/\n$/, '')}
        </pre>
      )}
    </div>
  );
}

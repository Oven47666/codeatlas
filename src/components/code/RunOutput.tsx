import { LoaderCircle, PencilLine, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useAdapters } from '@/app/adapters-context';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { codeLanguageName } from '@/lib/labels';
import type { CodeLanguage, IPresetOutput, IResultTable, IRunResult, ResultCell } from '@/types';

export interface IRunSource {
  language: CodeLanguage;
  code: string;
  sourceKey: string;
  preset?: IPresetOutput | undefined;
  setupCode?: string | undefined;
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
  run: (overrideCode?: string) => void;
  reset: () => void;
} {
  const { runner } = useAdapters();
  const [state, setState] = useState<RunState>({ phase: 'idle' });
  const controller = useRef<AbortController | null>(null);

  const isLive = Boolean(
    source &&
      (runner.supportsRealExecution
        ? runner.supportsRealExecution(source.language)
        : runner.supports(source.language) && runner.capabilities.realExecution),
  );
  const canRun = Boolean(source && (isLive || source.preset !== undefined));

  useEffect(() => {
    setState({ phase: 'idle' });
    return () => controller.current?.abort();
  }, [source?.sourceKey]);

  const run = (overrideCode?: string): void => {
    if (!source) return;
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setState({ phase: 'running' });
    void runner
      .run({
        language: source.language,
        code: overrideCode ?? source.code,
        originalCode: source.code,
        ...(source.preset ? { preset: source.preset } : {}),
        ...(source.setupCode ? { setupCode: source.setupCode } : {}),
        sourceKey: source.sourceKey,
        signal: current.signal,
      })
      .then((result) => {
        if (!current.signal.aborted) setState({ phase: 'done', result });
      });
  };

  return { state, isLive, canRun, run, reset: () => setState({ phase: 'idle' }) };
}

export function RunButton({
  running,
  onRun,
  live = false,
  language,
}: {
  running: boolean;
  onRun: () => void;
  live?: boolean;
  language?: CodeLanguage;
}) {
  const idleText = live ? `运行 ${language ? codeLanguageName(language) : '代码'}` : '模拟运行';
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
}: {
  language: CodeLanguage;
  originalCode: string;
  draftCode: string;
  running: boolean;
  onChangeDraft: (next: string) => void;
  onRunDraft: () => void;
  onResetDraft: () => void;
}) {
  const modified = draftCode !== originalCode;
  const langLabel = codeLanguageName(language);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      onRunDraft();
    }
  };

  return (
    <div className="border-t border-line bg-subtle/35 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Badge tone="mvp">本地沙盒试运行区</Badge>
          {modified && <Badge tone="accent">已修改</Badge>}
          <span className="text-ink-faint">每次运行均在全新隔离内存库中执行，互不污染（Ctrl/Cmd + Enter 快捷运行）</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onResetDraft}
            disabled={!modified && !running}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-surface px-2.5 text-xs text-ink-muted hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw size={12} aria-hidden />
            恢复示例代码
          </button>
          <button
            type="button"
            onClick={onRunDraft}
            disabled={running}
            className="inline-flex h-7 items-center gap-1.5 rounded-md bg-mvp px-2.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
          >
            {running ? <LoaderCircle size={13} className="animate-spin" aria-hidden /> : <Play size={13} aria-hidden />}
            {running ? '运行中' : `运行 ${langLabel}`}
          </button>
        </div>
      </div>
      <textarea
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

/** 输出面板：stdout / 表格 / stderr；必须显示“模拟输出”标识。 */
export function RunOutputPanel({ result, onClose }: { result: IRunResult; onClose?: () => void }) {
  const failed = result.status !== 'success';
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
          <Badge tone="mvp" title="由本地浏览器内存沙盒真实执行返回">
            本地真运行 · {result.durationMs}ms
          </Badge>
        )}
        {onClose && (
          <button type="button" onClick={onClose} className="ml-auto rounded px-1.5 text-ink-faint hover:bg-subtle hover:text-ink">
            收起
          </button>
        )}
      </div>
      {result.message && <p className="px-3 pb-2 text-[12.5px] text-ink-muted">{result.message}</p>}
      {result.stdout && (
        <pre className="scrollbar-thin overflow-x-auto px-3 pb-3 font-mono text-[12.5px] leading-relaxed whitespace-pre text-ink">
          {result.stdout.replace(/\n$/, '')}
        </pre>
      )}
      {result.table && (
        <div className="pb-2">
          <ResultTable table={result.table} />
        </div>
      )}
      {result.stderr && (
        <pre className="scrollbar-thin overflow-x-auto border-t border-line bg-danger-soft px-3 py-2.5 font-mono text-[12.5px] leading-relaxed whitespace-pre text-danger">
          {result.stderr.replace(/\n$/, '')}
        </pre>
      )}
    </div>
  );
}

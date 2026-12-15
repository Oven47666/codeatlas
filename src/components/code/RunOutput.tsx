import { LoaderCircle, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAdapters } from '@/app/adapters-context';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import type { CodeLanguage, IPresetOutput, IResultTable, IRunResult, ResultCell } from '@/types';

export interface IRunSource {
  language: CodeLanguage;
  code: string;
  sourceKey: string;
  preset: IPresetOutput;
}

type RunState = { phase: 'idle' } | { phase: 'running' } | { phase: 'done'; result: IRunResult };

/**
 * 运行状态与动作。当前适配器为 MockCodeRunner：只回放作者写好的真实输出，界面明确标注“模拟输出”。
 * 未来切换到浏览器 WASM 或远程沙盒运行器时，本组件无需改动。
 */
export function useCodeRun(source: IRunSource | null): {
  state: RunState;
  run: () => void;
  reset: () => void;
} {
  const { runner } = useAdapters();
  const [state, setState] = useState<RunState>({ phase: 'idle' });
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    setState({ phase: 'idle' });
    return () => controller.current?.abort();
  }, [source?.sourceKey]);

  const run = (): void => {
    if (!source) return;
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setState({ phase: 'running' });
    void runner
      .run({
        language: source.language,
        code: source.code,
        originalCode: source.code,
        preset: source.preset,
        sourceKey: source.sourceKey,
        signal: current.signal,
      })
      .then((result) => {
        if (!current.signal.aborted) setState({ phase: 'done', result });
      });
  };

  return { state, run, reset: () => setState({ phase: 'idle' }) };
}

export function RunButton({ running, onRun }: { running: boolean; onRun: () => void }) {
  return (
    <button
      type="button"
      onClick={onRun}
      disabled={running}
      className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-accent hover:bg-accent-soft disabled:opacity-60"
    >
      {running ? <LoaderCircle size={14} className="animate-spin" aria-hidden /> : <Play size={14} aria-hidden />}
      {running ? '运行中' : '模拟运行'}
    </button>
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
        {result.simulated && (
          <Badge tone="eco" title="离线模式回放的是内容作者预先写好的真实输出，并未在浏览器中执行代码">
            模拟输出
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

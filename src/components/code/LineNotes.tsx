import { ListOrdered } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ILineNote } from '@/types';

/** 逐行解析中一条说明覆盖的行号（含首尾）。 */
export function lineNoteLines(note: ILineNote): number[] {
  const end = note.endLine ?? note.line;
  return Array.from({ length: end - note.line + 1 }, (_, offset) => note.line + offset);
}

export function LineNotesToggleButton({ active, onToggle }: { active: boolean; onToggle: () => void }) {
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
      <ListOrdered size={13} aria-hidden />
      逐行解析
    </button>
  );
}

/**
 * 代码逐行解析：每条说明这几行为什么存在、删掉会怎样。
 * 鼠标悬停或键盘聚焦某一条时，代码块中对应的行会高亮（由父组件通过 onActiveChange 接管高亮行）。
 */
export function LineNotesPanel({
  code,
  notes,
  activeIndex,
  onActiveChange,
}: {
  code: string;
  notes: readonly ILineNote[];
  activeIndex: number | null;
  onActiveChange: (index: number | null) => void;
}) {
  const lines = code.split(/\r?\n/);
  return (
    <ol className="divide-y divide-line border-t border-line" aria-label="代码逐行解析" onMouseLeave={() => onActiveChange(null)}>
      {notes.map((note, index) => {
        const end = note.endLine ?? note.line;
        const excerpt = lines.slice(note.line - 1, end).join('\n');
        return (
          <li
            key={`${note.line}-${end}`}
            tabIndex={0}
            onMouseEnter={() => onActiveChange(index)}
            onFocus={() => onActiveChange(index)}
            onBlur={() => onActiveChange(null)}
            className={cn(
              'grid gap-x-3 gap-y-1 px-3.5 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-inset sm:grid-cols-[4.5rem_minmax(0,1fr)]',
              activeIndex === index && 'bg-accent-soft/40',
            )}
          >
            <span className="text-[12px] font-medium text-ink-faint tabular-nums">
              {end === note.line ? `第 ${note.line} 行` : `第 ${note.line}–${end} 行`}
            </span>
            <div className="min-w-0">
              <pre className="scrollbar-thin overflow-x-auto font-mono text-[12.5px] leading-relaxed text-ink">{excerpt}</pre>
              <p className="mt-1 text-[13.5px] leading-relaxed text-ink">{note.why}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
                <span className="font-medium text-danger">删掉会怎样：</span>
                {note.ifRemoved}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

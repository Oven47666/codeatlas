import { useId, useState, type KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';
import type { CodeVariantKind, ICodeSnippet, ICodeVariant } from '@/types';
import { CodeBlock } from './CodeBlock';
import { RunButton, RunOutputPanel, useCodeRun } from './RunOutput';

const KIND_DOT: Record<CodeVariantKind, string> = {
  neutral: '',
  dialect: '',
  bad: 'bg-danger',
  good: 'bg-mvp',
};

/** 单个变体：代码块 + 模拟运行 + 要点解析。 */
function VariantPanel({ snippetId, variant, bare }: { snippetId: string; variant: ICodeVariant; bare: boolean }) {
  const source = variant.preset
    ? { language: variant.language, code: variant.code, sourceKey: `${snippetId}#${variant.id}`, preset: variant.preset }
    : null;
  const { state, run, reset } = useCodeRun(source);
  return (
    <div className={cn('flex min-w-0 flex-col', !bare && 'overflow-hidden rounded-lg border border-line')}>
      <CodeBlock
        bare
        code={variant.code}
        language={variant.language}
        filename={variant.filename}
        highlightLines={variant.highlightLines}
        toolbar={source ? <RunButton running={state.phase === 'running'} onRun={run} /> : undefined}
        className="flex-1"
      />
      {state.phase === 'done' && <RunOutputPanel result={state.result} onClose={reset} />}
      {variant.explanation && (
        <p
          className={cn(
            'border-t border-line px-3.5 py-2.5 text-[13px] leading-relaxed',
            variant.kind === 'bad' ? 'bg-danger-soft/60 text-ink' : variant.kind === 'good' ? 'bg-mvp-soft/60 text-ink' : 'text-ink-muted',
          )}
        >
          {variant.explanation}
        </p>
      )}
    </div>
  );
}

function VariantLabel({ variant }: { variant: ICodeVariant }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {KIND_DOT[variant.kind] && <span className={cn('size-1.5 rounded-full', KIND_DOT[variant.kind])} aria-hidden />}
      {variant.label}
    </span>
  );
}

function TabbedVariants({ snippet }: { snippet: ICodeSnippet }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const baseId = useId();
  const active = snippet.variants[activeIndex] ?? snippet.variants[0];

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const count = snippet.variants.length;
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = (activeIndex + 1) % count;
    else if (event.key === 'ArrowLeft') next = (activeIndex - 1 + count) % count;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    if (next === null) return;
    event.preventDefault();
    setActiveIndex(next);
    document.getElementById(`${baseId}-tab-${next}`)?.focus();
  };

  if (!active) return null;
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <div role="tablist" aria-label={snippet.title} onKeyDown={onKeyDown} className="scrollbar-thin flex overflow-x-auto overflow-y-hidden border-b border-line bg-subtle/60">
        {snippet.variants.map((variant, index) => {
          const selected = index === activeIndex;
          return (
            <button
              key={variant.id}
              id={`${baseId}-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveIndex(index)}
              className={cn(
                '-mb-px border-b-2 px-3.5 py-2 text-[13px] whitespace-nowrap',
                selected ? 'border-accent font-medium text-ink' : 'border-transparent text-ink-muted hover:text-ink',
              )}
            >
              <VariantLabel variant={variant} />
            </button>
          );
        })}
      </div>
      <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${activeIndex}`}>
        <VariantPanel key={active.id} snippetId={snippet.id} variant={active} bare />
      </div>
    </div>
  );
}

/** 左右分栏（正反对比）：窄屏自动上下堆叠。 */
function SplitVariants({ snippet }: { snippet: ICodeSnippet }) {
  return (
    <div className="grid gap-3 xl:grid-cols-2">
      {snippet.variants.map((variant) => (
        <div key={variant.id} className="flex min-w-0 flex-col">
          <p className="mb-1.5 text-[13px] font-medium text-ink">
            <VariantLabel variant={variant} />
          </p>
          <div className="flex-1">
            <VariantPanel snippetId={snippet.id} variant={variant} bare={false} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** 代码片段：single / tabs / split 三种布局，知识页代码区与速查表共用。 */
export function CodeSnippetView({ snippet, headingLevel = 3, id }: { snippet: ICodeSnippet; headingLevel?: 3 | 4; id?: string }) {
  const Heading = headingLevel === 3 ? 'h3' : 'h4';
  const [first] = snippet.variants;
  return (
    <figure id={id}>
      <figcaption className="mb-2.5">
        <Heading className="text-[15px] font-semibold text-ink">{snippet.title}</Heading>
        {snippet.description && <p className="mt-1 text-[13.5px] leading-relaxed text-ink-muted">{snippet.description}</p>}
      </figcaption>
      {snippet.layout === 'tabs' && snippet.variants.length > 1 ? (
        <TabbedVariants snippet={snippet} />
      ) : snippet.layout === 'split' && snippet.variants.length > 1 ? (
        <SplitVariants snippet={snippet} />
      ) : first ? (
        <VariantPanel snippetId={snippet.id} variant={first} bare={false} />
      ) : null}
    </figure>
  );
}

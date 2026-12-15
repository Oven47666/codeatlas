import { ArrowUpRight, Check, Hammer } from 'lucide-react';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useProgressSnapshot } from '@/app/adapters-context';
import { AppLink } from '@/app/AppLink';
import { useCatalog } from '@/app/catalog-context';
import { CodeBlock } from '@/components/code/CodeBlock';
import { Disclosure } from '@/components/ui/Disclosure';
import { getLessonStatus } from '@/core/progress/stats';
import { cn } from '@/lib/cn';
import { DEPTH_DESCRIPTIONS, DEPTH_LABELS, formatMinutes } from '@/lib/labels';
import { casePath, lessonPath } from '@/lib/routes';
import {
  LEARNING_DEPTHS,
  type ICaseStudy,
  type IDepthItem,
  type IGlossaryTerm,
  type IKnowledgeConnections,
  type ILesson,
  type IModule,
  type IPlainIntro,
  type LearningDepth,
} from '@/types';

/**
 * 教学设计组件：学前导读（先打比方 / 开课生词 / 学习深度）、正文行内生词、知识关联与阶段综合实战。
 * 组件只读结构化数据，不区分学科。
 */

const DEPTH_STYLES: Record<LearningDepth, { label: string; rail: string }> = {
  master: { label: 'bg-mvp-soft text-mvp', rail: 'bg-mvp' },
  understand: { label: 'bg-accent-soft text-accent', rail: 'bg-accent' },
  lookup: { label: 'bg-subtle text-ink-muted', rail: 'bg-line-strong' },
  delegate: { label: 'bg-full-soft text-full', rail: 'bg-full' },
};

function PrimerBlock({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="mt-7 first:mt-0">
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
        {aside && <span className="text-[12.5px] text-ink-faint">{aside}</span>}
      </div>
      {children}
    </div>
  );
}

/** 先打个比方：类比在前、专业说法在后。 */
export function PlainIntroCard({ intro }: { intro: IPlainIntro }) {
  return (
    <div className="rounded-lg border border-line bg-surface">
      <p className="px-4 pt-3.5 pb-3 text-[15.5px] leading-relaxed text-ink">{intro.analogy}</p>
      <div className="border-t border-dashed border-line px-4 py-3">
        <p className="text-[12.5px] font-semibold text-ink-muted">换成专业说法</p>
        <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">{intro.definition}</p>
      </div>
    </div>
  );
}

/** 一个生词的完整解释：打个比方 → 专业定义 → 最小示例 → 去哪一课学完整内容。 */
function TermExplanation({ term, currentLessonId }: { term: IGlossaryTerm; currentLessonId?: string }) {
  const index = useCatalog();
  const language = index.subjectById.get(term.subjectId)?.primaryLanguage ?? 'text';
  const lesson = term.lessonId && term.lessonId !== currentLessonId ? index.lessonById.get(term.lessonId) : undefined;
  return (
    <>
      <p className="text-[12px] font-semibold text-accent">打个比方</p>
      <p className="mt-0.5 text-[14px] leading-relaxed text-ink">{term.analogy}</p>
      <p className="mt-2.5 text-[12px] font-semibold text-ink-muted">专业定义</p>
      <p className="mt-0.5 text-[13.5px] leading-relaxed text-ink-muted">{term.definition}</p>
      {term.example && (
        <div className="mt-2.5">
          <CodeBlock code={term.example} language={language} />
        </div>
      )}
      {lesson && (
        <p className="mt-2.5 text-[13px]">
          <span className="text-ink-faint">完整讲解：</span>
          <AppLink to={lessonPath(lesson.subjectId, lesson.slug)} className="text-accent hover:underline">
            {lesson.title}
          </AppLink>
        </p>
      )}
    </>
  );
}

function KeyTermList({ terms, lessonId }: { terms: readonly IGlossaryTerm[]; lessonId: string }) {
  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
      {terms.map((term) => (
        <li key={term.id}>
          <Disclosure
            summaryClassName="px-4 py-2.5 hover:bg-subtle/50"
            bodyClassName="px-4 pt-0.5 pb-3.5 pl-10"
            summary={
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-[14.5px] font-medium text-ink">{term.term}</span>
                {term.aliases && <span className="text-[12.5px] text-ink-faint">{term.aliases.join(' / ')}</span>}
              </span>
            }
          >
            <TermExplanation term={term} currentLessonId={lessonId} />
          </Disclosure>
        </li>
      ))}
    </ul>
  );
}

/** 学习深度：按“必须掌握 → 交给 AI”分档列出本课内容。 */
export function DepthGuideView({ items }: { items: readonly IDepthItem[] }) {
  const groups = LEARNING_DEPTHS.map((depth) => ({ depth, items: items.filter((item) => item.depth === depth) })).filter(
    (group) => group.items.length > 0,
  );
  return (
    <div className="divide-y divide-line rounded-lg border border-line bg-surface">
      {groups.map(({ depth, items: groupItems }) => (
        <div key={depth} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:gap-5">
          <div className="sm:w-40 sm:shrink-0">
            <span className={cn('inline-block rounded px-1.5 py-px text-[12px] font-semibold', DEPTH_STYLES[depth].label)}>
              {DEPTH_LABELS[depth]}
            </span>
            <p className="mt-1 text-[12px] leading-snug text-ink-faint">{DEPTH_DESCRIPTIONS[depth]}</p>
          </div>
          <ul className="min-w-0 flex-1 space-y-1.5">
            {groupItems.map((item) => (
              <li key={item.topic} className="flex gap-2.5">
                <span aria-hidden className={cn('mt-[7px] size-1.5 shrink-0 rounded-full', DEPTH_STYLES[depth].rail)} />
                <span className="text-[14px] leading-relaxed">
                  <span className="text-ink">{item.topic}</span>
                  {item.note && <span className="text-ink-muted">：{item.note}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** 学前导读：先打个比方、开始前先弄懂这几个词、这一课学到什么程度。 */
export function LessonPrimer({ lesson }: { lesson: ILesson }) {
  const index = useCatalog();
  const terms = (lesson.keyTerms ?? []).map((id) => index.termById.get(id)).filter((term) => term !== undefined);
  return (
    <div>
      {lesson.plainIntro && (
        <PrimerBlock title="先打个比方">
          <PlainIntroCard intro={lesson.plainIntro} />
        </PrimerBlock>
      )}
      {terms.length > 0 && (
        <PrimerBlock title="开始前先弄懂这几个词" aside="点开看解释，已经懂的可以跳过">
          <KeyTermList terms={terms} lessonId={lesson.id} />
        </PrimerBlock>
      )}
      {lesson.depthGuide && lesson.depthGuide.length > 0 && (
        <PrimerBlock title="这一课学到什么程度" aside="把力气花在“必须掌握”上">
          <DepthGuideView items={lesson.depthGuide} />
        </PrimerBlock>
      )}
    </div>
  );
}

const POPOVER_GAP = 6;
const VIEWPORT_MARGIN = 12;

/**
 * 正文行内生词（`:term[变量]{id=…}`）：点击就地展开解释，Esc 或点击别处收起。
 * 面板固定定位，不受正文容器裁切；全部使用行内元素，可以安全地出现在段落里。
 */
export function InlineTerm({
  termId,
  currentLessonId,
  children,
}: {
  termId: string;
  /** 生词指回当前知识点时不显示“完整讲解”链接。 */
  currentLessonId?: string;
  children: ReactNode;
}) {
  const index = useCatalog();
  const term = index.termById.get(termId);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLSpanElement>(null);
  const panelId = useId();

  const place = useCallback(() => {
    const button = buttonRef.current;
    const panel = panelRef.current;
    if (!button || !panel) return;
    const rect = button.getBoundingClientRect();
    const width = Math.min(352, window.innerWidth - VIEWPORT_MARGIN * 2);
    panel.style.width = `${width}px`;
    const left = Math.min(Math.max(rect.left, VIEWPORT_MARGIN), window.innerWidth - width - VIEWPORT_MARGIN);
    const height = panel.offsetHeight;
    const below = rect.bottom + POPOVER_GAP;
    const fitsBelow = below + height <= window.innerHeight - VIEWPORT_MARGIN || rect.top < height + POPOVER_GAP;
    panel.style.left = `${left}px`;
    panel.style.top = `${fitsBelow ? below : rect.top - POPOVER_GAP - height}px`;
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', place, { capture: true, passive: true });
    window.addEventListener('resize', place);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', place, { capture: true });
      window.removeEventListener('resize', place);
    };
  }, [open, place]);

  if (!term) return <>{children}</>;
  const lesson = term.lessonId && term.lessonId !== currentLessonId ? index.lessonById.get(term.lessonId) : undefined;

  return (
    <span className="not-prose">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        title={`${term.term}：点击查看解释`}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'cursor-help rounded-sm text-inherit underline decoration-accent/60 decoration-dotted decoration-[1.5px] underline-offset-[5px] hover:bg-accent-soft/60',
          open && 'bg-accent-soft/60',
        )}
      >
        {children ?? term.term}
      </button>
      <span
        ref={panelRef}
        id={panelId}
        role="region"
        aria-label={`生词：${term.term}`}
        hidden={!open}
        className="fixed z-40 block rounded-lg border border-line-strong bg-surface px-4 py-3 text-left shadow-lg"
      >
        <span className="block text-[14.5px] font-semibold text-ink">{term.term}</span>
        <span className="mt-1.5 block text-[12px] font-semibold text-accent">打个比方</span>
        <span className="mt-0.5 block text-[13.5px] leading-relaxed text-ink">{term.analogy}</span>
        <span className="mt-2 block text-[12px] font-semibold text-ink-muted">专业定义</span>
        <span className="mt-0.5 block text-[13px] leading-relaxed text-ink-muted">{term.definition}</span>
        {term.example && (
          <code className="mt-2 block overflow-x-auto rounded bg-subtle px-2.5 py-1.5 font-mono text-[12.5px] whitespace-pre text-ink">
            {term.example}
          </code>
        )}
        {lesson && (
          <span className="mt-2 block text-[12.5px]">
            <span className="text-ink-faint">完整讲解：</span>
            <AppLink to={lessonPath(lesson.subjectId, lesson.slug)} className="text-accent hover:underline">
              {lesson.title}
            </AppLink>
          </span>
        )}
      </span>
    </span>
  );
}

/** 知识关联：它建立在哪些旧知识上、以后会用在哪里。 */
export function KnowledgeConnectionsView({ connections }: { connections: IKnowledgeConnections }) {
  const index = useCatalog();
  const snapshot = useProgressSnapshot();
  return (
    <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
      {connections.buildsOn.length > 0 && (
        <div>
          <h3 className="mb-2.5 text-[14px] font-semibold text-ink">它建立在这些知识上</h3>
          <ul className="space-y-3">
            {connections.buildsOn.map((link) => {
              const lesson = index.lessonById.get(link.lessonId);
              if (!lesson) return null;
              return (
                <li key={link.lessonId} className="border-l-2 border-line-strong pl-3">
                  <AppLink to={lessonPath(lesson.subjectId, lesson.slug)} className="text-[14px] font-medium text-accent hover:underline">
                    {lesson.title}
                  </AppLink>
                  {getLessonStatus(snapshot, lesson.id) === 'completed' && (
                    <Check size={13} className="ml-1 inline text-mvp" aria-label="已完成" />
                  )}
                  <p className="mt-0.5 text-[13.5px] leading-relaxed text-ink-muted">{link.relation}</p>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {connections.usedIn.length > 0 && (
        <div>
          <h3 className="mb-2.5 text-[14px] font-semibold text-ink">以后会用在这里</h3>
          <ul className="space-y-3">
            {connections.usedIn.map((link) => {
              const lesson = link.lessonId ? index.lessonById.get(link.lessonId) : undefined;
              const caseStudy = link.caseId ? index.caseById.get(link.caseId) : undefined;
              return (
                <li key={link.scenario} className="border-l-2 border-accent/40 pl-3">
                  <p className="text-[14px] leading-relaxed text-ink">{link.scenario}</p>
                  {lesson && (
                    <AppLink
                      to={lessonPath(lesson.subjectId, lesson.slug)}
                      className="mt-0.5 inline-flex items-center gap-0.5 text-[13px] text-accent hover:underline"
                    >
                      {lesson.title}
                      <ArrowUpRight size={12} aria-hidden />
                    </AppLink>
                  )}
                  {caseStudy && (
                    <AppLink
                      to={casePath(caseStudy.id)}
                      className="mt-0.5 inline-flex items-center gap-0.5 text-[13px] text-accent hover:underline"
                    >
                      实战：{caseStudy.title}
                      <ArrowUpRight size={12} aria-hidden />
                    </AppLink>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

/** 阶段综合实战入口：出现在阶段最后一课的末尾。 */
export function StageCapstoneCard({
  module,
  caseStudy,
  stageNumber,
}: {
  module: IModule;
  caseStudy: ICaseStudy;
  stageNumber: number | null;
}) {
  return (
    <aside className="mt-14 rounded-lg border border-mvp/35 bg-mvp-soft/40 px-5 py-4">
      <p className="flex items-center gap-2 text-[13px] font-semibold text-mvp">
        <Hammer size={15} aria-hidden />
        {stageNumber === null ? '' : `阶段 ${stageNumber}「${module.title}」`}到这里就学完了，动手做一个能用的东西
      </p>
      <h2 className="mt-2 text-[18px] font-semibold text-ink">{caseStudy.title}</h2>
      <p className="mt-1.5 line-clamp-3 text-[14px] leading-relaxed text-ink-muted">{caseStudy.businessContext}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px]">
        <AppLink
          to={casePath(caseStudy.id)}
          className="inline-flex items-center gap-1 rounded-md bg-mvp px-3 py-1.5 font-medium text-white hover:opacity-90"
        >
          开始做阶段实战
        </AppLink>
        <span className="text-ink-faint">
          约 {formatMinutes(caseStudy.estimatedMinutes)}，{caseStudy.requirements.length} 项需求，不看答案独立完成再对照
        </span>
      </div>
    </aside>
  );
}

/** 路线卡片与案例页上的“阶段综合实战”小标记文字。 */
export function capstoneLabel(stageNumber: number | null): string {
  return stageNumber === null ? '阶段综合实战' : `阶段 ${stageNumber} 综合实战`;
}

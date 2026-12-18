import { ArrowLeft, ArrowRight, Bug, Check, Clock, Lightbulb, ShieldCheck, Sparkles, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAdapters, useProgressSnapshot } from '@/app/adapters-context';
import { AnchorLink, AppLink } from '@/app/AppLink';
import { useCatalog } from '@/app/catalog-context';
import { useUrlState } from '@/app/url-state';
import { CodeBlock } from '@/components/code/CodeBlock';
import { CopyButton } from '@/components/code/CopyButton';
import { BookmarkButton } from '@/components/progress/BookmarkButton';
import { Badge, DifficultyBadge, PriorityBadge, StabilityBadge, TrackBadge } from '@/components/ui/Badge';
import { Disclosure } from '@/components/ui/Disclosure';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { getLessonStatus, getReadPercent } from '@/core/progress/stats';
import { LESSON_SECTIONS, type IOutlineItem } from '@/features/lesson/lesson-outline';
import { useActiveHeading } from '@/hooks/use-active-heading';
import { cn } from '@/lib/cn';
import { formatMinutes, TRACK_LABELS } from '@/lib/labels';
import { lessonPath, subjectPath } from '@/lib/routes';
import { READ_THROUGH_PERCENT, type IAiGuidance, type IDebugChallenge, type ILesson, type IPitfall, type LessonStatus, type TrackId } from '@/types';

export function SectionHeading({ id, children, aside }: { id: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-5 flex items-baseline justify-between gap-4 border-b border-line pb-2.5">
      <h2 id={id} className="text-[21px] font-semibold tracking-tight text-ink">
        {children}
      </h2>
      {aside}
    </div>
  );
}

/** 页头：路径、徽章、标题、一句话结论、前置知识与学习状态。 */
export function LessonHeader({
  lesson,
  tracks,
  showBreadcrumb = true,
}: {
  lesson: ILesson;
  tracks: readonly TrackId[];
  /** 页面顶部已有“你在这里”线路图时不再重复显示面包屑。 */
  showBreadcrumb?: boolean;
}) {
  const index = useCatalog();
  const { progress } = useAdapters();
  const snapshot = useProgressSnapshot();
  const status = getLessonStatus(snapshot, lesson.id);
  const readPercent = getReadPercent(snapshot, lesson.id);
  const subject = index.subjectById.get(lesson.subjectId);
  const module = index.moduleById.get(lesson.moduleId);
  const prerequisites = lesson.prerequisites
    .map((id) => index.lessonById.get(id))
    .filter((item) => item !== undefined);

  return (
    <header className="mb-10">
      {showBreadcrumb && (
        <nav aria-label="位置" className="mb-4 flex flex-wrap items-center gap-1.5 text-[13px] text-ink-muted">
          {subject && (
            <AppLink to={subjectPath(subject.id)} className="hover:text-ink">
              {subject.name}
            </AppLink>
          )}
          <span className="text-ink-faint">/</span>
          <span>{module?.title}</span>
        </nav>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {tracks.includes('mvp') ? <TrackBadge track="mvp" /> : <TrackBadge track="full" />}
        <PriorityBadge priority={lesson.priority} inMvp={false} />
        <DifficultyBadge difficulty={lesson.difficulty} />
        <StabilityBadge stability={lesson.stability} lastVerifiedAt={lesson.lastVerifiedAt} />
        <span className="inline-flex items-center gap-1 text-[12.5px] text-ink-muted">
          <Clock size={13} aria-hidden />
          约 {formatMinutes(lesson.estimatedMinutes)}
        </span>
      </div>

      <h1 className="mt-3 text-[30px] leading-tight font-semibold tracking-tight text-ink sm:text-[34px]">{lesson.title}</h1>
      <p className="mt-3 text-[15.5px] leading-relaxed text-ink-muted">{lesson.summary}</p>

      <div className="mt-5 rounded-lg border-l-[3px] border-accent bg-accent-soft/50 px-4 py-3">
        <p className="text-[12.5px] font-semibold text-accent">一句话结论</p>
        <p className="mt-1 text-[15px] leading-relaxed text-ink">{lesson.keyTakeaway}</p>
      </div>

      <div className="mt-5 flex flex-col gap-3 text-[13.5px] sm:flex-row sm:items-center sm:justify-between">
        <p className="text-ink-muted">
          前置知识：
          {prerequisites.length === 0 ? (
            <span className="text-ink-faint">无，可以直接开始</span>
          ) : (
            prerequisites.map((item, position) => (
              <span key={item.id}>
                {position > 0 && '、'}
                <AppLink to={lessonPath(item.subjectId, item.slug)} className="text-accent hover:underline">
                  {item.title}
                </AppLink>
                {getLessonStatus(snapshot, item.id) === 'completed' && (
                  <Check size={13} className="ml-0.5 inline text-mvp" aria-label="已完成" />
                )}
              </span>
            ))
          )}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <BookmarkButton kind="lesson" targetId={lesson.id} />
          <SegmentedControl<LessonStatus>
            label="学习状态"
            size="sm"
            value={status}
            onChange={(next) => void progress.setLessonStatus(lesson.id, next)}
            options={[
              { value: 'not_started', label: '未开始' },
              { value: 'in_progress', label: '学习中' },
              { value: 'completed', label: '已完成' },
            ]}
          />
        </div>
      </div>
      <ReadingHint status={status} readPercent={readPercent} />
    </header>
  );
}

/** 当前轨道不包含本知识点时的提示条。 */
export function TrackMismatchNotice({ tracks }: { tracks: readonly TrackId[] }) {
  const { state, setUrlState } = useUrlState();
  if (tracks.includes(state.track)) return null;
  const target = tracks[0];
  if (!target) return null;
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-full/30 bg-full-soft/50 px-4 py-2.5 text-[13.5px] text-ink">
      <span>
        这是{TRACK_LABELS[target]}路线的内容，当前处于{TRACK_LABELS[state.track]}路线，左侧目录中不会显示它。
      </span>
      <button type="button" onClick={() => setUrlState({ track: target })} className="font-medium text-full hover:underline">
        切换到{TRACK_LABELS[target]}路线
      </button>
    </div>
  );
}

export function PitfallList({ pitfalls }: { pitfalls: readonly IPitfall[] }) {
  return (
    <ul className="space-y-3">
      {pitfalls.map((pitfall) => (
        <li key={pitfall.title} className="rounded-lg border border-line bg-surface">
          <p className="flex items-start gap-2 px-4 pt-3 text-[15px] font-semibold text-ink">
            <TriangleAlert size={16} className="mt-0.5 shrink-0 text-eco" aria-hidden />
            {pitfall.title}
          </p>
          <p className="px-4 pt-1.5 pl-10 text-[14px] leading-relaxed text-ink-muted">{pitfall.description}</p>
          <p className="mt-3 border-t border-line px-4 py-2.5 pl-10 text-[14px] leading-relaxed text-ink">
            <span className="font-medium text-mvp">正确做法：</span>
            {pitfall.fix}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** AI 协作与排雷卡：一键复制 Spec Prompt、AI 常见暗坑、人工验收口诀。 */
export function AiGuidanceCard({ guidance }: { guidance: IAiGuidance }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="border-b border-line bg-accent-soft/35 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-ink">
            <Sparkles size={15} className="shrink-0 text-accent" aria-hidden />
            <span>规范化提示词（Spec Prompt）</span>
          </div>
          <CopyButton
            text={guidance.specPrompt}
            idleLabel="复制 Prompt"
            ariaIdleLabel="复制 Spec Prompt"
            className="border border-line bg-surface"
          />
        </div>
        <pre className="mt-2.5 whitespace-pre-wrap rounded-md border border-line bg-code px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed text-ink">
          {guidance.specPrompt}
        </pre>
      </div>

      <div className="grid divide-y divide-line md:grid-cols-2 md:divide-x md:divide-y-0">
        <div className="p-4">
          <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-ink">
            <TriangleAlert size={15} className="shrink-0 text-eco" aria-hidden />
            AI 常见暗坑
          </p>
          <ul className="mt-2.5 space-y-2 text-[13.5px] leading-relaxed text-ink-muted">
            {guidance.commonAiTraps.map((trap) => (
              <li key={trap} className="flex items-start gap-2">
                <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-eco" />
                <span>{trap}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4">
          <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-ink">
            <ShieldCheck size={15} className="shrink-0 text-mvp" aria-hidden />
            人工验收口诀
          </p>
          <ol className="mt-2.5 space-y-2 text-[13.5px] leading-relaxed text-ink">
            {guidance.reviewChecklist.map((item, idx) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-px inline-flex size-4.5 shrink-0 items-center justify-center rounded-full bg-mvp-soft text-[11px] font-semibold text-mvp tabular-nums">
                  {idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

/** 交互式“给 AI 代码找茬”挑战：默认展示带暗坑代码，折叠提示、修复后对照代码与解析。 */
export function DebugChallengeCard({ challenge }: { challenge: IDebugChallenge }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <Bug size={16} className="shrink-0 text-danger" aria-hidden />
        <h3 className="text-[15.5px] font-semibold text-ink">{challenge.title}</h3>
        <Badge tone="danger">待排雷代码</Badge>
      </div>

      <div className="p-4">
        <p className="mb-2.5 text-[13.5px] text-ink-muted">
          下面这段代码能跑通或看似合理，但藏着典型的静默暗坑。先独立找出问题，再展开提示或修复对照：
        </p>
        <CodeBlock code={challenge.buggyCode} language={challenge.language} filename="buggy-snippet" />

        <div className="mt-3 space-y-2.5">
          <Disclosure
            className="rounded-lg border border-line"
            summaryClassName="rounded-lg px-3.5 py-2.5 hover:bg-subtle/60"
            bodyClassName="border-t border-line bg-subtle/30 px-3.5 py-3"
            summary={
              <span className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ink">
                <Lightbulb size={14} className="text-eco" aria-hidden />
                排雷提示
              </span>
            }
            aside={<span className="shrink-0 text-xs text-ink-faint">点击展开线索</span>}
          >
            <p className="text-[14px] leading-relaxed text-ink">{challenge.hint}</p>
          </Disclosure>

          <Disclosure
            className="rounded-lg border border-line"
            summaryClassName="rounded-lg px-3.5 py-2.5 hover:bg-subtle/60"
            bodyClassName="border-t border-line px-3.5 py-3.5"
            summary={
              <span className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ink">
                <ShieldCheck size={14} className="text-mvp" aria-hidden />
                修复后代码与根因解析
              </span>
            }
            aside={<span className="shrink-0 text-xs text-ink-faint">展开前后对照</span>}
          >
            <div className="grid gap-3 lg:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center gap-1.5">
                  <Badge tone="danger">暗坑原代码</Badge>
                </div>
                <CodeBlock code={challenge.buggyCode} language={challenge.language} />
              </div>
              <div>
                <div className="mb-1.5 flex items-center gap-1.5">
                  <Badge tone="mvp">修复后代码</Badge>
                </div>
                <CodeBlock code={challenge.fixedCode} language={challenge.language} />
              </div>
            </div>
            <div className="mt-3.5 rounded-md border-l-[3px] border-mvp bg-mvp-soft/40 px-3.5 py-2.5 text-[14px] leading-relaxed text-ink">
              <span className="font-semibold text-mvp">根因解析：</span>
              {challenge.explanation}
            </div>
          </Disclosure>
        </div>
      </div>
    </div>
  );
}

/** 掌握度自检：勾选状态写入进度存储，全部勾选后自动标记完成。 */
export function LessonChecklist({ lesson }: { lesson: ILesson }) {
  const { progress } = useAdapters();
  const snapshot = useProgressSnapshot();
  const record = snapshot.lessons[lesson.id];
  const checked = new Set(record?.checkedItemIds ?? []);
  const allItemIds = lesson.checklist.map((item) => item.id);
  const done = allItemIds.filter((id) => checked.has(id)).length;
  const completed = record?.status === 'completed';

  return (
    <div className="rounded-lg border border-line bg-surface">
      <ul className="divide-y divide-line">
        {lesson.checklist.map((item) => {
          const isChecked = checked.has(item.id);
          return (
            <li key={item.id}>
              <label className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-subtle/50">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={(event) =>
                    void progress.toggleChecklistItem({
                      lessonId: lesson.id,
                      itemId: item.id,
                      checked: event.target.checked,
                      allItemIds,
                    })
                  }
                  className="mt-0.5 size-4 shrink-0 accent-[var(--ca-mvp)]"
                />
                <span className={cn('text-[14.5px] leading-relaxed', isChecked ? 'text-ink-muted' : 'text-ink')}>{item.text}</span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-line px-4 py-2.5 text-[13px] text-ink-muted">
        {completed ? (
          <span className="font-medium text-mvp">本节已完成。两条路线的进度都会计入。</span>
        ) : (
          <>
            已确认 {done}/{allItemIds.length} 项，全部勾选后自动标记为已完成。
          </>
        )}
      </p>
    </div>
  );
}

/** 状态控件下方的说明：浏览进度会自动记录，但“完成”要靠自检或手动标记。 */
function ReadingHint({ status, readPercent }: { status: LessonStatus; readPercent: number }) {
  if (status === 'completed') return null;
  return (
    <p className="mt-2 text-[12px] leading-relaxed text-ink-faint sm:text-right">
      {readPercent >= READ_THROUGH_PERCENT ? (
        <>
          已读完这一站。做完
          <AnchorLink id={LESSON_SECTIONS.checklist.id} className="mx-0.5 text-accent hover:underline">
            {LESSON_SECTIONS.checklist.title}
          </AnchorLink>
          或点“已完成”可记录进度。再用随堂练习检验能否独立完成。
        </>
      ) : readPercent > 0 ? (
        `浏览进度自动记录：已读到 ${readPercent}%，读到 ${READ_THROUGH_PERCENT}% 算读完`
      ) : (
        `往下读时会自动记录浏览进度，读到 ${READ_THROUGH_PERCENT}% 算读完`
      )}
    </p>
  );
}

export function LessonPager({
  previous,
  next,
  nextStage = null,
}: {
  previous: ILesson | null;
  next: ILesson | null;
  /** 下一篇属于下一阶段时给出阶段信息，提醒读者要换阶段了。 */
  nextStage?: { number: number; title: string } | null;
}) {
  if (!previous && !next) return null;
  return (
    <nav aria-label="上一篇与下一篇" className="mt-14 grid gap-3 border-t border-line pt-6 sm:grid-cols-2">
      {previous ? (
        <AppLink
          to={lessonPath(previous.subjectId, previous.slug)}
          className="group rounded-lg border border-line px-4 py-3 hover:border-line-strong"
        >
          <span className="flex items-center gap-1 text-[12.5px] text-ink-faint">
            <ArrowLeft size={13} aria-hidden />
            上一篇
          </span>
          <span className="mt-1 block text-[14.5px] font-medium text-ink group-hover:text-accent">{previous.title}</span>
        </AppLink>
      ) : (
        <span />
      )}
      {next && (
        <AppLink
          to={lessonPath(next.subjectId, next.slug)}
          className="group rounded-lg border border-line px-4 py-3 text-right hover:border-line-strong"
        >
          <span className="flex items-center justify-end gap-1 text-[12.5px] text-ink-faint">
            {nextStage ? `下一篇 · 进入阶段 ${nextStage.number}：${nextStage.title}` : '下一篇'}
            <ArrowRight size={13} aria-hidden />
          </span>
          <span className="mt-1 block text-[14.5px] font-medium text-ink group-hover:text-accent">{next.title}</span>
        </AppLink>
      )}
    </nav>
  );
}

/** 右侧页内目录（宽屏显示）。 */
export function LessonToc({ items }: { items: readonly IOutlineItem[] }) {
  const activeId = useActiveHeading(items.map((item) => item.id));
  return (
    <nav aria-label="本页目录" className="text-[13px]">
      <p className="mb-2.5 font-medium text-ink">本页目录</p>
      <ul className="space-y-0.5 border-l border-line">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <li key={item.id}>
              <AnchorLink
                id={item.id}
                className={cn(
                  '-ml-px block border-l py-1 pr-2 leading-snug',
                  item.level === 1 && 'pl-3',
                  item.level === 2 && 'pl-6',
                  item.level === 3 && 'pl-9',
                  active ? 'border-accent text-accent' : 'border-transparent text-ink-muted hover:text-ink',
                )}
              >
                {item.text}
              </AnchorLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

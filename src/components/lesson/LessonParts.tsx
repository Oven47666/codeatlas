import { ArrowLeft, ArrowRight, Check, Clock, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAdapters, useProgressSnapshot } from '@/app/adapters-context';
import { AnchorLink, AppLink } from '@/app/AppLink';
import { useCatalog } from '@/app/catalog-context';
import { useUrlState } from '@/app/url-state';
import { BookmarkButton } from '@/components/progress/BookmarkButton';
import { DifficultyBadge, PriorityBadge, TrackBadge } from '@/components/ui/Badge';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { getLessonStatus } from '@/core/progress/stats';
import type { IOutlineItem } from '@/features/lesson/lesson-outline';
import { useActiveHeading } from '@/hooks/use-active-heading';
import { cn } from '@/lib/cn';
import { formatMinutes, TRACK_LABELS } from '@/lib/labels';
import { lessonPath, subjectPath } from '@/lib/routes';
import type { ILesson, IPitfall, LessonStatus, TrackId } from '@/types';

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
export function LessonHeader({ lesson, tracks }: { lesson: ILesson; tracks: readonly TrackId[] }) {
  const index = useCatalog();
  const { progress } = useAdapters();
  const snapshot = useProgressSnapshot();
  const status = getLessonStatus(snapshot, lesson.id);
  const subject = index.subjectById.get(lesson.subjectId);
  const module = index.moduleById.get(lesson.moduleId);
  const prerequisites = lesson.prerequisites
    .map((id) => index.lessonById.get(id))
    .filter((item) => item !== undefined);

  return (
    <header className="mb-10">
      <nav aria-label="位置" className="mb-4 flex flex-wrap items-center gap-1.5 text-[13px] text-ink-muted">
        {subject && (
          <AppLink to={subjectPath(subject.id)} className="hover:text-ink">
            {subject.name}
          </AppLink>
        )}
        <span className="text-ink-faint">/</span>
        <span>{module?.title}</span>
      </nav>

      <div className="flex flex-wrap items-center gap-2">
        {tracks.includes('mvp') ? <TrackBadge track="mvp" /> : <TrackBadge track="full" />}
        <PriorityBadge priority={lesson.priority} inMvp={false} />
        <DifficultyBadge difficulty={lesson.difficulty} />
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

export function LessonPager({ previous, next }: { previous: ILesson | null; next: ILesson | null }) {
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
            下一篇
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

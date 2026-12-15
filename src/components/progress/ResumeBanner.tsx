import { ArrowRight } from 'lucide-react';
import { AppLink } from '@/app/AppLink';
import { PRIORITY_COLOR_VARS } from '@/components/ui/Badge';
import { StationDot } from '@/components/ui/StationDot';
import type { IResumePoint } from '@/features/nav/resume';
import { describeEngagement } from '@/lib/labels';
import { lessonPath } from '@/lib/routes';

/** 路线图顶部的“继续学习”：告诉读者上次停在哪个阶段的哪一站、读到哪了。 */
export function ResumeBanner({ point, stageTotal }: { point: IResumePoint; stageTotal: number }) {
  const { station, moduleItem, stageNumber, position, resumed } = point;
  const { lesson } = station;
  return (
    <section
      aria-label="继续学习"
      className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-accent/30 bg-accent-soft/40 px-4 py-3.5"
    >
      <StationDot
        engagement={station.engagement}
        readPercent={station.readPercent}
        color={PRIORITY_COLOR_VARS[lesson.priority]}
        size={22}
      />
      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] text-ink-muted tabular-nums">
          {resumed ? '上次学到' : '从这里出发'}：阶段 {stageNumber}/{stageTotal} {moduleItem.module.title}，第 {position + 1}/
          {moduleItem.lessons.length} 站
        </p>
        <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-[15.5px] font-semibold text-ink">
          {lesson.title}
          {resumed && (
            <span className="text-[12.5px] font-normal text-ink-faint">
              {describeEngagement(station.engagement, station.readPercent)}
            </span>
          )}
        </p>
      </div>
      <AppLink
        to={lessonPath(lesson.subjectId, lesson.slug)}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-accent px-3.5 text-[13.5px] font-medium text-white hover:opacity-90 dark:text-canvas"
      >
        {resumed ? '继续学习' : '开始学习'}
        <ArrowRight size={14} aria-hidden />
      </AppLink>
    </section>
  );
}

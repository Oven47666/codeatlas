import { ArrowRight, Flag, Hammer } from 'lucide-react';
import { useEffect, useRef, type CSSProperties } from 'react';
import { AppLink } from '@/app/AppLink';
import { describeProgress, ProgressMeter } from '@/components/progress/ProgressMeter';
import { PRIORITY_COLOR_VARS } from '@/components/ui/Badge';
import { StationDot } from '@/components/ui/StationDot';
import type { ILessonGuide, LessonGuideNext } from '@/features/nav/lesson-guide';
import { cn } from '@/lib/cn';
import { describeEngagement, TRACK_LABELS } from '@/lib/labels';
import { casePath, lessonPath, ROUTES, subjectPath } from '@/lib/routes';

/**
 * 知识页顶部的“你在这里”：像地铁车厢里的线路图一样，标出当前阶段的全部站点、
 * 你所在的站、每一站读到哪了，以及读完这一站之后去哪。
 */
export function LessonGuide({ guide }: { guide: ILessonGuide }) {
  const { subject, track, module, stageNumber, stageTotal, stations, position, route, capstone } = guide;
  const columns = stations.length + (capstone ? 1 : 0);
  const lineRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLLIElement>(null);

  // 窄屏上线路图需要横向滚动：把“你在这里”滚到可见区域中间
  useEffect(() => {
    const line = lineRef.current;
    const current = currentRef.current;
    if (!line || !current || line.scrollWidth <= line.clientWidth) return;
    line.scrollLeft = current.offsetLeft - (line.clientWidth - current.clientWidth) / 2;
  }, [position, module.id]);

  return (
    <nav aria-label="学习位置" className="plate relative isolate mb-9 overflow-clip rounded-[14px]">
      <div
        className="contour-field"
        aria-hidden
        style={
          {
            '--contour-size': '960px 576px',
            '--contour-position': 'right -120px center',
            '--contour-fade': 'linear-gradient(90deg, transparent 30%, #000 95%)',
          } as CSSProperties
        }
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-2.5">
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-[13px] text-ink-muted">
          <AppLink to={subjectPath(subject.id)} className="hover:text-accent">
            {subject.name} · {TRACK_LABELS[track]}路线
          </AppLink>
          <span className="text-ink-faint" aria-hidden>
            /
          </span>
          <span className="tabular-nums">
            阶段 {stageNumber}/{stageTotal}
          </span>
          <span className="font-semibold text-ink">{module.title}</span>
          <span className="text-ink-faint tabular-nums">
            第 {position + 1} 站，共 {stations.length} 站
          </span>
        </p>
        <div
          className="ml-auto flex shrink-0 items-center gap-2 text-[12px] text-ink-faint tabular-nums"
          title={`整条路线：${describeProgress(route)}`}
        >
          <ProgressMeter {...route} className="w-20" />
          <span>
            看过 {route.opened} · 完成 {route.completed}/{route.total}
          </span>
        </div>
      </div>

      <div ref={lineRef} className="scrollbar-thin relative overflow-x-auto px-2 pt-4 pb-3">
        <ol className="grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(6.25rem, 1fr))` }}>
          {stations.map((station, stationIndex) => {
            const current = stationIndex === position;
            const color = PRIORITY_COLOR_VARS[station.lesson.priority];
            const hasNext = stationIndex < stations.length - 1 || capstone !== null;
            const state = current
              ? station.readPercent > 0 && station.engagement === 'browsing'
                ? `你在这里 · 读到 ${station.readPercent}%`
                : '你在这里'
              : describeEngagement(station.engagement, station.readPercent);
            return (
              <li
                key={station.lesson.id}
                ref={current ? currentRef : undefined}
                className="relative flex flex-col items-center px-1.5 text-center"
              >
                {hasNext && (
                  <span
                    aria-hidden
                    className="absolute top-[8px] right-[calc(-50%+12px)] left-[calc(50%+12px)] h-0.5 rounded-full"
                    style={{ background: station.engagement === 'completed' ? color : 'var(--ca-line)' }}
                  />
                )}
                <span className={cn('rounded-full', current && 'ring-4 ring-accent/20')}>
                  <StationDot engagement={station.engagement} readPercent={station.readPercent} color={color} size={18} />
                </span>
                {current ? (
                  <span aria-current="page" className="mt-2 line-clamp-2 text-[13px] leading-snug font-semibold text-accent">
                    {station.lesson.title}
                  </span>
                ) : (
                  <AppLink
                    to={lessonPath(station.lesson.subjectId, station.lesson.slug)}
                    className="mt-2 line-clamp-2 text-[13px] leading-snug text-ink-muted hover:text-accent"
                  >
                    {station.lesson.title}
                  </AppLink>
                )}
                <span className={cn('mt-0.5 text-[11.5px]', current ? 'font-medium text-accent' : 'text-ink-faint')}>{state}</span>
              </li>
            );
          })}
          {capstone && (
            <li className="flex flex-col items-center px-1.5 text-center">
              <span className="inline-flex size-[18px] items-center justify-center rounded-[5px] border-2 border-mvp bg-mvp-soft text-mvp">
                <Hammer size={10} strokeWidth={2.6} aria-hidden />
              </span>
              <AppLink to={casePath(capstone.id)} className="mt-2 line-clamp-2 text-[13px] leading-snug text-ink-muted hover:text-mvp">
                {capstone.title}
              </AppLink>
              <span className="mt-0.5 text-[11.5px] text-ink-faint">阶段综合实战</span>
            </li>
          )}
        </ol>
      </div>

      <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        {module.outcomes.length > 0 ? (
          <p className="min-w-0 text-[13px] leading-relaxed text-ink-muted">
            <span className="text-ink-faint">这一阶段学完能：</span>
            {module.outcomes.join('；')}
          </p>
        ) : (
          <span />
        )}
        <NextStop next={guide.next} />
      </div>
    </nav>
  );
}

const NEXT_LINK_CLASS =
  'group inline-flex max-w-full shrink-0 items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-[13px] hover:border-accent';

function NextStop({ next }: { next: LessonGuideNext }) {
  if (next.kind === 'lesson') {
    return (
      <AppLink to={lessonPath(next.lesson.subjectId, next.lesson.slug)} className={NEXT_LINK_CLASS}>
        <span className="text-ink-faint">下一站</span>
        <span className="truncate font-medium text-ink group-hover:text-accent">{next.lesson.title}</span>
        <ArrowRight size={14} className="shrink-0 text-ink-faint group-hover:text-accent" aria-hidden />
      </AppLink>
    );
  }
  if (next.kind === 'capstone') {
    return (
      <AppLink to={casePath(next.caseStudy.id)} className={cn(NEXT_LINK_CLASS, 'hover:border-mvp')}>
        <span className="text-ink-faint">本阶段最后一站，接着做</span>
        <span className="truncate font-medium text-mvp">综合实战</span>
        <ArrowRight size={14} className="shrink-0 text-mvp" aria-hidden />
      </AppLink>
    );
  }
  if (next.kind === 'stage') {
    return (
      <AppLink to={lessonPath(next.lesson.subjectId, next.lesson.slug)} className={NEXT_LINK_CLASS}>
        <span className="text-ink-faint">下一阶段</span>
        <span className="truncate font-medium text-ink group-hover:text-accent">
          {next.stageNumber}. {next.module.title}
        </span>
        <ArrowRight size={14} className="shrink-0 text-ink-faint group-hover:text-accent" aria-hidden />
      </AppLink>
    );
  }
  return (
    <AppLink to={ROUTES.progress} className={NEXT_LINK_CLASS}>
      <Flag size={14} className="shrink-0 text-mvp" aria-hidden />
      <span className="font-medium text-ink group-hover:text-accent">路线终点站，去看看学习记录</span>
    </AppLink>
  );
}

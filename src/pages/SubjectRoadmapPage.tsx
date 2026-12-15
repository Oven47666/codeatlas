import { BookOpen, Hammer, LayoutGrid, Table2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { useProgressSnapshot } from '@/app/adapters-context';
import { AppLink } from '@/app/AppLink';
import { useCatalog } from '@/app/catalog-context';
import { useUrlState } from '@/app/url-state';
import { TrackSwitcher } from '@/components/layout/TrackSwitcher';
import { describeProgress, ProgressMeter } from '@/components/progress/ProgressMeter';
import { ResumeBanner } from '@/components/progress/ResumeBanner';
import { Badge, DifficultyBadge, PRIORITY_COLOR_VARS, PriorityBadge, StabilityBadge, TrackBadge } from '@/components/ui/Badge';
import { EmptyState, PageContainer, PageHeader, useDocumentTitle } from '@/components/ui/Page';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StationDot } from '@/components/ui/StationDot';
import { SubjectIcon } from '@/components/ui/SubjectIcon';
import { computeTrackProgress } from '@/core/progress/stats';
import { getTrackLessons, type ICatalogIndex } from '@/features/catalog/catalog-index';
import { buildNavTree, countEngagement, type INavModule } from '@/features/nav/nav-tree';
import { findResumePoint } from '@/features/nav/resume';
import { cn } from '@/lib/cn';
import { describeEngagement, formatMinutes, formatPercent } from '@/lib/labels';
import { casePath, lessonPath, subjectPath } from '@/lib/routes';
import type { RoadmapView, TrackId } from '@/types';
import { NotFoundPage } from './NotFoundPage';

function PrerequisiteLinks({ index, ids }: { index: ICatalogIndex; ids: readonly string[] }) {
  const lessons = ids.map((id) => index.lessonById.get(id)).filter((lesson) => lesson !== undefined);
  if (lessons.length === 0) return <span className="text-ink-faint">无</span>;
  return (
    <span className="inline-flex flex-wrap gap-x-2 gap-y-0.5">
      {lessons.map((lesson) => (
        <AppLink key={lesson.id} to={lessonPath(lesson.subjectId, lesson.slug)} className="text-accent hover:underline">
          {lesson.title}
        </AppLink>
      ))}
    </span>
  );
}

/** 路线卡片视图：模块是轨道上的区段，知识点是站点。 */
function StageCapstoneLink({ index, caseId }: { index: ICatalogIndex; caseId: string | undefined }) {
  const caseStudy = caseId ? index.caseById.get(caseId) : undefined;
  if (!caseStudy) return null;
  return (
    <AppLink
      to={casePath(caseStudy.id)}
      className="mt-1 ml-9 flex items-center gap-2.5 rounded-lg border border-dashed border-mvp/45 bg-mvp-soft/30 px-4 py-2.5 text-[13.5px] hover:border-mvp"
    >
      <Hammer size={15} className="shrink-0 text-mvp" aria-hidden />
      <span className="font-medium text-mvp">阶段综合实战</span>
      <span className="min-w-0 truncate text-ink">{caseStudy.title}</span>
      <span className="ml-auto shrink-0 text-[12.5px] text-ink-faint tabular-nums">{formatMinutes(caseStudy.estimatedMinutes)}</span>
    </AppLink>
  );
}

function RouteCards({
  modules,
  subjectId,
  track,
  index,
  resumeLessonId,
}: {
  modules: readonly INavModule[];
  subjectId: string;
  track: TrackId;
  index: ICatalogIndex;
  /** 上次学到的知识点，卡片上标出“上次在这里”。 */
  resumeLessonId: string | null;
}) {
  return (
    <ol className="space-y-10">
      {modules.map((moduleItem, moduleIndex) => (
        <li key={moduleItem.module.id}>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[13px] font-medium text-ink-faint tabular-nums">阶段 {moduleIndex + 1}</span>
            <h2 className="text-[19px] font-semibold text-ink">{moduleItem.module.title}</h2>
            {moduleItem.module.track === 'full' && <TrackBadge track="full" />}
            <span className="text-[12.5px] text-ink-faint tabular-nums">
              {describeProgress({ total: moduleItem.lessons.length, ...moduleItem })}，约 {formatMinutes(moduleItem.totalMinutes)}
            </span>
          </div>
          <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-ink-muted">{moduleItem.module.summary}</p>
          {moduleItem.module.outcomes.length > 0 && (
            <ul className="mt-2.5 flex flex-wrap gap-1.5">
              {moduleItem.module.outcomes.map((outcome) => (
                <li key={outcome} className="rounded border border-line px-2 py-0.5 text-[12.5px] text-ink-muted">
                  {outcome}
                </li>
              ))}
            </ul>
          )}

          <ol className="mt-5">
            {moduleItem.lessons.map((item, lessonIndex) => {
              const { lesson, status, engagement, readPercent } = item;
              const color = PRIORITY_COLOR_VARS[lesson.priority];
              const isLast = lessonIndex === moduleItem.lessons.length - 1;
              const isResume = lesson.id === resumeLessonId;
              const isPublished = lesson.contentStatus === 'published';
              return (
                <li key={lesson.id} className="relative pb-3 pl-9">
                  {!isLast && (
                    <span
                      aria-hidden
                      className="absolute top-6 bottom-0 left-[9px] w-0.5 rounded-full"
                      style={{ background: status === 'completed' ? color : 'var(--ca-line)' }}
                    />
                  )}
                  <StationDot
                    engagement={engagement}
                    readPercent={readPercent}
                    color={color}
                    size={20}
                    className="absolute top-3.5 left-0"
                  />
                  <AppLink
                    to={lessonPath(subjectId, lesson.slug)}
                    className={cn(
                      'block rounded-lg border px-4 py-3 transition-colors',
                      isPublished
                        ? 'border-line-strong/80 bg-surface shadow-2xs hover:border-accent'
                        : 'border-line/70 bg-surface/55 opacity-75 hover:border-line-strong hover:bg-surface hover:opacity-100',
                      isResume && 'border-accent ring-2 ring-accent/15',
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                      <h3 className={cn('text-[15px] font-semibold', isPublished ? 'text-ink' : 'text-ink-muted')}>
                        {lesson.title}
                      </h3>
                      {isPublished ? (
                        <Badge tone="accent" title="已包含完整 Markdown 图文精讲、代码对照与练习">
                          <BookOpen size={11} aria-hidden />
                          精讲就绪
                        </Badge>
                      ) : (
                        <Badge tone="neutral" title="当前提供核心结论、避坑、代码示例与自检清单，完整图文撰写中">
                          正文撰写中
                        </Badge>
                      )}
                      <PriorityBadge priority={lesson.priority} inMvp={item.tracks.includes('mvp')} />
                      <DifficultyBadge difficulty={lesson.difficulty} />
                      {lesson.stability && lesson.stability !== 'evergreen' && (
                        <StabilityBadge stability={lesson.stability} />
                      )}
                      <span className="ml-auto flex items-center gap-2 text-[12.5px] text-ink-faint tabular-nums">
                        {isResume && <span className="font-medium text-accent">上次在这里</span>}
                        {engagement !== 'unvisited' && <span>{describeEngagement(engagement, readPercent)}</span>}
                        {formatMinutes(lesson.estimatedMinutes)}
                      </span>
                    </div>
                    <p
                      className={cn(
                        'mt-1.5 text-[13.5px] leading-relaxed',
                        isPublished ? 'text-ink-muted' : 'text-ink-faint',
                      )}
                    >
                      {lesson.summary}
                    </p>
                  </AppLink>
                </li>
              );
            })}
          </ol>
          <StageCapstoneLink index={index} caseId={moduleItem.module.capstoneCaseId} />
        </li>
      ))}
      {track === 'mvp' && (
        <li className="text-[13px] text-ink-faint">切换到全知识路线，可以看到进阶语法与第三方库生态部分。</li>
      )}
    </ol>
  );
}

/** 高密度表格视图：便于整体浏览与对比。 */
function RouteTable({ modules, subjectId, index }: { modules: readonly INavModule[]; subjectId: string; index: ICatalogIndex }) {
  let counter = 0;
  return (
    <div className="scrollbar-thin overflow-x-auto rounded-lg border border-line bg-surface">
      <table className="w-full min-w-[52rem] border-collapse text-[13.5px]">
        <thead className="bg-subtle/60 text-left text-[12.5px] text-ink-muted">
          <tr>
            <th className="w-10 px-3 py-2 font-medium">序号</th>
            <th className="px-3 py-2 font-medium">知识点</th>
            <th className="px-3 py-2 font-medium">模块</th>
            <th className="px-3 py-2 font-medium">级别</th>
            <th className="px-3 py-2 font-medium">难度</th>
            <th className="px-3 py-2 text-right font-medium">时长</th>
            <th className="px-3 py-2 font-medium">状态</th>
            <th className="px-3 py-2 font-medium">前置知识</th>
          </tr>
        </thead>
        <tbody>
          {modules.flatMap((moduleItem) =>
            moduleItem.lessons.map((item) => {
              counter += 1;
              const { lesson, engagement, readPercent } = item;
              const isPublished = lesson.contentStatus === 'published';
              return (
                <tr
                  key={lesson.id}
                  className={cn('border-t border-line align-top', !isPublished && 'opacity-75 hover:opacity-100')}
                >
                  <td className="px-3 py-2.5 text-ink-faint tabular-nums">{counter}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <AppLink
                        to={lessonPath(subjectId, lesson.slug)}
                        className={cn('font-medium hover:text-accent', isPublished ? 'text-ink' : 'text-ink-muted')}
                      >
                        {lesson.title}
                      </AppLink>
                      {isPublished ? <Badge tone="accent">精讲就绪</Badge> : <Badge tone="neutral">正文撰写中</Badge>}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-ink-muted">{moduleItem.module.title}</td>
                  <td className="px-3 py-2.5">
                    <PriorityBadge priority={lesson.priority} inMvp={item.tracks.includes('mvp')} />
                  </td>
                  <td className="px-3 py-2.5">
                    <DifficultyBadge difficulty={lesson.difficulty} />
                  </td>
                  <td className="px-3 py-2.5 text-right text-ink-muted tabular-nums">{lesson.estimatedMinutes} 分钟</td>
                  <td className="px-3 py-2.5">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-ink-muted">
                      <StationDot
                        engagement={engagement}
                        readPercent={readPercent}
                        color={PRIORITY_COLOR_VARS[lesson.priority]}
                        size={12}
                      />
                      {describeEngagement(engagement, readPercent)}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[13px]">
                    <PrerequisiteLinks index={index} ids={lesson.prerequisites} />
                  </td>
                </tr>
              );
            }),
          )}
        </tbody>
      </table>
    </div>
  );
}

export function SubjectRoadmapPage() {
  const { subjectId = '' } = useParams();
  const index = useCatalog();
  const snapshot = useProgressSnapshot();
  const { state, setUrlState } = useUrlState();
  const [publishedOnly, setPublishedOnly] = useState(false);
  const subject = index.subjectById.get(subjectId);
  useDocumentTitle(subject ? `${subject.name} 学习路线` : null);

  const navSubject = useMemo(
    () => buildNavTree(index, state.track, snapshot).find((item) => item.subject.id === subjectId),
    [index, state.track, snapshot, subjectId],
  );

  const allModules = navSubject?.modules ?? [];
  const publishedCount = useMemo(
    () =>
      allModules.reduce(
        (sum, mod) => sum + mod.lessons.filter((item) => item.lesson.contentStatus === 'published').length,
        0,
      ),
    [allModules],
  );

  const modules = useMemo<readonly INavModule[]>(() => {
    if (!publishedOnly) return allModules;
    return allModules
      .map((mod) => {
        const lessons = mod.lessons.filter((item) => item.lesson.contentStatus === 'published');
        const totalMinutes = lessons.reduce((sum, item) => sum + item.lesson.estimatedMinutes, 0);
        return { ...mod, lessons, totalMinutes, ...countEngagement(lessons) };
      })
      .filter((mod) => mod.lessons.length > 0);
  }, [allModules, publishedOnly]);

  if (!subject) return <NotFoundPage message={`没有找到学科「${subjectId}」。`} />;

  const stats = computeTrackProgress(state.track, getTrackLessons(index, subject.id, state.track), snapshot);
  const resumePoint = navSubject ? findResumePoint(navSubject, snapshot) : null;
  const prereqSubjects = subject.recommendedPrereqSubjects
    .map((id) => index.subjectById.get(id))
    .filter((item) => item !== undefined);

  return (
    <PageContainer wide>
      <PageHeader
        meta={
          <>
            <SubjectIcon name={subject.icon} size={18} className="text-ink-muted" />
            <TrackBadge track={state.track} />
            <span className="text-[13px] text-ink-muted tabular-nums">
              {describeProgress(stats)}（完成{' '}
              {formatPercent(stats.completionRate)}），精讲就绪 {publishedCount} 篇，共 {formatMinutes(stats.totalMinutes)}
            </span>
          </>
        }
        title={`${subject.name} 学习路线`}
        description={
          <>
            {subject.trackGoals[state.track] ?? subject.description}
            {prereqSubjects.length > 0 && (
              <span className="mt-1 block text-[13.5px]">
                建议先学：
                {prereqSubjects.map((item) => (
                  <AppLink key={item.id} to={subjectPath(item.id)} className="ml-1 text-accent hover:underline">
                    {item.name}
                  </AppLink>
                ))}
              </span>
            )}
          </>
        }
        actions={
          <>
            <button
              type="button"
              aria-pressed={publishedOnly}
              onClick={() => setPublishedOnly((value) => !value)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[12.5px] font-medium transition-colors',
                publishedOnly
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink',
              )}
            >
              <BookOpen size={13} aria-hidden />
              仅看已完结精讲
              <span className="rounded bg-subtle/80 px-1.5 py-px text-[11px] tabular-nums">{publishedCount}</span>
            </button>
            <TrackSwitcher size="sm" />
            <SegmentedControl<RoadmapView>
              label="路线视图"
              size="sm"
              value={state.view}
              onChange={(view) => setUrlState({ view }, { replace: true })}
              options={[
                {
                  value: 'cards',
                  label: (
                    <span className="inline-flex items-center gap-1">
                      <LayoutGrid size={13} aria-hidden />
                      路线
                    </span>
                  ),
                },
                {
                  value: 'table',
                  label: (
                    <span className="inline-flex items-center gap-1">
                      <Table2 size={13} aria-hidden />
                      表格
                    </span>
                  ),
                },
              ]}
            />
          </>
        }
      />

      <div className="mb-6">
        <ProgressMeter {...stats} tone={state.track} />
        <p className="mt-1.5 text-[12px] text-ink-faint">
          进度条由浅到深：看过、读完、完成。往下读会自动记录浏览进度；做完自检清单或手动标记才算完成。
        </p>
      </div>

      {resumePoint && navSubject && <ResumeBanner point={resumePoint} stageTotal={navSubject.modules.length} />}

      {allModules.length === 0 ? (
        <p className="text-[14px] text-ink-muted">这个学科在当前路线下还没有知识点。</p>
      ) : modules.length === 0 ? (
        <EmptyState title="当前路线下暂无已完结精讲">
          <button type="button" onClick={() => setPublishedOnly(false)} className="text-accent hover:underline">
            显示全部知识点（含撰写中）
          </button>
        </EmptyState>
      ) : state.view === 'table' ? (
        <RouteTable modules={modules} subjectId={subject.id} index={index} />
      ) : (
        <RouteCards
          modules={modules}
          subjectId={subject.id}
          track={state.track}
          index={index}
          resumeLessonId={resumePoint?.resumed ? resumePoint.station.lesson.id : null}
        />
      )}
    </PageContainer>
  );
}

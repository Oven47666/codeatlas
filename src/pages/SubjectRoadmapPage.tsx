import { LayoutGrid, Table2 } from 'lucide-react';
import { useMemo } from 'react';
import { useParams } from 'react-router';
import { useProgressSnapshot } from '@/app/adapters-context';
import { AppLink } from '@/app/AppLink';
import { useCatalog } from '@/app/catalog-context';
import { useUrlState } from '@/app/url-state';
import { TrackSwitcher } from '@/components/layout/TrackSwitcher';
import { Badge, DifficultyBadge, PRIORITY_COLOR_VARS, PriorityBadge, TrackBadge } from '@/components/ui/Badge';
import { PageContainer, PageHeader, useDocumentTitle } from '@/components/ui/Page';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StationDot } from '@/components/ui/StationDot';
import { SubjectIcon } from '@/components/ui/SubjectIcon';
import { computeTrackProgress } from '@/core/progress/stats';
import { getTrackLessons, type ICatalogIndex } from '@/features/catalog/catalog-index';
import { buildNavTree, type INavModule } from '@/features/nav/nav-tree';
import { cn } from '@/lib/cn';
import { formatMinutes, formatPercent, LESSON_STATUS_LABELS } from '@/lib/labels';
import { lessonPath, subjectPath } from '@/lib/routes';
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
function RouteCards({ modules, subjectId, track }: { modules: readonly INavModule[]; subjectId: string; track: TrackId }) {
  return (
    <ol className="space-y-10">
      {modules.map((moduleItem, moduleIndex) => (
        <li key={moduleItem.module.id}>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[13px] font-medium text-ink-faint tabular-nums">阶段 {moduleIndex + 1}</span>
            <h2 className="text-[19px] font-semibold text-ink">{moduleItem.module.title}</h2>
            {moduleItem.module.track === 'full' && <TrackBadge track="full" />}
            <span className="text-[12.5px] text-ink-faint tabular-nums">
              {moduleItem.completed}/{moduleItem.lessons.length} 已完成，约 {formatMinutes(moduleItem.totalMinutes)}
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
              const { lesson, status } = item;
              const color = PRIORITY_COLOR_VARS[lesson.priority];
              const isLast = lessonIndex === moduleItem.lessons.length - 1;
              return (
                <li key={lesson.id} className="relative pb-3 pl-9">
                  {!isLast && (
                    <span
                      aria-hidden
                      className="absolute top-6 bottom-0 left-[9px] w-0.5 rounded-full"
                      style={{ background: status === 'completed' ? color : 'var(--ca-line)' }}
                    />
                  )}
                  <StationDot status={status} color={color} size={20} className="absolute top-3.5 left-0" />
                  <AppLink
                    to={lessonPath(subjectId, lesson.slug)}
                    className="block rounded-lg border border-line bg-surface px-4 py-3 hover:border-line-strong"
                  >
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                      <h3 className="text-[15px] font-semibold text-ink">{lesson.title}</h3>
                      <PriorityBadge priority={lesson.priority} inMvp={item.tracks.includes('mvp')} />
                      <DifficultyBadge difficulty={lesson.difficulty} />
                      {lesson.contentStatus === 'planned' && <Badge tone="neutral">正文撰写中</Badge>}
                      <span className="ml-auto text-[12.5px] text-ink-faint tabular-nums">{formatMinutes(lesson.estimatedMinutes)}</span>
                    </div>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">{lesson.summary}</p>
                  </AppLink>
                </li>
              );
            })}
          </ol>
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
              const { lesson, status } = item;
              return (
                <tr key={lesson.id} className="border-t border-line align-top">
                  <td className="px-3 py-2.5 text-ink-faint tabular-nums">{counter}</td>
                  <td className="px-3 py-2.5">
                    <AppLink to={lessonPath(subjectId, lesson.slug)} className="font-medium text-ink hover:text-accent">
                      {lesson.title}
                    </AppLink>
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
                      <StationDot status={status} color={PRIORITY_COLOR_VARS[lesson.priority]} size={12} />
                      {LESSON_STATUS_LABELS[status]}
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
  const subject = index.subjectById.get(subjectId);
  useDocumentTitle(subject ? `${subject.name} 学习路线` : null);

  const navSubject = useMemo(
    () => buildNavTree(index, state.track, snapshot).find((item) => item.subject.id === subjectId),
    [index, state.track, snapshot, subjectId],
  );

  if (!subject) return <NotFoundPage message={`没有找到学科「${subjectId}」。`} />;

  const stats = computeTrackProgress(state.track, getTrackLessons(index, subject.id, state.track), snapshot);
  const modules = navSubject?.modules ?? [];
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
              已完成 {stats.completed}/{stats.total}（{formatPercent(stats.completionRate)}），共 {formatMinutes(stats.totalMinutes)}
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

      <div className="mb-6 h-1.5 overflow-hidden rounded-full bg-subtle" aria-hidden>
        <div
          className={cn('h-full rounded-full', state.track === 'mvp' ? 'bg-mvp' : 'bg-full')}
          style={{ width: formatPercent(stats.completionRate) }}
        />
      </div>

      {modules.length === 0 ? (
        <p className="text-[14px] text-ink-muted">这个学科在当前路线下还没有知识点。</p>
      ) : state.view === 'table' ? (
        <RouteTable modules={modules} subjectId={subject.id} index={index} />
      ) : (
        <RouteCards modules={modules} subjectId={subject.id} track={state.track} />
      )}
    </PageContainer>
  );
}

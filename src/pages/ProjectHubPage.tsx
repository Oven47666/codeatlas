import { ArrowLeft, Clock } from 'lucide-react';
import { useMemo } from 'react';
import { useParams } from 'react-router';
import { AppLink } from '@/app/AppLink';
import { useCatalog } from '@/app/catalog-context';
import { useUrlState } from '@/app/url-state';
import { CaseStudyView } from '@/components/case/CaseStudyView';
import { HubToolbar } from '@/components/hubs/HubToolbar';
import { TrackSwitcher } from '@/components/layout/TrackSwitcher';
import { BookmarkButton } from '@/components/progress/BookmarkButton';
import { DifficultyBadge, TrackBadge } from '@/components/ui/Badge';
import { EmptyState, PageContainer, PageHeader, useDocumentTitle } from '@/components/ui/Page';
import { filterCases } from '@/features/hubs/hub-filters';
import { formatMinutes } from '@/lib/labels';
import { casePath, lessonPath, ROUTES } from '@/lib/routes';
import { NotFoundPage } from './NotFoundPage';

export function ProjectHubPage() {
  useDocumentTitle('实战项目');
  const index = useCatalog();
  const { state, setUrlState } = useUrlState();
  const cases = useMemo(
    () =>
      filterCases(index.catalog.cases, index.subjectById, {
        subjectId: state.subject,
        track: state.track,
        keyword: state.q,
      }),
    [index, state.subject, state.track, state.q],
  );

  return (
    <PageContainer wide>
      <PageHeader
        title="实战项目"
        description="每个案例都有真实的业务背景、需求清单和起始代码。先独立完成，再展开思考提示与参考答案对照。"
        actions={<TrackSwitcher size="sm" />}
      />
      <HubToolbar placeholder="筛选案例" resultText={`${cases.length} 个`} />

      {cases.length === 0 ? (
        <EmptyState
          title="没有符合条件的案例"
          action={
            <button
              type="button"
              onClick={() => setUrlState({ q: '', subject: null }, { replace: true })}
              className="text-[13px] text-accent hover:underline"
            >
              清除学科与关键词筛选
            </button>
          }
        >
          {state.track === 'mvp' ? '最小要求路线只显示基础案例，切换到全知识路线可以看到综合项目。' : '换一个关键词再试试。'}
        </EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {cases.map((caseStudy) => {
            const subject = index.subjectById.get(caseStudy.subjectId);
            return (
              <li key={caseStudy.id}>
                <AppLink
                  to={casePath(caseStudy.id)}
                  className="flex h-full flex-col rounded-xl border border-line bg-surface p-5 hover:border-line-strong"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12.5px] font-medium text-ink-muted">{subject?.name}</span>
                    <TrackBadge track={caseStudy.track} />
                    <DifficultyBadge difficulty={caseStudy.difficulty} />
                    <span className="ml-auto inline-flex items-center gap-1 text-[12.5px] text-ink-faint">
                      <Clock size={13} aria-hidden />
                      {formatMinutes(caseStudy.estimatedMinutes)}
                    </span>
                  </div>
                  <h2 className="mt-3 text-[17px] font-semibold text-ink">{caseStudy.title}</h2>
                  <p className="mt-1.5 line-clamp-3 text-[13.5px] leading-relaxed text-ink-muted">{caseStudy.businessContext}</p>
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
                    {caseStudy.techStack.map((tech) => (
                      <span key={tech} className="rounded border border-line px-1.5 py-px font-mono text-[11.5px] text-ink-muted">
                        {tech}
                      </span>
                    ))}
                  </div>
                </AppLink>
              </li>
            );
          })}
        </ul>
      )}
    </PageContainer>
  );
}

export function CaseDetailPage() {
  const { caseId = '' } = useParams();
  const index = useCatalog();
  const caseStudy = index.caseById.get(caseId);
  useDocumentTitle(caseStudy?.title ?? null);
  if (!caseStudy) return <NotFoundPage message={`没有找到案例「${caseId}」。`} />;

  const related = caseStudy.relatedLessonIds
    .map((id) => index.lessonById.get(id))
    .filter((lesson) => lesson !== undefined);

  return (
    <PageContainer>
      <div className="mb-6 flex items-center justify-between gap-3">
        <AppLink to={ROUTES.projects} className="inline-flex items-center gap-1 text-[13px] text-ink-muted hover:text-ink">
          <ArrowLeft size={14} aria-hidden />
          全部实战项目
        </AppLink>
        <BookmarkButton kind="case" targetId={caseStudy.id} />
      </div>
      <CaseStudyView caseStudy={caseStudy} headingLevel={2} />
      {related.length > 0 && (
        <section className="mt-12 border-t border-line pt-6">
          <h2 className="text-[15px] font-semibold text-ink">用到的知识点</h2>
          <ul className="mt-3 space-y-1.5">
            {related.map((lesson) => (
              <li key={lesson.id}>
                <AppLink to={lessonPath(lesson.subjectId, lesson.slug)} className="text-[14px] text-accent hover:underline">
                  {lesson.title}
                </AppLink>
                <span className="ml-2 text-[13px] text-ink-muted">{lesson.summary}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </PageContainer>
  );
}

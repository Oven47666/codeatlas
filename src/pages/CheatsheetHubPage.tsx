import { useMemo } from 'react';
import { useLocation } from 'react-router';
import { AppLink } from '@/app/AppLink';
import { useCatalog } from '@/app/catalog-context';
import { useUrlState } from '@/app/url-state';
import { CodeSnippetView } from '@/components/code/CodeSnippetView';
import { HubToolbar } from '@/components/hubs/HubToolbar';
import { TrackSwitcher } from '@/components/layout/TrackSwitcher';
import { PriorityBadge } from '@/components/ui/Badge';
import { EmptyState, PageContainer, PageHeader, useDocumentTitle } from '@/components/ui/Page';
import { SubjectIcon } from '@/components/ui/SubjectIcon';
import { filterCheatsheets } from '@/features/hubs/hub-filters';
import { cn } from '@/lib/cn';
import { cheatsheetAnchorId, lessonPath } from '@/lib/routes';

export function CheatsheetHubPage() {
  useDocumentTitle('速查表');
  const index = useCatalog();
  const { hash } = useLocation();
  const { state, setUrlState } = useUrlState();
  const groups = useMemo(
    () =>
      filterCheatsheets(index.subjects, index.cheatsheetsBySubject, {
        subjectId: state.subject,
        track: state.track,
        keyword: state.q,
      }),
    [index, state.subject, state.track, state.q],
  );
  const total = groups.reduce((sum, group) => sum + group.sections.reduce((count, item) => count + item.entries.length, 0), 0);
  const targetId = hash.slice(1);

  return (
    <PageContainer wide>
      <PageHeader
        title="速查表"
        description="按使用场景整理的常用写法。每条都可以一键复制，数据库方言等平行写法放在同一组标签页里对照。"
        actions={<TrackSwitcher size="sm" />}
      />
      <HubToolbar placeholder="筛选速查条目" resultText={`${total} 条`} />

      {groups.length === 0 ? (
        <EmptyState
          title="没有符合条件的速查条目"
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
          {state.track === 'mvp' ? '最小要求路线只显示核心条目，切换到全知识路线可以看到进阶与生态库条目。' : '换一个关键词再试试。'}
        </EmptyState>
      ) : (
        <div className="space-y-16">
          {groups.map(({ subject, sections }) => (
            <section key={subject.id} aria-labelledby={`cs-subject-${subject.id}`}>
              <h2 id={`cs-subject-${subject.id}`} className="flex items-center gap-2 text-[22px] font-semibold tracking-tight text-ink">
                <SubjectIcon name={subject.icon} size={20} className="text-ink-muted" />
                {subject.name}
              </h2>
              <div className="mt-6 space-y-12">
                {sections.map(({ section, entries }) => (
                  <section key={section.id} aria-labelledby={`cs-section-${section.id}`}>
                    <h3 id={`cs-section-${section.id}`} className="text-[17px] font-semibold text-ink">
                      {section.title}
                    </h3>
                    <p className="mt-1 text-[13.5px] text-ink-muted">{section.description}</p>
                    <div className="mt-5 space-y-8">
                      {entries.map((entry) => {
                        const anchor = cheatsheetAnchorId(entry.id);
                        const related = entry.relatedLessonIds
                          .map((id) => index.lessonById.get(id))
                          .filter((lesson) => lesson !== undefined);
                        return (
                          <div
                            key={entry.id}
                            className={cn('rounded-lg', anchor === targetId && 'ring-2 ring-accent/40 ring-offset-4 ring-offset-canvas')}
                          >
                            <CodeSnippetView snippet={entry} headingLevel={4} id={anchor} />
                            <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-muted">
                              <PriorityBadge priority={entry.priority} inMvp={entry.priority === 'core'} />
                              {related.length > 0 && <span>相关知识点：</span>}
                              {related.map((lesson) => (
                                <AppLink
                                  key={lesson.id}
                                  to={lessonPath(lesson.subjectId, lesson.slug)}
                                  className="text-accent hover:underline"
                                >
                                  {lesson.title}
                                </AppLink>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </PageContainer>
  );
}

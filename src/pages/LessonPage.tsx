import { ArrowUpRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { useAdapters, useProgressSnapshot } from '@/app/adapters-context';
import { Practice } from '@/components/lesson/Practice';
import { checks } from '@content/quick-checks';
import { AnchorLink, AppLink } from '@/app/AppLink';
import { useCatalog } from '@/app/catalog-context';
import { usePublishOutline } from '@/app/outline-context';
import { useUrlState } from '@/app/url-state';
import { MarkdownArticle } from '@/components/article/MarkdownArticle';
import { CaseStudyView } from '@/components/case/CaseStudyView';
import { CodeSnippetView } from '@/components/code/CodeSnippetView';
import { LessonGuide } from '@/components/lesson/LessonGuide';
import { LessonNotes } from '@/components/progress/LessonNotes';
import {
  AiGuidanceCard,
  DebugChallengeCard,
  LessonChecklist,
  LessonHeader,
  LessonPager,
  LessonToc,
  PitfallList,
  SectionHeading,
  TrackMismatchNotice,
} from '@/components/lesson/LessonParts';
import { KnowledgeConnectionsView, LessonPrimer, StageCapstoneCard } from '@/components/lesson/Pedagogy';
import { ResourceCard } from '@/components/resource/ResourceCard';
import { EmptyState, useDocumentTitle } from '@/components/ui/Page';
import { extractHeadings } from '@/features/article/headings';
import {
  getAdjacentLessons,
  getLessonTracks,
  getStageNumber,
  isLastLessonOfModule,
  lessonSlugKey,
} from '@/features/catalog/catalog-index';
import { buildLessonOutline, hasLessonPrimer, LESSON_SECTIONS, RESERVED_SECTION_IDS } from '@/features/lesson/lesson-outline';
import { buildLessonGuide } from '@/features/nav/lesson-guide';
import { useReadingTracker } from '@/hooks/use-reading-tracker';
import { casePath, snippetAnchorId } from '@/lib/routes';
import type { ILesson, IResourceLink, IResourceRef, LanguageFilter } from '@/types';
import { NotFoundPage } from './NotFoundPage';

type ArticleState =
  | { status: 'loading' }
  | { status: 'ready'; markdown: string }
  | { status: 'planned' }
  | { status: 'error'; message: string };

function useLessonArticle(lesson: ILesson | undefined): ArticleState {
  const { content } = useAdapters();
  const [state, setState] = useState<{ lessonId: string; value: ArticleState } | null>(null);
  const lessonId = lesson?.id;

  useEffect(() => {
    if (!lessonId) return undefined;
    let cancelled = false;
    content
      .loadArticle(lessonId)
      .then((article) => {
        if (cancelled) return;
        setState({
          lessonId,
          value: article ? { status: 'ready', markdown: article.markdown } : { status: 'planned' },
        });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setState({ lessonId, value: { status: 'error', message: error instanceof Error ? error.message : String(error) } });
      });
    return () => {
      cancelled = true;
    };
  }, [content, lessonId]);

  return state && state.lessonId === lessonId ? state.value : { status: 'loading' };
}

interface IResolvedRef {
  resource: IResourceLink;
  focus: string | undefined;
}

function resolveRefs(refs: readonly IResourceRef[], byId: ReadonlyMap<string, IResourceLink>): IResolvedRef[] {
  return refs.flatMap((ref) => {
    const resource = byId.get(ref.resourceId);
    return resource ? [{ resource, focus: ref.focus }] : [];
  });
}

function matchesLanguage(resource: IResourceLink, lang: LanguageFilter): boolean {
  return lang === 'all' || resource.language === lang;
}

function ResourcesSection({ lesson }: { lesson: ILesson }) {
  const index = useCatalog();
  const { state, setUrlState } = useUrlState();
  const videos = resolveRefs(lesson.videos, index.resourceById);
  const references = resolveRefs(lesson.references, index.resourceById);
  const visibleVideos = videos.filter((item) => matchesLanguage(item.resource, state.lang));
  const direct = visibleVideos.filter(v => v.resource.status === 'verified' || v.resource.localVideoPath);
  const pending = visibleVideos.filter(v => !direct.includes(v));
  const visibleReferences = references.filter((item) => matchesLanguage(item.resource, state.lang));
  const hidden = videos.length + references.length - visibleVideos.length - visibleReferences.length;

  return (
    <>
      {hidden > 0 && (
        <p className="mb-4 text-[13px] text-ink-muted">
          已按{state.lang === 'zh' ? '中文' : '英文'}资料筛选，隐藏了 {hidden} 条。
          <button type="button" onClick={() => setUrlState({ lang: 'all' }, { replace: true })} className="ml-1 text-accent hover:underline">
            显示全部语言
          </button>
        </p>
      )}
      {direct.length > 0 && (
        <div>
          <h3 className="mb-3 text-[15px] font-semibold text-ink">视频直达</h3>
          <div className="grid gap-3">
            {direct.map(({ resource, focus }) => (
              <ResourceCard key={resource.id} resource={resource} focus={focus} />
            ))}
          </div>
        </div>
      )}
      {pending.length > 0 && (
        <details className="mt-4 text-sm text-ink-muted">
          <summary className="cursor-pointer hover:text-accent">更多视频搜索线索（{pending.length}）· 链接待核验</summary>
          <div className="mt-3 grid gap-3">
            {pending.map(({ resource, focus }) => <ResourceCard key={resource.id} resource={resource} focus={focus} />)}
          </div>
        </details>
      )}
      {visibleReferences.length > 0 && (
        <div className={visibleVideos.length > 0 ? 'mt-8' : ''}>
          <h3 className="mb-3 text-[15px] font-semibold text-ink">文档与教程</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {visibleReferences.map(({ resource, focus }) => (
              <ResourceCard key={resource.id} resource={resource} focus={focus} compact />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export function LessonPage() {
  const { subjectId = '', lessonSlug = '' } = useParams();
  const index = useCatalog();
  const { progress } = useAdapters();
  const snapshot = useProgressSnapshot();
  const { state } = useUrlState();
  const lesson = index.lessonBySlug.get(lessonSlugKey(subjectId, lessonSlug));
  const article = useLessonArticle(lesson);
  const articleRef = useRef<HTMLElement>(null);
  useDocumentTitle(lesson?.title ?? null);

  const lessonId = lesson?.id;
  useEffect(() => {
    if (lessonId) void progress.recordVisit(lessonId);
  }, [lessonId, progress]);
  // 正文载入前页面高度还不是最终高度，这时测出的阅读位置不可信
  useReadingTracker(lessonId, articleRef, article.status !== 'loading');

  const markdown = article.status === 'ready' ? article.markdown : null;
  const headings = useMemo(
    () => (markdown ? extractHeadings(markdown, { reservedIds: RESERVED_SECTION_IDS }) : []),
    [markdown],
  );
  const outline = useMemo(() => (lesson ? buildLessonOutline(lesson, headings) : []), [lesson, headings]);
  usePublishOutline(lessonId ?? '', outline);

  if (!lesson) return <NotFoundPage message={`没有找到知识点「${lessonSlug}」。`} />;

  const tracks = getLessonTracks(index, lesson.id);
  const pagerTrack = tracks.includes(state.track) ? state.track : 'full';
  const { previous, next } = getAdjacentLessons(index, lesson, pagerTrack);
  const module = index.moduleById.get(lesson.moduleId);
  const capstone =
    module?.capstoneCaseId && isLastLessonOfModule(index, lesson, pagerTrack)
      ? index.caseById.get(module.capstoneCaseId)
      : undefined;
  const cases = lesson.caseIds.map((id) => index.caseById.get(id)).filter((item) => item !== undefined);
  const hasResources = lesson.videos.length + lesson.references.length > 0;
  const guide = buildLessonGuide(index, lesson, pagerTrack, snapshot);
  const nextStage =
    guide?.next.kind === 'stage'
      ? { number: guide.next.stageNumber, title: guide.next.module.title }
      : guide?.next.kind === 'capstone' && guide.next.then
        ? { number: guide.next.then.stageNumber, title: guide.next.then.module.title }
        : null;

  return (
    <div className="mx-auto flex w-full max-w-[72rem] gap-10 px-4 pt-8 pb-24 sm:px-8 lg:pt-10">
      <article ref={articleRef} className="min-w-0 flex-1">
        <TrackMismatchNotice tracks={tracks} />
        {guide && <LessonGuide guide={guide} />}
        <LessonHeader lesson={lesson} tracks={tracks} showBreadcrumb={!guide} />

        {checks[lesson.id] && <nav className="mb-7 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-accent" aria-label="本课快捷入口">
          <AnchorLink className="hover:underline" id={LESSON_SECTIONS.explain.id}>读教材</AnchorLink>
          <AnchorLink className="hover:underline" id={LESSON_SECTIONS.code.id}>看代码</AnchorLink>
          <AnchorLink className="hover:underline" id={LESSON_SECTIONS.practice.id}>随堂练习</AnchorLink>
          {hasResources && <AnchorLink className="hover:underline" id={LESSON_SECTIONS.resources.id}>视频与资料</AnchorLink>}
        </nav>}
        {hasLessonPrimer(lesson) && (
          <section aria-labelledby={LESSON_SECTIONS.primer.id} className="mb-14">
            <SectionHeading
              id={LESSON_SECTIONS.primer.id}
              aside={<span className="text-[12.5px] text-ink-faint">先弄懂比方和生词，再读正文会轻松很多</span>}
            >
              {LESSON_SECTIONS.primer.title}
            </SectionHeading>
            <LessonPrimer lesson={lesson} />
          </section>
        )}

        <section aria-labelledby={LESSON_SECTIONS.explain.id}>
          <SectionHeading id={LESSON_SECTIONS.explain.id}>{LESSON_SECTIONS.explain.title}</SectionHeading>
          {article.status === 'loading' && (
            <div className="space-y-3" aria-busy="true" aria-label="正在载入正文">
              <div className="h-4 w-3/4 animate-pulse rounded bg-subtle" />
              <div className="h-4 w-full animate-pulse rounded bg-subtle" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-subtle" />
            </div>
          )}
          {article.status === 'ready' && (
            <MarkdownArticle markdown={article.markdown} reservedIds={RESERVED_SECTION_IDS} track={state.track} lessonId={lesson.id} />
          )}
          {article.status === 'planned' && (
            <EmptyState title="图文讲解正在撰写">
              下方的误区、代码示例、参考资料与自检清单已经可以使用；正文发布后会出现在这里。
            </EmptyState>
          )}
          {article.status === 'error' && (
            <EmptyState title="正文载入失败">
              {article.message}。刷新页面重试；如果是本地运行，确认 content 目录中的正文文件存在。
            </EmptyState>
          )}
        </section>

        <Practice key={lesson.id} lessonId={lesson.id} />
        <section aria-labelledby={LESSON_SECTIONS.pitfalls.id} className="mt-14">
          <SectionHeading id={LESSON_SECTIONS.pitfalls.id}>{LESSON_SECTIONS.pitfalls.title}</SectionHeading>
          <PitfallList pitfalls={lesson.pitfalls} />
        </section>

        {lesson.aiGuidance && (
          <section aria-labelledby={LESSON_SECTIONS.aiGuidance.id} className="mt-14">
            <SectionHeading
              id={LESSON_SECTIONS.aiGuidance.id}
              aside={<span className="text-[12.5px] text-ink-faint">把约束写进提示词，用验收口诀守住最后一道关</span>}
            >
              {LESSON_SECTIONS.aiGuidance.title}
            </SectionHeading>
            <AiGuidanceCard guidance={lesson.aiGuidance} />
          </section>
        )}

        <section aria-labelledby={LESSON_SECTIONS.code.id} className="mt-14">
          <SectionHeading
            id={LESSON_SECTIONS.code.id}
            aside={<span className="text-[12.5px] text-ink-faint">Python 基础示例与 SQLite 可编辑运行。Python 首次使用需联网加载解释器。</span>}
          >
            {LESSON_SECTIONS.code.title}
          </SectionHeading>
          <div className="space-y-10">
            {lesson.codeSnippets.map((snippet) => (
              <CodeSnippetView key={snippet.id} snippet={snippet} id={snippetAnchorId(snippet.id)} />
            ))}
          </div>
        </section>

        {lesson.debugChallenge && (
          <section aria-labelledby={LESSON_SECTIONS.debugChallenge.id} className="mt-14">
            <SectionHeading id={LESSON_SECTIONS.debugChallenge.id}>
              {LESSON_SECTIONS.debugChallenge.title}
            </SectionHeading>
            <DebugChallengeCard challenge={lesson.debugChallenge} />
          </section>
        )}

        {hasResources && (
          <section aria-labelledby={LESSON_SECTIONS.resources.id} className="mt-14">
            <SectionHeading id={LESSON_SECTIONS.resources.id}>{LESSON_SECTIONS.resources.title}</SectionHeading>
            <ResourcesSection lesson={lesson} />
          </section>
        )}

        {cases.length > 0 && (
          <section aria-labelledby={LESSON_SECTIONS.cases.id} className="mt-14">
            <SectionHeading id={LESSON_SECTIONS.cases.id}>{LESSON_SECTIONS.cases.title}</SectionHeading>
            <div className="space-y-10">
              {cases.map((caseStudy) => (
                <div key={caseStudy.id}>
                  <CaseStudyView caseStudy={caseStudy} />
                  <AppLink
                    to={casePath(caseStudy.id)}
                    className="mt-4 inline-flex items-center gap-1 text-[13px] text-accent hover:underline"
                  >
                    在实战项目页单独打开
                    <ArrowUpRight size={13} aria-hidden />
                  </AppLink>
                </div>
              ))}
            </div>
          </section>
        )}

        {lesson.connections && (
          <section aria-labelledby={LESSON_SECTIONS.connections.id} className="mt-14">
            <SectionHeading id={LESSON_SECTIONS.connections.id}>{LESSON_SECTIONS.connections.title}</SectionHeading>
            <KnowledgeConnectionsView connections={lesson.connections} />
          </section>
        )}

        <section aria-labelledby={LESSON_SECTIONS.checklist.id} className="mt-14">
          <SectionHeading id={LESSON_SECTIONS.checklist.id}>{LESSON_SECTIONS.checklist.title}</SectionHeading>
          <LessonChecklist lesson={lesson} />
        </section>

        <section aria-labelledby={LESSON_SECTIONS.notes.id} className="mt-14">
          <SectionHeading id={LESSON_SECTIONS.notes.id}>{LESSON_SECTIONS.notes.title}</SectionHeading>
          <LessonNotes key={lesson.id} lessonId={lesson.id} />
        </section>

        {module && capstone && (
          <StageCapstoneCard module={module} caseStudy={capstone} stageNumber={getStageNumber(index, module)} />
        )}

        <LessonPager previous={previous} next={next} nextStage={nextStage} />
      </article>

      <aside className="lesson-outline scrollbar-thin sticky top-[calc(var(--header-height)+2.5rem)] hidden max-h-[calc(100dvh-var(--header-height)-4rem)] w-52 shrink-0 self-start overflow-y-auto xl:block">
        <LessonToc items={outline} />
      </aside>
    </div>
  );
}

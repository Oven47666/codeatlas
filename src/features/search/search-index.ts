import { resolveCaseTracks, resolvePriorityTracks } from '@/core/tracks';
import { STABILITY_LABELS } from '@/lib/labels';
import { snippetAnchorId } from '@/lib/routes';
import type { ILessonArticle, ISearchDocument, TrackId } from '@/types';
import { TRACK_IDS } from '@/types';
import { extractHeadings } from '../article/headings';
import { getLessonTracks, type ICatalogIndex } from '../catalog/catalog-index';
import { LESSON_SECTIONS, RESERVED_SECTION_IDS } from '../lesson/lesson-outline';

/**
 * 由内容目录构建 Fuse.js 检索文档。
 * 一个实体一条文档；代码片段、速查条目、案例与资料各自成为独立结果，便于按内容类型筛选。
 */

const EXCERPT_LENGTH = 120;

function excerpt(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > EXCERPT_LENGTH ? `${flat.slice(0, EXCERPT_LENGTH)}…` : flat;
}

function sortTracks(tracks: Iterable<TrackId>): TrackId[] {
  const set = new Set(tracks);
  return TRACK_IDS.filter((track) => set.has(track));
}

export function buildSearchDocuments(index: ICatalogIndex): ISearchDocument[] {
  const docs: ISearchDocument[] = [];
  const { catalog } = index;

  for (const lesson of catalog.lessons) {
    const tracks = [...getLessonTracks(index, lesson.id)];
    const module = index.moduleById.get(lesson.moduleId);
    docs.push({
      id: `lesson:${lesson.id}`,
      contentType: lesson.priority === 'ecosystem' ? 'library' : 'article',
      subjectIds: [lesson.subjectId],
      title: lesson.title,
      excerpt: excerpt(lesson.summary),
      keywords: [
        ...lesson.tags,
        lesson.keyTakeaway,
        STABILITY_LABELS[lesson.stability ?? 'evergreen'],
        module?.title ?? '',
        module?.summary ?? '',
        ...(module?.outcomes ?? []),
        ...lesson.pitfalls.map((pitfall) => pitfall.title),
        lesson.aiGuidance?.specPrompt ?? '',
        ...(lesson.aiGuidance?.commonAiTraps ?? []),
        ...(lesson.aiGuidance?.reviewChecklist ?? []),
        lesson.plainIntro?.analogy ?? '',
        ...(lesson.depthGuide?.map((item) => item.topic) ?? []),
      ].filter((keyword) => keyword.length > 0),
      tracks,
      difficulty: lesson.difficulty,
      target: { kind: 'lesson', subjectId: lesson.subjectId, lessonSlug: lesson.slug },
    });

    if (lesson.debugChallenge) {
      docs.push({
        id: `debug:${lesson.id}`,
        contentType: 'code',
        subjectIds: [lesson.subjectId],
        title: lesson.debugChallenge.title,
        excerpt: excerpt(`代码找茬（出自「${lesson.title}」）：${lesson.debugChallenge.hint}`),
        keywords: [lesson.title, '代码找茬', 'AI 排雷', lesson.debugChallenge.explanation],
        tracks,
        difficulty: lesson.difficulty,
        target: {
          kind: 'lesson',
          subjectId: lesson.subjectId,
          lessonSlug: lesson.slug,
          anchor: LESSON_SECTIONS.debugChallenge.id,
        },
      });
    }

    for (const snippet of lesson.codeSnippets) {
      docs.push({
        id: `code:${snippet.id}`,
        contentType: 'code',
        subjectIds: [lesson.subjectId],
        title: snippet.title,
        excerpt: excerpt(snippet.description ?? `出自「${lesson.title}」`),
        keywords: [
          ...snippet.tags,
          ...snippet.variants.map((variant) => variant.label),
          ...snippet.variants.flatMap((variant) => (variant.filename ? [variant.filename] : [])),
          lesson.title,
        ],
        tracks,
        difficulty: lesson.difficulty,
        target: { kind: 'lesson', subjectId: lesson.subjectId, lessonSlug: lesson.slug, anchor: snippetAnchorId(snippet.id) },
      });
    }
  }

  // 术语表：搜“变量”“主键”这类生词时，直接跳到讲解它的知识页“学前导读”。
  const lessonsByTerm = new Map<string, string>();
  for (const lesson of catalog.lessons) {
    for (const termId of lesson.keyTerms ?? []) if (!lessonsByTerm.has(termId)) lessonsByTerm.set(termId, lesson.id);
  }
  for (const term of catalog.glossary) {
    const targetLesson = index.lessonById.get(term.lessonId ?? lessonsByTerm.get(term.id) ?? '');
    if (!targetLesson) continue;
    const anchor = targetLesson.keyTerms?.includes(term.id) ? LESSON_SECTIONS.primer.id : undefined;
    docs.push({
      id: `term:${term.id}`,
      contentType: 'article',
      subjectIds: [term.subjectId],
      title: `${term.term}（名词解释）`,
      excerpt: excerpt(term.analogy),
      keywords: [term.term, ...(term.aliases ?? []), term.definition, targetLesson.title],
      tracks: [...getLessonTracks(index, targetLesson.id)],
      difficulty: targetLesson.difficulty,
      target: {
        kind: 'lesson',
        subjectId: targetLesson.subjectId,
        lessonSlug: targetLesson.slug,
        ...(anchor ? { anchor } : {}),
      },
    });
  }

  for (const section of catalog.cheatsheets) {
    const subject = index.subjectById.get(section.subjectId);
    for (const entry of section.entries) {
      docs.push({
        id: `cheatsheet:${entry.id}`,
        contentType: 'code',
        subjectIds: [section.subjectId],
        title: entry.title,
        excerpt: excerpt(`速查表「${section.title}」：${entry.description ?? section.description}`),
        keywords: [
          ...entry.tags,
          ...entry.variants.map((variant) => variant.label),
          ...entry.variants.flatMap((variant) => (variant.explanation ? [variant.explanation] : [])),
          section.title,
          section.description,
        ],
        tracks: resolvePriorityTracks(entry.priority, subject?.supportedTracks ?? TRACK_IDS),
        target: { kind: 'cheatsheet', subjectId: section.subjectId, sectionId: section.id, entryId: entry.id },
      });
    }
  }

  for (const caseStudy of catalog.cases) {
    const subject = index.subjectById.get(caseStudy.subjectId);
    docs.push({
      id: `case:${caseStudy.id}`,
      contentType: 'case',
      subjectIds: [caseStudy.subjectId],
      title: caseStudy.title,
      excerpt: excerpt(caseStudy.businessContext),
      keywords: [
        ...caseStudy.tags,
        ...caseStudy.techStack,
        ...caseStudy.requirements,
        ...(caseStudy.dirtyDataScenarios?.flatMap((scenario) => [scenario.name, scenario.description]) ?? []),
        ...(caseStudy.evaluationMetrics?.map((item) => item.metric) ?? []),
      ],
      tracks: resolveCaseTracks(caseStudy, subject?.supportedTracks ?? TRACK_IDS),
      difficulty: caseStudy.difficulty,
      target: { kind: 'case', subjectId: caseStudy.subjectId, caseId: caseStudy.id },
    });
  }

  for (const resource of catalog.resources) {
    const referencing = index.lessonsByResource.get(resource.id) ?? [];
    const tracks =
      referencing.length > 0
        ? sortTracks(referencing.flatMap((lessonId) => getLessonTracks(index, lessonId)))
        : sortTracks(resource.subjectIds.flatMap((subjectId) => index.subjectById.get(subjectId)?.supportedTracks ?? []));
    docs.push({
      id: `resource:${resource.id}`,
      contentType: resource.type === 'video' ? 'video' : 'doc',
      subjectIds: [...resource.subjectIds],
      title: resource.title,
      excerpt: excerpt(resource.reason),
      keywords: [
        ...resource.tags,
        resource.author,
        resource.searchQuery ?? '',
        resource.stability ? STABILITY_LABELS[resource.stability] : '',
      ].filter((keyword) => keyword.length > 0),
      tracks,
      language: resource.language,
      author: resource.author,
      target: { kind: 'resource', resourceId: resource.id },
    });
  }

  return docs;
}

/** 已发布正文的 H2 / H3 标题：搜索面板首次打开时懒加载补充，可以直接跳到文章中的某一节。 */
export function buildArticleHeadingDocuments(index: ICatalogIndex, articles: readonly ILessonArticle[]): ISearchDocument[] {
  const docs: ISearchDocument[] = [];
  for (const article of articles) {
    const lesson = index.lessonById.get(article.lessonId);
    if (!lesson) continue;
    const tracks = [...getLessonTracks(index, lesson.id)];
    for (const heading of extractHeadings(article.markdown, { reservedIds: RESERVED_SECTION_IDS })) {
      docs.push({
        id: `heading:${lesson.id}#${heading.id}`,
        contentType: lesson.priority === 'ecosystem' ? 'library' : 'article',
        subjectIds: [lesson.subjectId],
        title: heading.text,
        excerpt: `「${lesson.title}」中的小节`,
        keywords: [lesson.title],
        tracks,
        difficulty: lesson.difficulty,
        target: { kind: 'lesson', subjectId: lesson.subjectId, lessonSlug: lesson.slug, anchor: heading.id },
      });
    }
  }
  return docs;
}

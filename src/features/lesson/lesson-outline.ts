import type { ILesson } from '@/types';
import type { IArticleHeading } from '../article/headings';

/**
 * 知识页固定区块（页面骨架由结构化数据驱动），与正文 H2/H3 一起组成页内目录与目录树的锚点层级。
 * id 带 `lesson-` 前缀；正文标题与之重名时由 slug 规则自动追加后缀。
 */
export const LESSON_SECTIONS = {
  explain: { id: 'lesson-explain', title: '图文讲解' },
  pitfalls: { id: 'lesson-pitfalls', title: '常见误区' },
  code: { id: 'lesson-code', title: '代码示例' },
  resources: { id: 'lesson-resources', title: '视频与参考资料' },
  cases: { id: 'lesson-cases', title: '实战案例' },
  checklist: { id: 'lesson-checklist', title: '掌握度自检' },
  notes: { id: 'lesson-notes', title: '我的笔记' },
} as const;

export const RESERVED_SECTION_IDS: readonly string[] = Object.values(LESSON_SECTIONS).map((section) => section.id);

/** 1 = 页面固定区块；2 = 正文 H2；3 = 正文 H3。 */
export type OutlineLevel = 1 | 2 | 3;

export interface IOutlineItem {
  id: string;
  text: string;
  level: OutlineLevel;
}

/** 页内大纲：正文 H2 / H3 嵌套在“图文讲解”之下，其余固定区块按页面顺序排列。 */
export function buildLessonOutline(lesson: ILesson, articleHeadings: readonly IArticleHeading[]): IOutlineItem[] {
  const items: IOutlineItem[] = [{ id: LESSON_SECTIONS.explain.id, text: LESSON_SECTIONS.explain.title, level: 1 }];
  for (const heading of articleHeadings) {
    items.push({ id: heading.id, text: heading.text, level: heading.depth });
  }
  items.push({ id: LESSON_SECTIONS.pitfalls.id, text: LESSON_SECTIONS.pitfalls.title, level: 1 });
  items.push({ id: LESSON_SECTIONS.code.id, text: LESSON_SECTIONS.code.title, level: 1 });
  if (lesson.videos.length + lesson.references.length > 0) {
    items.push({ id: LESSON_SECTIONS.resources.id, text: LESSON_SECTIONS.resources.title, level: 1 });
  }
  if (lesson.caseIds.length > 0) {
    items.push({ id: LESSON_SECTIONS.cases.id, text: LESSON_SECTIONS.cases.title, level: 1 });
  }
  items.push({ id: LESSON_SECTIONS.checklist.id, text: LESSON_SECTIONS.checklist.title, level: 1 });
  items.push({ id: LESSON_SECTIONS.notes.id, text: LESSON_SECTIONS.notes.title, level: 1 });
  return items;
}

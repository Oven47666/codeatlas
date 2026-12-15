import type { ICaseStudy } from './case-study';
import type { ICheatsheetSection } from './cheatsheet';
import type { LessonId } from './common';
import type { ILesson } from './lesson';
import type { IModule } from './module';
import type { IResourceLink } from './resource';
import type { ISubject } from './subject';

/** 内容目录契约版本。RemoteApiProvider 拒绝加载不兼容版本。 */
export const CATALOG_SCHEMA_VERSION = 1;

/**
 * 学科内容包：`content/<subjectId>/index.ts` 的默认导出。
 * 引擎通过目录扫描自动注册，包内所有实体的 subjectId 必须与 `subject.id` 一致。
 */
export interface ISubjectPackage {
  subject: ISubject;
  modules: IModule[];
  lessons: ILesson[];
  cases: ICaseStudy[];
  cheatsheets: ICheatsheetSection[];
  resources: IResourceLink[];
}

/** 全站内容目录：导航、搜索与聚合页的单一数据源（索引数据，不含正文）。 */
export interface IContentCatalog {
  schemaVersion: typeof CATALOG_SCHEMA_VERSION;
  subjects: ISubject[];
  modules: IModule[];
  lessons: ILesson[];
  cases: ICaseStudy[];
  cheatsheets: ICheatsheetSection[];
  resources: IResourceLink[];
}

/** 按需加载的知识点正文（Markdown + 指令语法，如 `:::deep-dive`）。 */
export interface ILessonArticle {
  lessonId: LessonId;
  contentPath: string;
  markdown: string;
}

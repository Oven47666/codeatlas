import type { ICodeSnippet } from './code';
import type { CheatsheetSectionId, LessonId, Priority, SubjectId } from './common';

/** 速查表条目：在代码片段基础上增加级别与关联知识点，支持多方言标签页（如 MySQL / PostgreSQL / SQLite）。 */
export interface ICheatsheetEntry extends ICodeSnippet {
  /** core 条目出现在两条轨道，advanced / ecosystem 条目只出现在全知识轨道。 */
  priority: Priority;
  relatedLessonIds: LessonId[];
}

/** 速查表场景分组（Cheatsheet Hub 的一级分类），例如“文件与路径”“窗口函数”。 */
export interface ICheatsheetSection {
  /** 全站唯一。 */
  id: CheatsheetSectionId;
  subjectId: SubjectId;
  /** 学科内排序（升序，学科内唯一）。 */
  order: number;
  title: string;
  description: string;
  entries: ICheatsheetEntry[];
}

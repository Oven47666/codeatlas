import type { CaseId, LessonId, SubjectId, TermId } from './common';

/**
 * 教学设计字段：面向零基础学习者的六项支架。
 *
 * - 前置知识补充：术语表 `IGlossaryTerm` + 知识点 `keyTerms` + 正文行内 `:term[词]{id=…}`，遇到生词可就地展开；
 * - 学习深度标记：知识点 `depthGuide`，把本课内容分成必须掌握 / 理解即可 / 用时查询 / 交给 AI 四档；
 * - 通俗语言解释：术语与知识点都“先打比方、再给定义”（`analogy` 在前，`definition` 在后，两者都必填）；
 * - 代码逐行解析：代码变体 `lineNotes`，说明每行为什么存在、删掉会怎样；
 * - 阶段综合实战：模块 `capstoneCaseId`，每学完一个阶段做一个有实际用途的小项目；
 * - 知识关联：知识点 `connections`，说明它建立在哪些旧知识上、以后会用在哪里。
 */

/** 学习深度：master = 必须掌握；understand = 理解即可；lookup = 用时查询；delegate = 可以交给 AI。 */
export const LEARNING_DEPTHS = ['master', 'understand', 'lookup', 'delegate'] as const;
export type LearningDepth = (typeof LEARNING_DEPTHS)[number];

/** 术语表条目：一个专业概念的通俗解释与专业定义，全站可被知识点与正文引用。 */
export interface IGlossaryTerm {
  /** 全站唯一，例如 `py-term-variable`。 */
  id: TermId;
  subjectId: SubjectId;
  /** 术语显示名，例如“变量”。 */
  term: string;
  /** 其他叫法或英文名，用于搜索，例如 `['variable']`。 */
  aliases?: string[];
  /** 生活中的类比（先讲）：不出现新的专业词。 */
  analogy: string;
  /** 专业定义（后讲）。 */
  definition: string;
  /** 一行最小示例代码（可选）。 */
  example?: string;
  /** 完整讲解所在的知识点（可选）。 */
  lessonId?: LessonId;
}

/** 知识点开头的“先打个比方”：先用生活例子讲明白，再给专业说法。 */
export interface IPlainIntro {
  analogy: string;
  definition: string;
}

/** 学习深度清单中的一项。 */
export interface IDepthItem {
  /** 本课中的一个具体内容，例如“f-string 格式化”。 */
  topic: string;
  depth: LearningDepth;
  /** 为什么放在这一档、学到什么程度（可选）。 */
  note?: string;
}

/** 与旧知识的关系：当前知识建立在哪个知识点之上、两者是什么关系。 */
export interface IKnowledgeLink {
  lessonId: LessonId;
  relation: string;
}

/** 将来的用处：一个真实场景，可选地指向之后会用到它的知识点或案例。 */
export interface IApplicationLink {
  scenario: string;
  lessonId?: LessonId;
  caseId?: CaseId;
}

/** 知识关联：向后看（建立在什么之上）与向前看（以后用在哪里）。 */
export interface IKnowledgeConnections {
  buildsOn: IKnowledgeLink[];
  usedIn: IApplicationLink[];
}

/** 代码逐行解析中的一条：一行或连续几行代码的作用，以及删掉后会发生什么。 */
export interface ILineNote {
  /** 起始行号（从 1 开始）。 */
  line: number;
  /** 结束行号（含）；省略表示只解析一行。 */
  endLine?: number;
  /** 这一行为什么存在。 */
  why: string;
  /** 删掉这一行会发生什么。 */
  ifRemoved: string;
}

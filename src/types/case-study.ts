import type { ICodeFile, IPresetOutput } from './code';
import type { CaseId, Difficulty, LessonId, SubjectId, TrackId } from './common';

/** 脏数据与边界场景验收项。 */
export interface IDirtyDataScenario {
  name: string;
  description: string;
  expectedBehavior: string;
}

/** 量化复盘对比指标。 */
export interface IEvaluationMetric {
  metric: string;
  baseline?: string;
  target: string;
}

/** 实战案例：知识页底部的小案例与 Project Hub 的综合项目共用此结构。 */
export interface ICaseStudy {
  /** 全站唯一，例如 `py-case-multi-sheet-cleaning`。 */
  id: CaseId;
  subjectId: SubjectId;
  title: string;
  difficulty: Difficulty;
  /** `mvp` 案例出现在两条轨道，其关联知识点必须全部属于 MVP 轨道；`full` 案例只出现在全知识轨道。 */
  track: TrackId;
  estimatedMinutes: number;
  /** 真实业务背景。 */
  businessContext: string;
  /** 需求清单。 */
  requirements: string[];
  /** 思考提示（默认折叠）。 */
  hints: string[];
  /** 关联知识点；知识点在 caseIds 中引用本案例时，此处必须反向包含该知识点。 */
  relatedLessonIds: LessonId[];
  techStack: string[];
  /** 环境准备代码，例如 SQL 建表与种子数据。 */
  setupCode?: ICodeFile;
  starterCode: ICodeFile;
  /** 完整参考代码（默认折叠），必须与 starterCode 不同。 */
  solutionCode: ICodeFile;
  /** 参考答案的预期输出（模拟运行展示）。 */
  expectedOutput?: IPresetOutput;
  /** 脏数据与边界验收清单（可选）。 */
  dirtyDataScenarios?: IDirtyDataScenario[];
  /** 量化对比与复盘指标（可选）。 */
  evaluationMetrics?: IEvaluationMetric[];
  /** 解析与复盘要点（默认折叠）。 */
  reviewNotes: string[];
  tags: string[];
}

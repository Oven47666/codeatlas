/**
 * 学科体量底线：`npm run validate` 会检查已登记学科的模块数与知识点数，低于底线即视为校验失败。
 *
 * 这里只是校验工具的配置，引擎与页面组件不读取它。新增学科可以不登记，此时只要求至少
 * 有一个模块和一个知识点（这条规则由完整性检查负责）；登记后就能防止内容在后续修改中被意外删减。
 */
export interface ISubjectBaseline {
  /** 至少需要的阶段模块数。 */
  minModules: number;
  /** 至少需要的知识点数（两条轨道合计，即全知识轨道的知识点数）。 */
  minLessons: number;
  /** 至少需要的最小要求（MVP）轨道知识点数。 */
  minMvpLessons: number;
}

export const SUBJECT_BASELINES: Readonly<Record<string, ISubjectBaseline>> = {
  python: { minModules: 8, minLessons: 40, minMvpLessons: 10 },
  sql: { minModules: 7, minLessons: 35, minMvpLessons: 7 },
};

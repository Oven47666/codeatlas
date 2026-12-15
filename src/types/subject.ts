import type { CodeLanguage, SubjectId, TrackId } from './common';

/** 各轨道的学习目标说明；键必须属于 `supportedTracks`，且每个支持的轨道都要有说明。 */
export type TrackGoals = Partial<Record<TrackId, string>>;

/** 学科元信息。新增学科 = 新增 content/<id>/ 目录，引擎自动注册，无需改动页面组件。 */
export interface ISubject {
  /** 全站唯一，同时作为路由片段与内容目录名，例如 `python`。 */
  id: SubjectId;
  name: string;
  /** lucide-react 图标名（PascalCase）；UI 通过图标注册表解析，未注册时回退为默认图标。 */
  icon: string;
  description: string;
  supportedTracks: TrackId[];
  /** 内容版本（semver），用于缓存失效与远程内容兼容判断。 */
  version: string;
  /** 推荐先修学科 ID，必须指向已注册学科。 */
  recommendedPrereqSubjects: SubjectId[];
  /** 导航排序（升序）。 */
  order: number;
  /** 学科默认代码语言：代码块默认语言、搜索结果徽标与运行器路由。 */
  primaryLanguage: CodeLanguage;
  trackGoals: TrackGoals;
}

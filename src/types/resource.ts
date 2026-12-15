import type {
  IsoDate,
  IsoYearMonth,
  KnowledgeStability,
  ResourceId,
  ResourceLanguage,
  ResourcePlatform,
  ResourceStatus,
  ResourceType,
  SubjectId,
  VerificationMethod,
} from './common';

/** 链接核验记录。指向具体视频/频道/播放列表的 verified 链接必须带 `manual_review` 记录。 */
export interface IResourceVerification {
  method: VerificationMethod;
  checkedAt: IsoDate;
  note?: string;
}

/**
 * 外部资料实体（视频、图文、文档、交互式教程）。
 *
 * 防幻觉规则（由 Zod Schema 强制执行）：
 * 1. `verified` 必须有合法 https `url`，且不能是搜索页；
 * 2. 指向具体视频、频道或播放列表的 `verified` 链接必须有 `verification.method = 'manual_review'`；
 * 3. `needs_link` 必须有非空 `searchQuery`，`url` 只能留空或指向平台标准搜索页；
 * 4. `url` 所属平台必须与 `platform` 一致。
 */
export interface IResourceLink {
  /** 全站唯一，例如 `res-py-docs-official`。 */
  id: ResourceId;
  title: string;
  /** 创作者或机构，例如“Corey Schafer”“黑马程序员”。 */
  author: string;
  language: ResourceLanguage;
  type: ResourceType;
  platform: ResourcePlatform;
  /** 适用学科（资源中心按学科筛选）。 */
  subjectIds: SubjectId[];
  url?: string;
  /** 本地离线视频（相对 public/），例如 `videos/python/decorators.mp4`。仅 type 为 video 时允许。 */
  localVideoPath?: string;
  /** 供批量校验回填的精准搜索词，例如 `Corey Schafer Python Decorators`。 */
  searchQuery?: string;
  /** 推荐理由。 */
  reason: string;
  status: ResourceStatus;
  /** 资料内容保鲜度（默认视为 `evergreen`）。 */
  stability?: KnowledgeStability;
  /** 最近复核月份（`YYYY-MM`，例如 `'2026-12'`）。 */
  lastVerifiedAt?: IsoYearMonth;
  tags: string[];
  verification?: IResourceVerification;
}

/**
 * 基础枚举与原子类型。
 *
 * 约定：所有枚举都以 `as const` 数组作为唯一事实来源，TypeScript 联合类型与 Zod `z.enum()`
 * 同时从这里派生，新增枚举值只需改一处，不会出现类型与校验规则漂移。
 */

/** 内容实体 ID：全站唯一、kebab-case，例如 `py-list-basics`。 */
export type EntityId = string;
export type SubjectId = EntityId;
export type ModuleId = EntityId;
export type LessonId = EntityId;
export type CaseId = EntityId;
export type ResourceId = EntityId;
export type SnippetId = EntityId;
export type CheatsheetSectionId = EntityId;
export type TermId = EntityId;

/** ISO 8601 日期时间（UTC），例如 `2026-12-14T08:00:00.000Z`。 */
export type IsoDateTime = string;
/** 日历日期，格式 `YYYY-MM-DD`。 */
export type IsoDate = string;
/** 年月标识，格式 `YYYY-MM`，例如 `2026-12`。 */
export type IsoYearMonth = string;

/** 知识保鲜度：evergreen = 常青底层（默认）；evolving = 演进生态；volatile = 高频变动。 */
export const KNOWLEDGE_STABILITIES = ['evergreen', 'evolving', 'volatile'] as const;
export type KnowledgeStability = (typeof KNOWLEDGE_STABILITIES)[number];

/** 学习轨道：mvp = 最小要求路线；full = 全知识体系 + 第三方库生态。 */
export const TRACK_IDS = ['mvp', 'full'] as const;
export type TrackId = (typeof TRACK_IDS)[number];

export const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

/** 知识点级别：core = 最小必学；advanced = 进阶原理；ecosystem = 第三方库与工具链。 */
export const PRIORITIES = ['core', 'advanced', 'ecosystem'] as const;
export type Priority = (typeof PRIORITIES)[number];

/** 外部资料语言。 */
export const RESOURCE_LANGUAGES = ['zh', 'en'] as const;
export type ResourceLanguage = (typeof RESOURCE_LANGUAGES)[number];

/** 资料语言筛选（URL `lang` 参数）。 */
export const LANGUAGE_FILTERS = ['all', 'zh', 'en'] as const;
export type LanguageFilter = (typeof LANGUAGE_FILTERS)[number];

export const RESOURCE_TYPES = ['video', 'article', 'docs', 'interactive'] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];

/** verified = 已确认真实存在的链接；needs_link = 待回填，只提供精准搜索词。 */
export const RESOURCE_STATUSES = ['verified', 'needs_link'] as const;
export type ResourceStatus = (typeof RESOURCE_STATUSES)[number];

/** 资料承载平台：决定卡片样式、搜索页生成方式与可否内嵌播放。 */
export const RESOURCE_PLATFORMS = ['bilibili', 'youtube', 'website'] as const;
export type ResourcePlatform = (typeof RESOURCE_PLATFORMS)[number];

/** verified 链接的核验方式：official_site = 官方主页/官方文档；manual_review = 人工逐条打开核对。 */
export const VERIFICATION_METHODS = ['official_site', 'manual_review'] as const;
export type VerificationMethod = (typeof VERIFICATION_METHODS)[number];

/** 正文状态：published = 已有 Markdown 正文；planned = 仅有结构化索引数据，正文待撰写。 */
export const CONTENT_STATUSES = ['published', 'planned'] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

/**
 * 代码块语言（与 Shiki 语言 ID 对齐）。
 * 这是引擎级白名单而非学科白名单：已预置 Java / Go / Shell 等，后续新增学科通常无需改动。
 */
export const CODE_LANGUAGES = [
  'python',
  'sql',
  'bash',
  'shellsession',
  'powershell',
  'javascript',
  'typescript',
  'jsx',
  'tsx',
  'json',
  'yaml',
  'toml',
  'ini',
  'dotenv',
  'html',
  'css',
  'markdown',
  'java',
  'go',
  'rust',
  'c',
  'cpp',
  'csharp',
  'dockerfile',
  'diff',
  'text',
] as const;
export type CodeLanguage = (typeof CODE_LANGUAGES)[number];

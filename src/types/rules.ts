/**
 * 内容契约规则常量：Zod Schema、`npm run validate` 与学科脚手架共用同一份规则。
 */

/** 实体 ID 与 slug：小写字母/数字，以单个连字符分隔。 */
export const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** lucide-react 图标名（PascalCase），例如 `FileCode2`。 */
export const ICON_NAME_PATTERN = /^[A-Z][A-Za-z0-9]*$/;

/** 语义化版本号，例如 `1.0.0`、`1.2.0-beta.1`。 */
export const SEMVER_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/** 复核年月格式：`YYYY-MM`（月份 01-12），例如 `2026-12`。 */
export const YEAR_MONTH_PATTERN = /^\d{4}-(?:0[1-9]|1[0-2])$/;

/**
 * 正文路径（相对 content/ 目录）：`<subjectId>/articles/<文件名>.md`。
 * 只允许 kebab-case 片段，天然杜绝 `..` 目录穿越。
 */
export const CONTENT_PATH_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*\/articles\/[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;

/** 本地离线视频路径（相对 public/ 目录）：`videos/<子目录...>/<文件名>.(mp4|webm|ogg|m4v)`。 */
export const LOCAL_VIDEO_PATH_PATTERN = /^videos\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*\.(?:mp4|webm|ogg|m4v)$/;

/** 单篇知识点与案例的数量约束。 */
export const CONTENT_LIMITS = {
  /** 掌握度自检清单：每篇 2-3 条。 */
  checklist: { min: 2, max: 3 },
  pitfalls: { min: 1, max: 10 },
  codeSnippets: { min: 1, max: 16 },
  estimatedMinutes: { min: 1, max: 600 },
  caseRequirements: { min: 1, max: 12 },
  caseHints: { min: 1, max: 8 },
  searchQueryMaxLength: 120,
  urlQueryMaxLength: 200,
} as const;

/**
 * 学科模板（content/_template-subject/）的示例文本标记。
 * `npm run new:subject` 生成的学科在替换掉全部带此标记的文本之前，`npm run validate` 会给出警告，
 * `npm run validate -- --strict`（CI）会直接失败，防止把模板示例发布到网站上。
 */
export const TEMPLATE_MARKER = '【模板】';

/**
 * 反偷懒占位符检测：内容与代码中出现以下写法即判定为未完成。
 * 注意：故意不拦截 `TODO`，因为案例 starterCode 里的 `# TODO: 在此实现` 是给学习者的练习指引。
 */
export const PLACEHOLDER_PATTERNS: readonly RegExp[] = [
  /lorem\s+ipsum/i,
  /(?:其余|其他|剩余|后续|以下)(?:部分|代码|内容|字段|步骤)?(?:略|省略|同上)/,
  /此处(?:省略|略)/,
  /待补充|补充更多|待完善|占位内容/,
  /\.\.\.\s*(?:rest|remaining)\s+(?:of\s+)?(?:the\s+)?(?:code|content|implementation)/i,
  /\b(?:code|content|implementation)\s+omitted\b/i,
];

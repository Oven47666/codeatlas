import type {
  BookmarkKind,
  CodeLanguage,
  Difficulty,
  ImportMode,
  LessonStatus,
  Priority,
  ResourceLanguage,
  ResourcePlatform,
  ResourceType,
  SearchContentType,
  TrackId,
} from '@/types';

/** 界面文案：枚举值 → 中文标签。所有组件只从这里取，避免同一概念出现多种叫法。 */

export const TRACK_LABELS: Record<TrackId, string> = {
  mvp: '最小要求',
  full: '全知识',
};

export const TRACK_SHORT_LABELS: Record<TrackId, string> = {
  mvp: 'MVP',
  full: '全知识',
};

export const TRACK_DESCRIPTIONS: Record<TrackId, string> = {
  mvp: '只看最小必学的核心知识点，最快上手做事',
  full: '完整知识体系，含进阶原理与第三方库生态',
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  core: '核心',
  advanced: '进阶',
  ecosystem: '生态库',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  beginner: '入门',
  intermediate: '中级',
  advanced: '高级',
};

export const LESSON_STATUS_LABELS: Record<LessonStatus, string> = {
  not_started: '未开始',
  in_progress: '学习中',
  completed: '已完成',
};

export const BOOKMARK_KIND_LABELS: Record<BookmarkKind, string> = {
  lesson: '知识点',
  case: '实战案例',
  resource: '资料',
  snippet: '代码示例',
  cheatsheet: '速查条目',
};

export const IMPORT_MODE_LABELS: Record<ImportMode, string> = {
  merge: '合并',
  replace: '覆盖',
};

export const RESOURCE_LANGUAGE_LABELS: Record<ResourceLanguage, string> = {
  zh: '中',
  en: '英',
};

export const RESOURCE_LANGUAGE_NAMES: Record<ResourceLanguage, string> = {
  zh: '中文',
  en: '英文',
};

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  video: '视频',
  article: '图文',
  docs: '文档',
  interactive: '交互练习',
};

export const PLATFORM_LABELS: Record<ResourcePlatform, string> = {
  bilibili: 'B 站',
  youtube: 'YouTube',
  website: '网站',
};

export const SEARCH_TYPE_LABELS: Record<SearchContentType, string> = {
  article: '知识点',
  library: '生态库',
  code: '代码',
  video: '视频',
  doc: '文档资料',
  case: '实战案例',
};

const CODE_LANGUAGE_NAMES: Partial<Record<CodeLanguage, string>> = {
  python: 'Python',
  sql: 'SQL',
  bash: 'Bash',
  shellsession: 'Shell',
  powershell: 'PowerShell',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  jsx: 'JSX',
  tsx: 'TSX',
  json: 'JSON',
  yaml: 'YAML',
  toml: 'TOML',
  ini: 'INI',
  dotenv: '.env',
  html: 'HTML',
  css: 'CSS',
  markdown: 'Markdown',
  csharp: 'C#',
  cpp: 'C++',
  dockerfile: 'Dockerfile',
  text: '纯文本',
};

export function codeLanguageName(language: CodeLanguage): string {
  return CODE_LANGUAGE_NAMES[language] ?? language.charAt(0).toUpperCase() + language.slice(1);
}

/** 时长：45 → “45 分钟”，135 → “2 小时 15 分钟”。 */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} 分钟`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} 小时` : `${hours} 小时 ${rest} 分钟`;
}

/** 百分比，保留整数。 */
export function formatPercent(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** ISO 时间 → 本地时区的“2026年12月14日 16:05”。 */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : DATE_TIME_FORMAT.format(date);
}

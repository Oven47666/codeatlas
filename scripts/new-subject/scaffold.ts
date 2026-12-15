import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { CODE_LANGUAGES, type CodeLanguage } from '../../src/types/common';
import { ICON_NAME_PATTERN, ID_PATTERN, YEAR_MONTH_PATTERN } from '../../src/types/rules';
import type { ISubjectPackage } from '../../src/types';

/**
 * 学科脚手架的核心逻辑（`npm run new:subject`）：读取模板、检查参数、改写文本。
 * 除 readTemplateFiles 外都是纯函数，便于单元测试；写文件与校验由 scripts/new-subject.ts 负责。
 *
 * 模板 content/_template-subject/ 本身就是一个能通过校验的内容包，约定：
 * - 学科 ID 写作 'template'（带引号的字符串、`template/articles/` 正文路径、`/learn/template` 站内链接）；
 * - 其余实体 ID 以 `tpl-` 开头（资料为 `res-tpl-`），正文文件名同样以 `tpl-` 开头。
 * 生成时把这两类记号整体替换为新学科的 ID 与前缀，因此模板中不应在其他地方出现这两个单词。
 */
export const TEMPLATE_DIR_NAME = '_template-subject';
export const TEMPLATE_SUBJECT_ID = 'template';
export const TEMPLATE_ID_PREFIX = 'tpl';

/** 学科 ID 同时是目录名与网址片段，保持简短。 */
export const MAX_SUBJECT_ID_LENGTH = 32;
export const MAX_SUBJECT_NAME_LENGTH = 24;

export interface IScaffoldOptions {
  /** 学科 ID：目录名、网址片段与 subject.id，例如 `git`。 */
  id: string;
  /** 显示名称，例如 `Git`。 */
  name: string;
  /** 实体 ID 前缀，例如 `git` → `git-mod-start`、`res-git-zod-docs`。 */
  prefix: string;
  /** 已注册的学科图标名。 */
  icon: string;
  /** 学科默认代码语言。 */
  language: CodeLanguage;
  /** 导航排序。 */
  order: number;
  /** 学科简介；省略时保留模板说明文字，由作者稍后改写。 */
  description?: string;
  /** 可选复核月份（YYYY-MM），提供时同步替换模板中的 lastVerifiedAt。 */
  verifiedMonth?: string;
}

/** 模板中的一个文本文件；path 为相对模板目录、以 / 分隔的路径。 */
export interface IScaffoldFile {
  path: string;
  content: string;
}

/** 生成新学科前需要知道的现有内容。 */
export interface IExistingContent {
  /** content/ 下已有的目录名（含以 _ 开头的目录）。 */
  dirs: ReadonlySet<string>;
  subjects: readonly ISubjectPackage[];
}

export function readTemplateFiles(templateDir: string): IScaffoldFile[] {
  const files: IScaffoldFile[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else files.push({ path: relative(templateDir, full).split(sep).join('/'), content: readFileSync(full, 'utf8') });
    }
  };
  walk(templateDir);
  return files;
}

/** 内容包里出现的全部实体 ID（用于检查 ID 前缀是否已被占用）。 */
function collectEntityIds(pkg: ISubjectPackage): string[] {
  return [
    ...pkg.modules.map((module) => module.id),
    ...pkg.lessons.flatMap((lesson) => [lesson.id, ...lesson.codeSnippets.map((snippet) => snippet.id)]),
    ...pkg.cases.map((caseStudy) => caseStudy.id),
    ...pkg.cheatsheets.flatMap((section) => [section.id, ...section.entries.map((entry) => entry.id)]),
    ...pkg.resources.map((resource) => resource.id),
  ];
}

/** 下一个可用的导航排序：现有学科之后。 */
export function nextSubjectOrder(subjects: readonly ISubjectPackage[]): number {
  return subjects.reduce((max, pkg) => Math.max(max, pkg.subject.order), 0) + 1;
}

/** 检查命令行参数，返回全部问题（为空表示可以生成）。 */
export function checkScaffoldOptions(
  options: IScaffoldOptions,
  existing: IExistingContent,
  knownIcons: readonly string[],
): string[] {
  const problems: string[] = [];
  const { id, name, prefix, icon, language, order } = options;

  if (!ID_PATTERN.test(id)) {
    problems.push(`--id "${id}" 不合法：只能使用小写字母、数字和单个连字符，例如 git、linux、ai-engineering`);
  } else if (id.length > MAX_SUBJECT_ID_LENGTH) {
    problems.push(`--id "${id}" 太长：它会出现在每个网址里，请控制在 ${MAX_SUBJECT_ID_LENGTH} 个字符以内`);
  } else {
    const owner = existing.subjects.find((pkg) => pkg.subject.id === id);
    if (owner) {
      problems.push(`学科 ID "${id}" 已被“${owner.subject.name}”使用（content/${id}/），请换一个学科 ID`);
    } else if (existing.dirs.has(id)) {
      problems.push(`content/${id}/ 已经存在：脚手架不会覆盖已有目录，请换一个学科 ID 或先删除该目录`);
    }
  }

  const trimmedName = name.trim();
  if (trimmedName === '') problems.push('--name 不能为空，例如 --name Git');
  else if (trimmedName.length > MAX_SUBJECT_NAME_LENGTH) {
    problems.push(`--name 太长：导航栏只有很小的空间，请控制在 ${MAX_SUBJECT_NAME_LENGTH} 个字符以内`);
  }

  if (!ID_PATTERN.test(prefix)) {
    problems.push(`--prefix "${prefix}" 不合法：只能使用小写字母、数字和单个连字符，例如 git、js`);
  } else {
    for (const pkg of existing.subjects) {
      const taken = collectEntityIds(pkg).find((entityId) => entityId.startsWith(`${prefix}-`) || entityId.startsWith(`res-${prefix}-`));
      if (taken) {
        problems.push(`ID 前缀 "${prefix}" 已被学科“${pkg.subject.name}”使用（例如 ${taken}），请用 --prefix 指定其他前缀`);
        break;
      }
    }
  }

  if (!ICON_NAME_PATTERN.test(icon) || !knownIcons.includes(icon)) {
    problems.push(
      `--icon "${icon}" 没有注册。可用的图标：${knownIcons.join('、')}；需要其他图标时先在 src/components/ui/subject-icons.ts 中登记`,
    );
  }
  if (!(CODE_LANGUAGES as readonly string[]).includes(language)) {
    problems.push(`--language "${language}" 不在支持列表中。可用的语言：${CODE_LANGUAGES.join('、')}`);
  }
  if (!Number.isInteger(order) || order < 1) problems.push(`--order 必须是正整数，当前为 ${String(order)}`);
  if (options.verifiedMonth !== undefined && !YEAR_MONTH_PATTERN.test(options.verifiedMonth)) {
    problems.push(`--verified-month "${options.verifiedMonth}" 不合法：必须是 YYYY-MM 格式，例如 2026-12`);
  }

  return problems;
}

/** 单引号 TypeScript 字符串字面量。 */
export function tsString(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\s*\r?\n\s*/g, ' ')}'`;
}

/** 把模板记号改写为新学科的学科 ID 与 ID 前缀。 */
export function rewriteTemplateTokens(text: string, id: string, prefix: string): string {
  return text
    .replace(/\btpl-/g, () => `${prefix}-`)
    .replace(/'template'/g, () => `'${id}'`)
    .replace(/'template\/articles\//g, () => `'${id}/articles/`)
    .replace(/\/learn\/template\b/g, () => `/learn/${id}`);
}

/** 改写 subject.ts 中 subject 对象（两个空格缩进）的某个字段；字段必须恰好出现一次。 */
export function setSubjectField(source: string, field: string, literal: string): string {
  const pattern = new RegExp(`^(  ${field}: ).*,$`, 'gm');
  const matches = source.match(pattern) ?? [];
  if (matches.length !== 1) {
    throw new Error(`模板 subject.ts 中应恰好有一处“${field}: …,”（两个空格缩进），实际找到 ${matches.length} 处`);
  }
  return source.replace(pattern, (_line, head: string) => `${head}${literal},`);
}

const INDEX_DOC_COMMENT = /\/\*\*[\s\S]*?\*\/\s*(?=export default)/;

/** 生成新学科的全部文件（不写盘）。 */
export function renderScaffold(templateFiles: readonly IScaffoldFile[], options: IScaffoldOptions): IScaffoldFile[] {
  const { id, prefix } = options;
  return templateFiles.map((file) => {
    let content = rewriteTemplateTokens(file.content, id, prefix);
    if (options.verifiedMonth !== undefined) {
      content = content.replace(/lastVerifiedAt: '\d{4}-\d{2}'/g, `lastVerifiedAt: '${options.verifiedMonth}'`);
    }
    if (file.path === 'subject.ts') {
      content = setSubjectField(content, 'name', tsString(options.name.trim()));
      content = setSubjectField(content, 'icon', tsString(options.icon));
      content = setSubjectField(content, 'order', String(options.order));
      content = setSubjectField(content, 'primaryLanguage', tsString(options.language));
      if (options.description !== undefined && options.description.trim() !== '') {
        content = setSubjectField(content, 'description', tsString(options.description.trim()));
      }
    }
    if (file.path === 'index.ts') {
      if (!INDEX_DOC_COMMENT.test(content)) throw new Error('模板 index.ts 中找不到 export default 之前的说明注释');
      content = content.replace(
        INDEX_DOC_COMMENT,
        `/** ${options.name.trim()} 学科内容包：放在 content/ 下即被引擎自动注册，无需修改任何页面代码。 */\n`,
      );
    }
    return { path: rewriteTemplateTokens(file.path, id, prefix), content };
  });
}

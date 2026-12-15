/**
 * 学科脚手架：`npm run new:subject -- --id git --name Git --icon GitBranch --language bash`
 *
 * 从 content/_template-subject/ 生成 content/<id>/：改写学科 ID 与实体 ID 前缀，写入学科名称、图标、
 * 排序与默认代码语言，然后连同现有内容一起执行完整的内容校验。校验出现错误时删除刚生成的目录，
 * 不会留下半成品。生成的学科立即出现在网站的导航、搜索与各聚合页中，不需要修改任何页面组件。
 */
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { SUBJECT_ICON_NAMES } from '../src/components/ui/subject-icons';
import type { CodeLanguage, ISubjectPackage } from '../src/types';
import { subjectPackageSchema } from '../src/types/schemas/catalog.schema';
import {
  checkScaffoldOptions,
  nextSubjectOrder,
  readTemplateFiles,
  renderScaffold,
  TEMPLATE_DIR_NAME,
  type IScaffoldOptions,
} from './new-subject/scaffold';
import { SUBJECT_BASELINES } from './validate/baselines';
import { validateContent, type IValidationIssue } from './validate/content-validation';
import { importPackage, loadContent, readSubjectArticles } from './validate/load-content';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CONTENT_DIR = join(ROOT, 'content');
const TEMPLATE_DIR = join(CONTENT_DIR, TEMPLATE_DIR_NAME);

const useColor = process.stdout.isTTY && process.env.NO_COLOR === undefined;
const paint = (code: number) => (text: string) => (useColor ? `\u001b[${code}m${text}\u001b[0m` : text);
const red = paint(31);
const yellow = paint(33);
const green = paint(32);
const dim = paint(2);
const bold = paint(1);

const USAGE = `用法：npm run new:subject -- --id <学科 ID> --name <名称> [选项]

必填：
  --id <id>              学科 ID，同时是目录名与网址片段，例如 git、linux、ai-engineering
  --name <名称>          显示名称，例如 Git

可选：
  --prefix <前缀>        知识点、模块、案例等实体 ID 的前缀，默认与 --id 相同；学科 ID 较长时建议用缩写，例如 js
  --icon <图标>          学科图标，默认 BookOpen；可用的图标：${SUBJECT_ICON_NAMES.join('、')}
  --language <语言>      学科默认代码语言，默认 text，例如 bash、java、go、javascript
  --order <数字>         导航排序，默认排在现有学科之后
  --description <简介>   学科简介，省略时保留模板说明文字，稍后在 subject.ts 中改写
  --dry-run              只显示将要生成的文件，不写入磁盘
  --help                 显示本说明

示例：
  npm run new:subject -- --id git --name Git --icon GitBranch --language bash`;

function printIssues(issues: readonly IValidationIssue[]): void {
  for (const issue of issues) {
    const mark = issue.severity === 'error' ? red('✖ 错误') : yellow('⚠ 警告');
    console.log(`  ${mark}  ${issue.file}  ${dim(issue.location)}`);
    console.log(`          ${issue.message}`);
  }
}

function fail(message: string, details: readonly string[] = []): never {
  console.error(red(bold(message)));
  for (const detail of details) console.error(`  ${red('✖')} ${detail}`);
  process.exit(1);
}

const OPTIONS = {
  id: { type: 'string' },
  name: { type: 'string' },
  prefix: { type: 'string' },
  icon: { type: 'string', default: 'BookOpen' },
  language: { type: 'string', default: 'text' },
  order: { type: 'string' },
  description: { type: 'string' },
  'dry-run': { type: 'boolean', default: false },
  help: { type: 'boolean', default: false },
} as const;

function parseCommandLine() {
  try {
    return parseArgs({ options: OPTIONS, allowPositionals: false, strict: true });
  } catch (error) {
    fail(`参数有误：${error instanceof Error ? error.message : String(error)}`, ['运行 npm run new:subject -- --help 查看用法']);
  }
}

async function main(): Promise<void> {
  const { values } = parseCommandLine();
  if (values.help) {
    console.log(USAGE);
    return;
  }
  if (values.id === undefined || values.name === undefined) {
    console.log(USAGE);
    fail('\n缺少必填参数 --id 或 --name');
  }
  if (!existsSync(TEMPLATE_DIR)) fail(`找不到学科模板目录 content/${TEMPLATE_DIR_NAME}/`);

  // 1. 现有内容必须先通过校验，否则无法判断新学科是否引入了问题。
  const existing = await loadContent(CONTENT_DIR);
  const existingReport = validateContent({
    packages: existing.sources,
    articles: existing.articles,
    baselines: SUBJECT_BASELINES,
    knownIcons: new Set(SUBJECT_ICON_NAMES),
  });
  const existingErrors = [...existing.loadIssues, ...existingReport.issues].filter((issue) => issue.severity === 'error');
  if (existingErrors.length > 0) {
    console.log(bold('现有内容没有通过校验：'));
    printIssues(existingErrors);
    fail(`\n现有内容有 ${existingErrors.length} 个错误，请先运行 npm run validate 并修复后再生成新学科`);
  }
  const subjects: ISubjectPackage[] = existing.sources.flatMap((source) => {
    const result = subjectPackageSchema.safeParse(source.value);
    return result.success ? [result.data] : [];
  });

  // 2. 检查参数
  const options: IScaffoldOptions = {
    id: values.id,
    name: values.name,
    prefix: values.prefix ?? values.id,
    icon: values.icon,
    language: values.language as CodeLanguage,
    order: values.order === undefined ? nextSubjectOrder(subjects) : Number(values.order),
    ...(values.description === undefined ? {} : { description: values.description }),
  };
  const dirs = new Set(
    readdirSync(CONTENT_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name),
  );
  const problems = checkScaffoldOptions(options, { dirs, subjects }, SUBJECT_ICON_NAMES);
  if (problems.length > 0) fail('无法生成学科：', problems);

  // 3. 生成文件
  const files = renderScaffold(readTemplateFiles(TEMPLATE_DIR), options);
  const target = join(CONTENT_DIR, options.id);
  const summary = `学科 ${bold(options.name)}（ID ${options.id}，前缀 ${options.prefix}-，图标 ${options.icon}，默认语言 ${options.language}，排序 ${options.order}）`;

  if (values['dry-run']) {
    console.log(`${summary}\n将生成 content/${options.id}/ 下的 ${files.length} 个文件（--dry-run，未写入磁盘）：`);
    for (const file of files) console.log(`  ${file.path}`);
    return;
  }

  for (const file of files) {
    const path = join(target, ...file.path.split('/'));
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, file.content, 'utf8');
  }

  // 4. 连同现有内容一起完整校验；有错误则删除刚生成的目录。
  let issues: IValidationIssue[];
  try {
    const value = await importPackage(join(target, 'index.ts'));
    const articles = readSubjectArticles(CONTENT_DIR, options.id, new Map(existing.articles));
    const report = validateContent({
      packages: [...existing.sources, { dir: options.id, value }],
      articles,
      baselines: SUBJECT_BASELINES,
      knownIcons: new Set(SUBJECT_ICON_NAMES),
    });
    issues = report.issues;
  } catch (error) {
    rmSync(target, { recursive: true, force: true });
    fail(`生成的内容包无法加载，已删除 content/${options.id}/：${error instanceof Error ? error.message : String(error)}`);
  }
  const errors = issues.filter((issue) => issue.severity === 'error');
  if (errors.length > 0) {
    rmSync(target, { recursive: true, force: true });
    console.log(bold('生成的学科没有通过校验：'));
    printIssues(errors);
    fail(`\n已删除 content/${options.id}/，没有留下任何文件`);
  }

  console.log(green(bold(`✔ 已生成 ${summary}`)));
  for (const file of files) console.log(dim(`  content/${options.id}/${file.path}`));
  console.log('');
  const warnings = issues.filter((issue) => issue.file.startsWith(`content/${options.id}/`));
  console.log(green(`校验通过：0 个错误。`) + (warnings.length > 0 ? ` 新学科有 ${warnings.length} 个提醒：` : ''));
  printIssues(warnings);
  console.log(`
下一步：
  1. npm run dev，打开 http://localhost:5173/#/learn/${options.id}：首页、目录、搜索、速查表、实战项目与资源中心都已出现“${options.name}”。
  2. 按 HOW_TO_ADD_SUBJECT.md 把 content/${options.id}/ 中带“【模板】”标记的示例替换为真实内容。
  3. 每次修改后运行 npm run validate；模板警告消失、0 个错误后即可发布。`);
}

await main();

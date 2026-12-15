/**
 * 内容校验：`npm run validate`（`npm run build` 会先执行它）。
 *
 * 扫描规则与网站的自动注册完全一致：`content/<目录>/index.ts` 即一个学科，以 `_` 开头的目录
 * （例如 `_template-subject`）跳过。校验逻辑见 ./validate/content-validation.ts。
 *
 * 选项：
 *   --strict   警告也视为失败（适合在 CI 中使用）
 */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUBJECT_ICON_NAMES } from '../src/components/ui/subject-icons';
import { SUBJECT_BASELINES } from './validate/baselines';
import {
  validateContent,
  type CheckStage,
  type ISubjectStats,
  type IValidationIssue,
  type IValidationReport,
} from './validate/content-validation';
import { loadContent } from './validate/load-content';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CONTENT_DIR = join(ROOT, 'content');
const strict = process.argv.includes('--strict');

const useColor = process.stdout.isTTY && process.env.NO_COLOR === undefined;
const paint = (code: number) => (text: string) => (useColor ? `\u001b[${code}m${text}\u001b[0m` : text);
const red = paint(31);
const yellow = paint(33);
const green = paint(32);
const dim = paint(2);
const bold = paint(1);

const STAGES: { stage: CheckStage; label: string }[] = [
  { stage: 'package', label: '内容包注册' },
  { stage: 'schema', label: '数据契约（Zod）' },
  { stage: 'integrity', label: '引用完整性' },
  { stage: 'article', label: '正文与站内链接' },
  { stage: 'resource', label: '资料防幻觉规则' },
  { stage: 'freshness', label: '知识保鲜度' },
  { stage: 'baseline', label: '体量底线' },
  { stage: 'pedagogy', label: '教学设计完整度' },
];

function countBy(issues: readonly IValidationIssue[], severity: IValidationIssue['severity']): number {
  return issues.filter((issue) => issue.severity === severity).length;
}

/** 终端显示宽度：中日韩文字与全角符号占两列。 */
function displayWidth(text: string): number {
  let width = 0;
  for (const char of text) {
    const point = char.codePointAt(0) ?? 0;
    width += point >= 0x1100 && (point <= 0x115f || (point >= 0x2e80 && point <= 0xa4cf) || (point >= 0xac00 && point <= 0xd7a3) || (point >= 0xf900 && point <= 0xfaff) || (point >= 0xfe30 && point <= 0xfe4f) || (point >= 0xff00 && point <= 0xff60) || (point >= 0xffe0 && point <= 0xffe6)) ? 2 : 1;
  }
  return width;
}

function padDisplay(text: string, width: number): string {
  return text + ' '.repeat(Math.max(0, width - displayWidth(text)));
}

function check(ok: boolean, text: string): string {
  return ok ? `${green('✔')} ${text}` : `${red('✖')} ${text}`;
}

function printSubject(stats: ISubjectStats): void {
  const moduleCount = stats.modules.mvp + stats.modules.full;
  const { baseline } = stats;
  const versus = (value: number, min: number | undefined): string =>
    min === undefined ? '' : `  ${value >= min ? green(`≥ ${min} ✔`) : red(`< ${min} ✖`)}`;

  console.log(bold(`${stats.name}（${stats.subjectId}）`));
  console.log(
    `  模块      ${moduleCount}（最小要求 ${stats.modules.mvp}，全知识 ${stats.modules.full}）${versus(moduleCount, baseline?.minModules)}`,
  );
  console.log(`  知识点    ${stats.lessons.total}${versus(stats.lessons.total, baseline?.minLessons)}`);
  console.log(`  最小要求  ${stats.lessons.mvp} 个知识点${versus(stats.lessons.mvp, baseline?.minMvpLessons)}`);
  console.log(
    `  级别      core ${stats.lessons.byPriority.core} / advanced ${stats.lessons.byPriority.advanced} / ecosystem ${stats.lessons.byPriority.ecosystem}`,
  );
  console.log(
    `  正文      ${stats.lessons.published} 篇已发布（覆盖率 ${stats.lessons.coveragePercent.toFixed(1)}%），其余 ${stats.lessons.total - stats.lessons.published} 个知识点为索引数据`,
  );
  console.log(
    `  保鲜度    evergreen ${stats.lessons.byStability.evergreen} / evolving ${stats.lessons.byStability.evolving} / volatile ${stats.lessons.byStability.volatile}`,
  );
  console.log(`  代码片段  ${stats.snippets}`);
  console.log(`  实战案例  ${stats.cases.mvp + stats.cases.full}（最小要求 ${stats.cases.mvp}，全知识 ${stats.cases.full}）`);
  console.log(`  速查表    ${stats.cheatsheet.sections} 个分组，${stats.cheatsheet.entries} 个条目`);
  console.log(`  资料      ${stats.resources.verified} 条已核验，${stats.resources.needsLink} 条待回填直链`);
  console.log(
    `  教学设计  术语 ${stats.pedagogy.glossaryTerms} 个；已发布的最小要求知识点 ${stats.pedagogy.readyLessons}/${stats.pedagogy.publishedMvpLessons} 篇支架齐全；阶段综合实战 ${stats.pedagogy.capstoneStages}/${stats.pedagogy.mvpStages} 个阶段`,
  );
  console.log('');
}

function printHealthSummary(report: IValidationReport): void {
  console.log(bold('【内容健康度汇总】'));
  console.log(
    dim(
      `  ${padDisplay('学科', 20)}${padDisplay('总节点数', 10)}${padDisplay('已完结正文（覆盖率）', 24)}资料统计（verified / needs_link）`,
    ),
  );
  for (const stats of report.subjects) {
    const coverageText = `${stats.lessons.published}/${stats.lessons.total} 篇（${stats.lessons.coveragePercent.toFixed(1)}%）`;
    const resourceText = `verified ${stats.resources.verified} / needs_link ${stats.resources.needsLink}`;
    console.log(
      `  ${padDisplay(`${stats.name} (${stats.subjectId})`, 20)}${padDisplay(String(stats.lessons.total), 10)}${padDisplay(coverageText, 24)}${resourceText}`,
    );
  }
  const { healthSummary } = report;
  const totalCoverage = `${healthSummary.publishedLessons}/${healthSummary.totalLessons} 篇（${healthSummary.coveragePercent.toFixed(1)}%）`;
  const totalResources = `verified ${healthSummary.verifiedResources} / needs_link ${healthSummary.needsLinkResources}`;
  console.log(
    bold(
      `  ${padDisplay('全站合计', 20)}${padDisplay(String(healthSummary.totalLessons), 10)}${padDisplay(totalCoverage, 24)}${totalResources}`,
    ),
  );
  console.log('');
}

function printIssues(issues: readonly IValidationIssue[]): void {
  const byFile = new Map<string, IValidationIssue[]>();
  for (const issue of issues) {
    const list = byFile.get(issue.file) ?? [];
    list.push(issue);
    byFile.set(issue.file, list);
  }
  for (const [file, list] of byFile) {
    console.log(bold(file));
    for (const issue of list) {
      const mark = issue.severity === 'error' ? red('✖ 错误') : yellow('⚠ 警告');
      console.log(`  ${mark}  ${dim(issue.location)}`);
      console.log(`          ${issue.message}`);
    }
    console.log('');
  }
}

async function main(): Promise<void> {
  const { sources, articles, skipped, loadIssues } = await loadContent(CONTENT_DIR);
  const report = validateContent({
    packages: sources,
    articles,
    baselines: SUBJECT_BASELINES,
    knownIcons: new Set(SUBJECT_ICON_NAMES),
  });
  const issues = [...loadIssues, ...report.issues];

  console.log(bold('CodeAtlas 内容校验'));
  const skippedNote = skipped.length > 0 ? `，已跳过 ${skipped.join('、')}` : '';
  console.log(dim(`扫描 content/：${sources.length} 个学科内容包，${articles.size} 篇正文${skippedNote}`));
  console.log('');

  for (const stats of report.subjects) printSubject(stats);

  for (const { stage, label } of STAGES) {
    const stageIssues = issues.filter((issue) => issue.stage === stage);
    const errors = countBy(stageIssues, 'error');
    const warnings = countBy(stageIssues, 'warning');
    const detail =
      stage === 'schema'
        ? `${report.validPackages}/${report.packageCount} 个内容包通过`
        : `${errors} 个错误，${warnings} 个警告`;
    console.log(check(errors === 0, `${padDisplay(label, 18)}${dim(detail)}`));
  }
  console.log('');

  printHealthSummary(report);

  if (issues.length > 0) printIssues(issues);

  const errors = countBy(issues, 'error');
  const warnings = countBy(issues, 'warning');
  const failed = errors > 0 || (strict && warnings > 0);
  const summary = `${errors} 个错误，${warnings} 个警告${strict ? '（--strict：警告也视为失败）' : ''}`;
  console.log(failed ? red(bold(`校验失败：${summary}`)) : green(bold(`校验通过：${summary}`)));
  process.exitCode = failed ? 1 : 0;
}

await main();

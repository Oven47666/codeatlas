import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import pythonPackage from '@content/python/index';
import sqlPackage from '@content/sql/index';
import templatePackage from '@content/_template-subject/index';
import { SUBJECT_ICON_NAMES } from '../../../src/components/ui/subject-icons';
import type { ISubjectPackage } from '../../../src/types';
import { TEMPLATE_MARKER } from '../../../src/types/rules';
import { SUBJECT_BASELINES } from '../../validate/baselines';
import { validateContent, type IPackageSource, type IValidationReport } from '../../validate/content-validation';
import { importPackage, readSubjectArticles } from '../../validate/load-content';
import {
  checkScaffoldOptions,
  nextSubjectOrder,
  readTemplateFiles,
  renderScaffold,
  rewriteTemplateTokens,
  setSubjectField,
  TEMPLATE_DIR_NAME,
  tsString,
  type IScaffoldOptions,
} from '../scaffold';

const CONTENT_DIR = fileURLToPath(new URL('../../../content/', import.meta.url));
const TEMPLATE_DIR = join(CONTENT_DIR, TEMPLATE_DIR_NAME);
const TODAY = '2026-12-18';
const EXISTING: ISubjectPackage[] = [pythonPackage, sqlPackage];

/** Python、SQL 的全部正文（键为相对 content/ 的路径）。 */
function existingArticles(): Map<string, string> {
  const articles = new Map<string, string>();
  for (const dir of ['python', 'sql']) readSubjectArticles(CONTENT_DIR, dir, articles);
  return articles;
}

function validateWith(extra: IPackageSource, extraArticles: ReadonlyMap<string, string>): IValidationReport {
  return validateContent({
    packages: [{ dir: 'python', value: pythonPackage }, { dir: 'sql', value: sqlPackage }, extra],
    articles: new Map([...existingArticles(), ...extraArticles]),
    baselines: SUBJECT_BASELINES,
    knownIcons: new Set(SUBJECT_ICON_NAMES),
    today: TODAY,
  });
}

const describeIssues = (report: IValidationReport, severity: 'error' | 'warning'): string[] =>
  report.issues.filter((issue) => issue.severity === severity).map((issue) => `${issue.file} ${issue.location}: ${issue.message}`);

const GIT: IScaffoldOptions = {
  id: 'git',
  name: 'Git',
  prefix: 'git',
  icon: 'GitBranch',
  language: 'bash',
  order: nextSubjectOrder(EXISTING),
};

describe('学科模板', () => {
  it('模板本身就是合法的内容包：与 Python、SQL 一起校验时 0 个错误，只有模板文本提醒', () => {
    const templateArticles = new Map(
      [...readSubjectArticles(CONTENT_DIR, TEMPLATE_DIR_NAME)].map(([path, markdown]) => [
        path.replace(`${TEMPLATE_DIR_NAME}/`, 'template/'),
        markdown,
      ]),
    );
    const report = validateWith({ dir: 'template', value: templatePackage }, templateArticles);
    expect(describeIssues(report, 'error')).toEqual([]);
    expect(describeIssues(report, 'warning')).toEqual([
      expect.stringMatching(/^content\/template\/index\.ts 模板示例文本: 还有 \d+ 处带“【模板】”标记/),
    ]);
  });

  it('模板演示了全部内容类型：双轨模块、已发布正文、对比代码、案例、速查表、两种资料状态', () => {
    const pkg = templatePackage;
    expect(new Set(pkg.modules.map((module) => module.track))).toEqual(new Set(['mvp', 'full']));
    expect(pkg.lessons.some((lesson) => lesson.contentStatus === 'published')).toBe(true);
    expect(pkg.lessons.some((lesson) => lesson.contentStatus === 'planned')).toBe(true);
    const kinds = new Set(pkg.lessons.flatMap((lesson) => lesson.codeSnippets.flatMap((snippet) => snippet.variants.map((v) => v.kind))));
    expect([...kinds]).toEqual(expect.arrayContaining(['neutral', 'bad', 'good']));
    expect(pkg.cases.length).toBeGreaterThan(0);
    expect(new Set(pkg.cheatsheets.flatMap((section) => section.entries.map((entry) => entry.priority)))).toEqual(
      new Set(['core', 'advanced']),
    );
    expect(new Set(pkg.resources.map((resource) => resource.status))).toEqual(new Set(['verified', 'needs_link']));
    expect(pkg.lessons.some((lesson) => lesson.aiGuidance !== undefined && lesson.debugChallenge !== undefined)).toBe(true);
    expect(pkg.lessons.some((lesson) => lesson.stability !== undefined && lesson.lastVerifiedAt !== undefined)).toBe(true);
    expect(pkg.cases.some((caseStudy) => (caseStudy.dirtyDataScenarios?.length ?? 0) > 0 && (caseStudy.evaluationMetrics?.length ?? 0) > 0)).toBe(true);
    expect(SUBJECT_ICON_NAMES).toContain(pkg.subject.icon);
  });
});

describe('renderScaffold', () => {
  const files = renderScaffold(readTemplateFiles(TEMPLATE_DIR), GIT);

  it('改写学科 ID、实体 ID 前缀与正文文件名，不残留模板记号', () => {
    expect(files.map((file) => file.path).sort()).toEqual([
      'articles/git-page-anatomy.md',
      'cases.ts',
      'cheatsheets.ts',
      'glossary.ts',
      'index.ts',
      'lessons/deep.ts',
      'lessons/start.ts',
      'resources.ts',
      'subject.ts',
    ]);
    for (const file of files) {
      expect(file.content, file.path).not.toMatch(/\btpl-/);
      expect(file.content, file.path).not.toMatch(/\btemplate\b/);
    }
  });

  it('写入学科名称、图标、排序与默认语言，并替换模板说明注释', () => {
    const subject = files.find((file) => file.path === 'subject.ts')?.content ?? '';
    expect(subject).toContain("  id: 'git',");
    expect(subject).toContain("  name: 'Git',");
    expect(subject).toContain("  icon: 'GitBranch',");
    expect(subject).toContain(`  order: ${GIT.order},`);
    expect(subject).toContain("  primaryLanguage: 'bash',");
    expect(subject).toContain(TEMPLATE_MARKER);

    const withDescription = renderScaffold(readTemplateFiles(TEMPLATE_DIR), { ...GIT, description: "Git 的 '版本' 管理" });
    expect(withDescription.find((file) => file.path === 'subject.ts')?.content).toContain(
      "  description: 'Git 的 \\'版本\\' 管理',",
    );

    const index = files.find((file) => file.path === 'index.ts')?.content ?? '';
    expect(index.startsWith("import { defineSubjectPackage } from '@/types';")).toBe(true);
    expect(index).toContain('/** Git 学科内容包：');
    expect(index).not.toContain('不要直接复制这个目录');
  });

  it('生成的学科写到磁盘后能被加载，并与 Python、SQL 一起通过完整校验', async () => {
    const root = mkdtempSync(join(tmpdir(), 'codeatlas-scaffold-'));
    try {
      for (const file of files) {
        const path = join(root, GIT.id, ...file.path.split('/'));
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, file.content, 'utf8');
      }

      const value = (await importPackage(join(root, GIT.id, 'index.ts'))) as ISubjectPackage;
      expect(value.subject).toMatchObject({ id: 'git', name: 'Git', icon: 'GitBranch', primaryLanguage: 'bash' });
      expect(value.lessons.map((lesson) => lesson.id)).toEqual(['git-page-anatomy', 'git-resource-rules', 'git-icons-languages']);

      const report = validateWith({ dir: GIT.id, value }, readSubjectArticles(root, GIT.id));
      expect(describeIssues(report, 'error')).toEqual([]);
      expect(describeIssues(report, 'warning')).toEqual([expect.stringMatching(/^content\/git\/index\.ts 模板示例文本/)]);
      expect(report.subjects.find((stats) => stats.subjectId === 'git')).toMatchObject({
        modules: { mvp: 1, full: 1 },
        lessons: { total: 3, mvp: 2, published: 1 },
      });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('checkScaffoldOptions', () => {
  const existing = { dirs: new Set(['python', 'sql', TEMPLATE_DIR_NAME]), subjects: EXISTING };

  it('合法参数没有问题，排序默认排在现有学科之后', () => {
    expect(checkScaffoldOptions(GIT, existing, SUBJECT_ICON_NAMES)).toEqual([]);
    expect(GIT.order).toBe(Math.max(pythonPackage.subject.order, sqlPackage.subject.order) + 1);
  });

  it('逐项指出不合法的参数', () => {
    const problems = checkScaffoldOptions(
      { id: 'Git_Lab', name: ' ', prefix: 'py', icon: 'Coffee', language: 'golang' as IScaffoldOptions['language'], order: 0 },
      existing,
      SUBJECT_ICON_NAMES,
    );
    expect(problems).toHaveLength(6);
    expect(problems.join('\n')).toMatch(/--id "Git_Lab" 不合法/);
    expect(problems.join('\n')).toMatch(/--name 不能为空/);
    expect(problems.join('\n')).toMatch(/ID 前缀 "py" 已被学科“Python”使用（例如 py-/);
    expect(problems.join('\n')).toMatch(/--icon "Coffee" 没有注册/);
    expect(problems.join('\n')).toMatch(/--language "golang" 不在支持列表中/);
    expect(problems.join('\n')).toMatch(/--order 必须是正整数/);
  });

  it('不覆盖已有学科或目录，前缀检查覆盖资料 ID', () => {
    expect(checkScaffoldOptions({ ...GIT, id: 'sql', prefix: 'sq' }, existing, SUBJECT_ICON_NAMES)).toEqual([
      expect.stringContaining('学科 ID "sql" 已被“SQL”使用'),
    ]);
    expect(
      checkScaffoldOptions({ ...GIT }, { dirs: new Set([...existing.dirs, 'git']), subjects: EXISTING }, SUBJECT_ICON_NAMES),
    ).toEqual([expect.stringContaining('content/git/ 已经存在')]);
    const withResource = { ...pythonPackage, resources: [...pythonPackage.resources, { ...pythonPackage.resources[0]!, id: 'res-git-book' }] };
    expect(checkScaffoldOptions(GIT, { ...existing, subjects: [withResource, sqlPackage] }, SUBJECT_ICON_NAMES)).toEqual([
      expect.stringContaining('ID 前缀 "git" 已被学科“Python”使用（例如 res-git-book）'),
    ]);
  });
});

describe('文本改写工具', () => {
  it('rewriteTemplateTokens 只改写约定的记号', () => {
    expect(
      rewriteTemplateTokens(
        "subjectId: 'template', contentPath: 'template/articles/tpl-a.md', [x](/learn/template/a#snippet-tpl-b), res-tpl-c, atpl-1, templates",
        'git',
        'git',
      ),
    ).toBe("subjectId: 'git', contentPath: 'git/articles/git-a.md', [x](/learn/git/a#snippet-git-b), res-git-c, atpl-1, templates");
  });

  it('setSubjectField 要求字段恰好出现一次', () => {
    const source = "export const subject = {\n  name: 'A',\n  order: 1,\n};\nconst modules = [{\n    order: 1,\n}];\n";
    expect(setSubjectField(source, 'order', '7')).toContain('  order: 7,\n');
    expect(setSubjectField(source, 'order', '7')).toContain('    order: 1,');
    expect(() => setSubjectField(source, 'icon', "'Code'")).toThrow(/实际找到 0 处/);
  });

  it('tsString 转义引号、反斜杠并合并换行', () => {
    expect(tsString("it's C:\\tmp\n  next")).toBe("'it\\'s C:\\\\tmp next'");
  });
});

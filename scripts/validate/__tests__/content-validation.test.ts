import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import pythonPackage from '@content/python/index';
import sqlPackage from '@content/sql/index';
import { SUBJECT_ICON_NAMES } from '../../../src/components/ui/subject-icons';
import { code, type ILesson, type IResourceLink, type ISubjectPackage } from '../../../src/types';
import { SUBJECT_BASELINES, type ISubjectBaseline } from '../baselines';
import { describePath, validateContent, type IValidationIssue, type IValidationReport } from '../content-validation';

const TODAY = '2026-12-14';

function fixtureLesson(overrides: Partial<ILesson> = {}): ILesson {
  return {
    id: 'demo-hello',
    slug: 'hello',
    subjectId: 'demo',
    moduleId: 'demo-mod-basics',
    order: 1,
    title: '打印第一行输出',
    summary: '用 print 输出一行文字。',
    keyTakeaway: 'print 把参数转换成字符串后写到标准输出。',
    difficulty: 'beginner',
    estimatedMinutes: 10,
    priority: 'core',
    tags: ['print'],
    prerequisites: [],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'demo-hello-print',
        title: '输出问候语',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'hello.py',
            kind: 'neutral',
            language: 'python',
            code: code`
              print("你好")
            `,
            preset: { status: 'success', stdout: '你好\n' },
          },
        ],
        tags: ['print'],
      },
    ],
    videos: [],
    references: [{ resourceId: 'demo-docs' }],
    caseIds: [],
    pitfalls: [{ title: '中文乱码', description: '终端编码不是 UTF-8 时中文显示为乱码。', fix: '把终端编码设为 UTF-8。' }],
    checklist: [
      { id: 'run-script', text: '能运行一个只有一行的脚本' },
      { id: 'read-output', text: '能看懂标准输出里的内容' },
    ],
    ...overrides,
  };
}

function fixtureResource(overrides: Partial<IResourceLink> = {}): IResourceLink {
  return {
    id: 'demo-docs',
    title: '演示文档',
    author: '演示项目',
    language: 'zh',
    type: 'docs',
    platform: 'website',
    subjectIds: ['demo'],
    url: 'https://example.com/docs/',
    reason: '测试用的官方文档。',
    status: 'verified',
    tags: ['官方文档'],
    verification: { method: 'official_site', checkedAt: TODAY },
    ...overrides,
  };
}

function fixturePackage(overrides: Partial<ISubjectPackage> = {}): ISubjectPackage {
  return {
    subject: {
      id: 'demo',
      name: '演示学科',
      icon: 'BookOpen',
      description: '只用于测试校验脚本的最小学科。',
      supportedTracks: ['mvp', 'full'],
      version: '1.0.0',
      recommendedPrereqSubjects: [],
      order: 1,
      primaryLanguage: 'python',
      trackGoals: { mvp: '能运行第一个脚本。', full: '理解输出背后的编码细节。' },
    },
    modules: [
      {
        id: 'demo-mod-basics',
        subjectId: 'demo',
        order: 1,
        title: '基础',
        summary: '运行第一个脚本。',
        track: 'mvp',
        outcomes: ['能运行脚本'],
      },
    ],
    lessons: [fixtureLesson()],
    cases: [],
    cheatsheets: [],
    resources: [fixtureResource()],
    ...overrides,
  };
}

function run(
  packages: { dir: string; value: unknown }[],
  articles: Record<string, string> = {},
  baselines: Record<string, ISubjectBaseline> = {},
): IValidationReport {
  return validateContent({ packages, articles: new Map(Object.entries(articles)), baselines, today: TODAY });
}

const errorsOf = (report: IValidationReport): IValidationIssue[] =>
  report.issues.filter((issue) => issue.severity === 'error');
const warningsOf = (report: IValidationReport): IValidationIssue[] =>
  report.issues.filter((issue) => issue.severity === 'warning');
const messages = (issues: readonly IValidationIssue[]): string => issues.map((issue) => issue.message).join('\n');

describe('validateContent：最小内容包', () => {
  it('合法的内容包没有任何问题', () => {
    const report = run([{ dir: 'demo', value: fixturePackage() }]);
    expect(report.issues).toEqual([]);
    expect(report.subjects[0]?.lessons).toMatchObject({ total: 1, mvp: 1, published: 0 });
  });

  it('目录名必须与 subject.id 一致', () => {
    const report = run([{ dir: 'other', value: fixturePackage() }]);
    expect(errorsOf(report)).toEqual([expect.objectContaining({ stage: 'package', file: 'content/other/index.ts' })]);
  });

  it('缺少默认导出时报错而不是崩溃', () => {
    const report = run([{ dir: 'demo', value: undefined }]);
    expect(messages(errorsOf(report))).toContain('没有默认导出');
  });

  it('提供图标注册表时，未注册的图标名给出警告', () => {
    const pkg = fixturePackage();
    const validate = (icon: string): IValidationReport =>
      validateContent({
        packages: [{ dir: 'demo', value: { ...pkg, subject: { ...pkg.subject, icon } } }],
        articles: new Map(),
        baselines: {},
        today: TODAY,
        knownIcons: new Set(['BookOpen', 'GitBranch']),
      });
    expect(validate('GitBranch').issues).toEqual([]);
    const warnings = warningsOf(validate('Coffee'));
    expect(warnings).toEqual([expect.objectContaining({ stage: 'package', location: 'subject.icon' })]);
    expect(warnings[0]?.message).toContain('BookOpen、GitBranch');
    expect(errorsOf(validate('Coffee'))).toEqual([]);
  });

  it('残留的模板示例文本（含正文）按出现次数给出一条警告', () => {
    const pkg = fixturePackage({ lessons: [fixtureLesson({ title: '【模板】第一个知识点', summary: '【模板】摘要' })] });
    const report = run([{ dir: 'demo', value: pkg }], {
      'demo/articles/demo-hello.md': '## 小节\n\n【模板】正文示例。\n',
      'other/articles/other.md': '## 其他学科\n\n【模板】不计入 demo。\n',
    });
    const markerWarnings = warningsOf(report).filter((issue) => issue.location === '模板示例文本');
    expect(markerWarnings).toHaveLength(1);
    expect(markerWarnings[0]?.message).toContain('还有 3 处');
    expect(errorsOf(report)).toEqual([]);
  });
});

describe('validateContent：唯一性与死链', () => {
  it('前置知识点与案例的死链会被定位到具体知识点', () => {
    const pkg = fixturePackage({ lessons: [fixtureLesson({ prerequisites: ['demo-missing'], caseIds: ['demo-case-x'] })] });
    const errors = errorsOf(run([{ dir: 'demo', value: pkg }]));
    expect(errors.map((issue) => issue.stage)).toEqual(['integrity', 'integrity']);
    expect(errors[0]?.location).toBe('lessons[0]（demo-hello）.prerequisites[0]');
    expect(messages(errors)).toContain('"demo-missing" 不存在');
    expect(messages(errors)).toContain('"demo-case-x" 不存在');
  });

  it('跨学科重复的知识点 ID 与 slug 都会报错', () => {
    const second = fixturePackage({
      subject: { ...fixturePackage().subject, id: 'demo2', order: 2 },
      modules: [{ ...fixturePackage().modules[0]!, id: 'demo2-mod-basics', subjectId: 'demo2' }],
      lessons: [fixtureLesson({ subjectId: 'demo2', moduleId: 'demo2-mod-basics', references: [] })],
      resources: [],
    });
    const errors = errorsOf(run([
      { dir: 'demo', value: fixturePackage() },
      { dir: 'demo2', value: second },
    ]));
    expect(messages(errors)).toContain('知识点 ID "demo-hello" 重复');
    expect(messages(errors)).toContain('知识点 slug "hello" 重复');
    expect(messages(errors)).toContain('代码片段 ID "demo-hello-print" 重复');
  });

  it('core 知识点放进 full 模块会被拒绝', () => {
    const pkg = fixturePackage({
      modules: [{ ...fixturePackage().modules[0]!, track: 'full' }],
    });
    expect(messages(errorsOf(run([{ dir: 'demo', value: pkg }])))).toContain('必须放在 mvp 模块中');
  });
});

describe('validateContent：资料防幻觉规则', () => {
  it('verified 资料缺少 url、needs_link 资料缺少搜索词或填写直链都会被拒绝', () => {
    const pkg = fixturePackage({
      resources: [
        fixtureResource(),
        fixtureResource({ id: 'demo-no-url', url: undefined }),
        {
          id: 'demo-fake-video',
          title: '某一集视频',
          author: '演示作者',
          language: 'zh',
          type: 'video',
          platform: 'bilibili',
          subjectIds: ['demo'],
          url: 'https://www.bilibili.com/video/BV1Example00',
          reason: '测试未核验的直链。',
          status: 'needs_link',
          tags: ['视频课'],
        },
      ],
    });
    const errors = errorsOf(run([{ dir: 'demo', value: pkg }]));
    expect(errors.every((issue) => issue.stage === 'schema')).toBe(true);
    expect(messages(errors)).toContain('verified 资料必须提供真实可访问的 url');
    expect(messages(errors)).toContain('needs_link 资料必须提供精准的 searchQuery');
    expect(messages(errors)).toContain('禁止填写未核验的直链');
  });

  it('搜索词不含作者名、搜索词重复、核验日期在未来都会被指出', () => {
    const video = (id: string, searchQuery: string): IResourceLink => ({
      id,
      title: '装饰器讲解',
      author: '演示作者（主讲）',
      language: 'zh',
      type: 'video',
      platform: 'bilibili',
      subjectIds: ['demo'],
      searchQuery,
      reason: '测试搜索词规则。',
      status: 'needs_link',
      tags: ['视频课'],
    });
    const pkg = fixturePackage({
      resources: [
        fixtureResource({ verification: { method: 'official_site', checkedAt: '2027-01-01' } }),
        video('demo-video-a', 'Python 装饰器'),
        video('demo-video-b', '演示作者 Python 装饰器'),
        video('demo-video-c', '演示作者 python 装饰器'),
      ],
    });
    const report = run([{ dir: 'demo', value: pkg }]);
    expect(messages(errorsOf(report))).toContain('晚于今天');
    const warnings = messages(warningsOf(report));
    expect(warnings).toContain('没有包含作者名 "演示作者"');
    expect(warnings).toContain('与资料 "demo-video-b" 完全相同');
  });
});

describe('validateContent：正文', () => {
  const published = (): ISubjectPackage =>
    fixturePackage({
      lessons: [fixtureLesson({ contentStatus: 'published', contentPath: 'demo/articles/demo-hello.md' })],
    });

  it('published 知识点缺少正文文件时报错', () => {
    const errors = errorsOf(run([{ dir: 'demo', value: published() }]));
    expect(errors).toEqual([
      expect.objectContaining({ stage: 'article', location: 'lessons[0]（demo-hello）.contentPath' }),
    ]);
  });

  it('检查 H2、指令、站内链接与锚点', () => {
    const markdown = [
      '# 只有一级标题',
      '',
      ':::note',
      '未注册的指令',
      ':::',
      '',
      '见 [不存在的知识点](/learn/demo/nope)、[不存在的锚点](#missing)、[代码区](#lesson-code)、',
      '[代码片段](#snippet-demo-hello-print)、[学科页](/learn/demo)、[未知学科](/learn/ghost) 与 [相对路径](hello.md)。',
      '',
      '```pyton',
      'print(1)',
      '```',
    ].join('\n');
    const report = run([{ dir: 'demo', value: published() }], { 'demo/articles/demo-hello.md': markdown });
    const errors = messages(errorsOf(report));
    expect(errors).toContain('至少需要一个 H2 标题');
    expect(errors).toContain('未注册的容器指令 :::note');
    expect(errors).toContain('知识点 slug "nope" 不存在');
    expect(errors).toContain('页内锚点 #missing 不存在');
    expect(errors).toContain('学科 "ghost" 未注册');
    expect(errors).toContain('应使用以 / 开头的路由路径');
    expect(errors).not.toContain('#lesson-code');
    expect(errors).not.toContain('#snippet-demo-hello-print');
    expect(messages(warningsOf(report))).toContain('代码块语言 "pyton" 不在支持列表中');
  });

  it('没有被任何知识点引用的正文给出警告', () => {
    const report = run([{ dir: 'demo', value: fixturePackage() }], { 'demo/articles/orphan.md': '## 标题\n\n正文' });
    expect(warningsOf(report)).toEqual([expect.objectContaining({ file: 'content/demo/articles/orphan.md' })]);
  });
});

describe('validateContent：体量底线', () => {
  it('低于底线的学科报错', () => {
    const report = run([{ dir: 'demo', value: fixturePackage() }], {}, {
      demo: { minModules: 2, minLessons: 3, minMvpLessons: 1 },
    });
    expect(errorsOf(report).map((issue) => issue.message)).toEqual(['模块数 1 低于底线 2', '知识点数 1 低于底线 3']);
  });
});

describe('validateContent：知识保鲜度与健康度汇总', () => {
  it('volatile 节点或资料距当前超过 6 个月时输出非阻断警告，未超期或 evergreen 不告警', () => {
    const pkg = fixturePackage({
      lessons: [
        fixtureLesson({ id: 'demo-stale-ai', slug: 'stale-ai', order: 1, stability: 'volatile', lastVerifiedAt: '2026-05' }),
        fixtureLesson({ id: 'demo-fresh-ai', slug: 'fresh-ai', order: 2, stability: 'volatile', lastVerifiedAt: '2026-07', codeSnippets: [{ ...fixtureLesson().codeSnippets[0]!, id: 'demo-fresh-print' }] }),
        fixtureLesson({ id: 'demo-evergreen', slug: 'evergreen', order: 3, stability: 'evergreen', lastVerifiedAt: '2024-01', codeSnippets: [{ ...fixtureLesson().codeSnippets[0]!, id: 'demo-evergreen-print' }] }),
      ],
      resources: [fixtureResource({ stability: 'volatile', lastVerifiedAt: '2026-01' })],
    });
    const report = run([{ dir: 'demo', value: pkg }]);
    expect(errorsOf(report)).toEqual([]);
    const freshnessWarnings = warningsOf(report).filter((issue) => issue.stage === 'freshness');
    expect(freshnessWarnings).toHaveLength(2);
    expect(messages(freshnessWarnings)).toContain('demo-stale-ai');
    expect(messages(freshnessWarnings)).toContain('demo-docs');
    expect(report.healthSummary).toEqual({
      totalLessons: 3,
      publishedLessons: 0,
      coveragePercent: 0,
      verifiedResources: 1,
      needsLinkResources: 0,
    });
  });

  it('lastVerifiedAt 晚于当前月份时报错', () => {
    const pkg = fixturePackage({
      lessons: [fixtureLesson({ stability: 'evolving', lastVerifiedAt: '2027-01' })],
    });
    const report = run([{ dir: 'demo', value: pkg }]);
    expect(errorsOf(report)).toEqual([expect.objectContaining({ stage: 'freshness' })]);
  });
});

describe('describePath', () => {
  it('为数组元素标注实体 id', () => {
    const root = { lessons: [{ id: 'a' }, { id: 'b', codeSnippets: [{ id: 's', variants: [{}] }] }] };
    expect(describePath(root, ['lessons', 1, 'codeSnippets', 0, 'variants', 0, 'preset'])).toBe(
      'lessons[1]（b）.codeSnippets[0]（s）.variants[0].preset',
    );
  });
});

describe('真实内容', () => {
  it('Python 与 SQL 内容包通过全部校验，且达到体量底线', () => {
    const contentDir = fileURLToPath(new URL('../../../content/', import.meta.url));
    const articles = new Map<string, string>();
    for (const dir of ['python', 'sql']) {
      for (const file of readdirSync(`${contentDir}${dir}/articles`).filter((name) => name.endsWith('.md'))) {
        articles.set(`${dir}/articles/${file}`, readFileSync(`${contentDir}${dir}/articles/${file}`, 'utf8'));
      }
    }
    const report = validateContent({
      packages: [
        { dir: 'python', value: pythonPackage },
        { dir: 'sql', value: sqlPackage },
      ],
      articles,
      baselines: SUBJECT_BASELINES,
      knownIcons: new Set(SUBJECT_ICON_NAMES),
    });
    expect(errorsOf(report).map((issue) => `${issue.file} ${issue.location}: ${issue.message}`)).toEqual([]);
    expect(warningsOf(report).map((issue) => `${issue.file} ${issue.location}: ${issue.message}`)).toEqual([]);
  });
});

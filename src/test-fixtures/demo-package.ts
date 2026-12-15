import type { ICaseStudy, ILesson, IResourceLink, ISubjectPackage } from '../types';

/**
 * 测试用最小合法学科包（学科 demo）：覆盖双轨归属、前置依赖、案例回链、资料引用与速查表。
 * 每次调用返回全新对象，测试可以放心修改。
 */

function lesson(overrides: Partial<ILesson> & Pick<ILesson, 'id' | 'moduleId' | 'order' | 'priority'>): ILesson {
  return {
    slug: overrides.id,
    subjectId: 'demo',
    title: `知识点 ${overrides.id}`,
    summary: '用于契约测试的知识点摘要。',
    keyTakeaway: '一句话核心结论。',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    tags: ['demo'],
    prerequisites: [],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: `${overrides.id}-snippet`,
        title: '示例代码',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '示例',
            kind: 'neutral',
            language: 'python',
            code: 'print("hello")',
            preset: { status: 'success', stdout: 'hello\n' },
          },
        ],
        tags: [],
      },
    ],
    videos: [],
    references: [{ resourceId: 'demo-docs' }],
    caseIds: [],
    pitfalls: [{ title: '常见误区', description: '误区的现象与成因。', fix: '正确的做法。' }],
    checklist: [
      { id: 'can-explain', text: '能用自己的话解释核心概念' },
      { id: 'can-write', text: '能独立写出示例代码' },
    ],
    ...overrides,
  };
}

export function makeDemoResources(): IResourceLink[] {
  return [
    {
      id: 'demo-docs',
      title: 'Python 官方文档',
      author: 'Python Software Foundation',
      language: 'zh',
      type: 'docs',
      platform: 'website',
      subjectIds: ['demo'],
      url: 'https://docs.python.org/zh-cn/3/',
      reason: '权威、准确、随版本更新。',
      status: 'verified',
      stability: 'evergreen',
      lastVerifiedAt: '2026-12',
      tags: ['官方'],
      verification: { method: 'official_site', checkedAt: '2026-12-14' },
    },
    {
      id: 'demo-video',
      title: '示例视频（待回填）',
      author: '黑马程序员',
      language: 'zh',
      type: 'video',
      platform: 'bilibili',
      subjectIds: ['demo'],
      searchQuery: '黑马程序员 Python 循环',
      reason: '零基础友好，配套练习多。',
      status: 'needs_link',
      tags: [],
    },
  ];
}

export function makeDemoCase(): ICaseStudy {
  return {
    id: 'demo-case-loops',
    subjectId: 'demo',
    title: '统计订单金额',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 30,
    businessContext: '运营需要快速统计当天所有订单的总金额。',
    requirements: ['遍历订单列表并累加金额'],
    hints: ['先想清楚累加变量的初始值'],
    relatedLessonIds: ['demo-loops'],
    techStack: ['Python 标准库'],
    starterCode: { language: 'python', code: 'orders = [12.5, 30, 7.5]\ntotal = 0\n# TODO: 在这里累加金额\nprint(total)' },
    solutionCode: {
      language: 'python',
      code: 'orders = [12.5, 30, 7.5]\ntotal = 0\nfor amount in orders:\n    total += amount\nprint(total)',
    },
    expectedOutput: { status: 'success', stdout: '50.0\n' },
    dirtyDataScenarios: [
      {
        name: '空订单列表',
        description: '当天没有产生任何订单（orders = []）。',
        expectedBehavior: '不抛异常，输出总金额 0。',
      },
    ],
    evaluationMetrics: [
      {
        metric: '边界用例通过率',
        baseline: '仅覆盖非空列表',
        target: '空列表与浮点数求和均正确',
      },
    ],
    reviewNotes: ['累加变量必须在循环外初始化'],
    tags: ['循环'],
  };
}

export function makeDemoPackage(): ISubjectPackage {
  return {
    subject: {
      id: 'demo',
      name: '演示学科',
      icon: 'BookOpen',
      description: '仅用于测试的学科。',
      supportedTracks: ['mvp', 'full'],
      version: '1.0.0',
      recommendedPrereqSubjects: [],
      order: 1,
      primaryLanguage: 'python',
      trackGoals: { mvp: '一周上手写脚本', full: '掌握原理与生态' },
    },
    modules: [
      {
        id: 'demo-m01',
        subjectId: 'demo',
        order: 1,
        title: '基础',
        summary: '最小必学内容。',
        track: 'mvp',
        outcomes: ['能写简单脚本'],
      },
      {
        id: 'demo-m02',
        subjectId: 'demo',
        order: 2,
        title: '生态',
        summary: '第三方库。',
        track: 'full',
        outcomes: ['能选型常用库'],
      },
    ],
    lessons: [
      lesson({
        id: 'demo-basics',
        moduleId: 'demo-m01',
        order: 1,
        priority: 'core',
        stability: 'evergreen',
        lastVerifiedAt: '2026-12',
        contentStatus: 'published',
        contentPath: 'demo/articles/demo-basics.md',
        videos: [{ resourceId: 'demo-video', focus: '第 1 集' }],
        aiGuidance: {
          specPrompt: '请编写一段 Python 入门示例，打印问候语并附带最小断言校验。',
          commonAiTraps: ['混用 Python 2 的 print 语句语法'],
          reviewChecklist: ['确认使用 Python 3 print() 函数'],
        },
        debugChallenge: {
          title: '修复未闭合的字符串打印',
          language: 'python',
          buggyCode: 'print("hello")\nprint("world)',
          hint: '检查第二行字符串引号是否闭合。',
          fixedCode: 'print("hello")\nprint("world")',
          explanation: '未闭合的字符串字面量会触发 SyntaxError。',
        },
      }),
      lesson({
        id: 'demo-loops',
        moduleId: 'demo-m01',
        order: 2,
        priority: 'core',
        prerequisites: ['demo-basics'],
        caseIds: ['demo-case-loops'],
        estimatedMinutes: 40,
      }),
      lesson({ id: 'demo-internals', moduleId: 'demo-m01', order: 3, priority: 'advanced', difficulty: 'advanced' }),
      lesson({ id: 'demo-ecosystem', moduleId: 'demo-m02', order: 1, priority: 'ecosystem', prerequisites: ['demo-loops'] }),
    ],
    cases: [makeDemoCase()],
    cheatsheets: [
      {
        id: 'demo-cs-loops',
        subjectId: 'demo',
        order: 1,
        title: '循环',
        description: '高频循环写法。',
        entries: [
          {
            id: 'demo-cs-enumerate',
            title: '带索引遍历',
            layout: 'single',
            variants: [
              {
                id: 'main',
                label: 'enumerate',
                kind: 'neutral',
                language: 'python',
                code: 'for i, x in enumerate(["a", "b"]):\n    print(i, x)',
              },
            ],
            tags: ['循环'],
            priority: 'core',
            relatedLessonIds: ['demo-loops'],
          },
        ],
      },
    ],
    resources: makeDemoResources(),
  };
}

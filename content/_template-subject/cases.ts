import { code, type ICaseStudy } from '@/types';

/**
 * 实战案例。track 为 mvp 的案例出现在两条路线，其 relatedLessonIds 必须全部是最小要求路线的知识点；
 * 知识点在 caseIds 中引用案例时，案例的 relatedLessonIds 也要反向包含该知识点。
 *
 * 起始代码与参考答案都可以在项目根目录用 npx tsx 实际运行，expectedOutput 是参考答案的真实输出。
 */
export const cases: ICaseStudy[] = [
  {
    id: 'tpl-case-resource-fix',
    subjectId: 'template',
    title: '【模板】修正三条不合规的资料条目',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 25,
    businessContext:
      '同事为新学科整理了三条参考资料，提交后 npm run validate 报出三个错误，网站无法构建。你需要逐条读懂报错，在不编造任何链接的前提下，把它们改成合规的资料条目。',
    requirements: [
      '运行起始代码，记下三条资料各自的报错信息',
      '只修改 url、status、searchQuery 与 verification 字段，不改动标题、作者与推荐理由',
      '没有人核对过的视频不得填写具体的视频地址',
      '修改后三条资料都输出“通过”',
    ],
    hints: [
      '第一条只差一个字母：浏览器地址栏里的协议是什么？',
      '搜索页不是资料本身。还没有核对过的视频，应该是哪种状态？',
      '官方规范的地址是确定的，可以直接标为 verified，但要记录核验方式',
    ],
    relatedLessonIds: ['tpl-page-anatomy', 'tpl-resource-rules'],
    techStack: ['TypeScript', 'Zod'],
    starterCode: {
      language: 'typescript',
      filename: 'check-resources.ts',
      code: code`
        import type { IResourceLink } from '@/types';
        import { resourceLinkSchema } from '@/types/schemas';

        const resources: IResourceLink[] = [
          {
            id: 'res-tpl-commonmark-help',
            title: 'Markdown Reference（CommonMark 速查）',
            author: 'CommonMark',
            language: 'en',
            type: 'docs',
            platform: 'website',
            subjectIds: ['template'],
            url: 'http://commonmark.org/help/',
            reason: '一页列出 Markdown 的全部基础语法，写正文时随手查。',
            status: 'verified',
            tags: ['Markdown'],
          },
          {
            id: 'res-tpl-markdown-crash-course',
            title: 'Markdown Crash Course',
            author: 'Traversy Media',
            language: 'en',
            type: 'video',
            platform: 'youtube',
            subjectIds: ['template'],
            url: 'https://www.youtube.com/results?search_query=Traversy+Media+Markdown+Crash+Course',
            reason: '用一个视频的时间过一遍 Markdown 常用语法。',
            status: 'verified',
            tags: ['Markdown'],
          },
          {
            id: 'res-tpl-gfm-spec',
            title: 'GitHub Flavored Markdown Spec',
            author: 'GitHub',
            language: 'en',
            type: 'docs',
            platform: 'website',
            subjectIds: ['template'],
            reason: '表格、任务列表等扩展语法的权威定义。',
            status: 'needs_link',
            tags: ['Markdown', '规范'],
          },
        ];

        // 逐条用资料 Schema 校验，输出每条资料的结果
        for (const resource of resources) {
          const result = resourceLinkSchema.safeParse(resource);
          const verdict = result.success ? '通过' : result.error.issues.map((issue) => issue.message).join('；');
          console.log(resource.id + '：' + verdict);
        }
      `,
    },
    solutionCode: {
      language: 'typescript',
      filename: 'check-resources.ts',
      code: code`
        import type { IResourceLink, IResourceVerification } from '@/types';
        import { resourceLinkSchema } from '@/types/schemas';

        const OFFICIAL: IResourceVerification = { method: 'official_site', checkedAt: '2026-12-14' };

        const resources: IResourceLink[] = [
          {
            id: 'res-tpl-commonmark-help',
            title: 'Markdown Reference（CommonMark 速查）',
            author: 'CommonMark',
            language: 'en',
            type: 'docs',
            platform: 'website',
            subjectIds: ['template'],
            // 1. 链接必须使用 https
            url: 'https://commonmark.org/help/',
            reason: '一页列出 Markdown 的全部基础语法，写正文时随手查。',
            status: 'verified',
            tags: ['Markdown'],
            verification: OFFICIAL,
          },
          {
            id: 'res-tpl-markdown-crash-course',
            title: 'Markdown Crash Course',
            author: 'Traversy Media',
            language: 'en',
            type: 'video',
            platform: 'youtube',
            subjectIds: ['template'],
            // 2. 没有人核对过具体是哪一个视频：改为 needs_link + 精确搜索词，不填 url
            searchQuery: 'Traversy Media Markdown Crash Course',
            reason: '用一个视频的时间过一遍 Markdown 常用语法。',
            status: 'needs_link',
            tags: ['Markdown'],
          },
          {
            id: 'res-tpl-gfm-spec',
            title: 'GitHub Flavored Markdown Spec',
            author: 'GitHub',
            language: 'en',
            type: 'docs',
            platform: 'website',
            subjectIds: ['template'],
            // 3. 官方规范的地址是确定的：标为 verified 并记录核验方式
            url: 'https://github.github.com/gfm/',
            reason: '表格、任务列表等扩展语法的权威定义。',
            status: 'verified',
            tags: ['Markdown', '规范'],
            verification: OFFICIAL,
          },
        ];

        // 逐条用资料 Schema 校验，输出每条资料的结果
        for (const resource of resources) {
          const result = resourceLinkSchema.safeParse(resource);
          const verdict = result.success ? '通过' : result.error.issues.map((issue) => issue.message).join('；');
          console.log(resource.id + '：' + verdict);
        }
      `,
    },
    expectedOutput: {
      status: 'success',
      stdout: 'res-tpl-commonmark-help：通过\nres-tpl-markdown-crash-course：通过\nres-tpl-gfm-spec：通过\n',
    },
    dirtyDataScenarios: [
      {
        name: '把平台搜索结果页当成已核验直链',
        description: 'status 写成 verified，但 url 指向 YouTube 或 B 站搜索结果页。',
        expectedBehavior: 'Schema 直接拦截报错，要求改为 needs_link 并填写精确 searchQuery。',
      },
      {
        name: 'needs_link 却夹带未核验的视频直链',
        description: 'status 为 needs_link，但 url 填入了未经人工核对的具体视频地址。',
        expectedBehavior: 'Schema 拒绝未核验直链，仅允许留空 url 或填写平台标准搜索页。',
      },
    ],
    evaluationMetrics: [
      {
        metric: 'Schema 校验通过率',
        baseline: '0 / 3 条通过',
        target: '3 / 3 条全部通过（0 错误）',
      },
      {
        metric: '未核验直链残留数',
        baseline: '2 条违规链接',
        target: '0 条伪造或未核验直链',
      },
    ],
    reviewNotes: [
      'verified 表示“有人确认过这个链接就是这份资料”，因此必须是 https 直链，并且不能是搜索页。',
      '具体某一集视频在核对之前写成 needs_link：卡片照样可以使用，按钮会打开平台搜索页，以后核对过再回填直链。',
      '官方主页与官方文档可以直接标为 verified，用 verification 记录核验方式与日期，便于日后复查。',
    ],
    tags: ['资料', '防幻觉', '校验'],
  },
];

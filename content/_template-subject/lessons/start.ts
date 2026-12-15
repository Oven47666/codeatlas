import { code, type ILesson } from '@/types';

/**
 * 入门模块（track: 'mvp'）的知识点。priority 为 core 的知识点同时出现在最小要求路线与全知识路线。
 *
 * 这两个知识点演示了全部字段的写法，并且本身就是“怎样编写本学科内容”的说明：
 * 生成新学科后打开网站，就能对照页面效果逐项替换成真实内容。
 */
export const startLessons: ILesson[] = [
  {
    id: 'tpl-page-anatomy',
    slug: 'page-anatomy',
    subjectId: 'template',
    moduleId: 'tpl-mod-start',
    order: 1,
    title: '【模板】知识页由哪些部分组成',
    summary: '对照这一页认识知识页的各个区块，以及它们分别来自内容目录里的哪个字段。',
    keyTakeaway:
      '知识页的结构由引擎统一渲染：作者只需要填写结构化数据、撰写 Markdown 正文，不需要修改任何页面组件。',
    // 学前导读：先打个比方（类比在前、专业说法在后），再列开课生词与学习深度。
    plainIntro: {
      analogy:
        '【模板】知识页像一份填空式的菜谱卡：卡片的版式是印好的，作者只往“食材”“步骤”“小贴士”这些格子里填内容，不需要自己画表格。',
      definition:
        '知识页由引擎按 ILesson 的字段统一渲染：结构化字段决定页头、代码区、避坑与自检等区块，Markdown 正文只负责“图文讲解”这一块。',
    },
    keyTerms: ['tpl-term-structured-data', 'tpl-term-validate'],
    depthGuide: [
      { topic: '每个区块对应哪个字段', depth: 'master', note: '这是编写内容的基本功，后面每一课都会用到' },
      { topic: 'code 标签的去缩进规则', depth: 'understand', note: '知道它会去掉公共缩进即可' },
      { topic: '各字段的数量上下限', depth: 'lookup', note: '写错时 npm run validate 会给出提示' },
      { topic: '把草稿整理成 ILesson 对象', depth: 'delegate', note: '让 AI 起草，你逐项核对字段与真实输出' },
    ],
    // 知识关联：buildsOn 写“它建立在哪些旧知识上”，usedIn 写“以后会用在哪里”（可链接到知识点或案例）。
    connections: {
      buildsOn: [],
      usedIn: [
        { scenario: '编写资料条目时，同样按字段填写，并遵守防幻觉规则', lessonId: 'tpl-resource-rules' },
        { scenario: '阶段综合实战中修好一组不合格的资料条目', caseId: 'tpl-case-resource-fix' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 15,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['内容编写', '知识页', 'Markdown'],
    prerequisites: [],
    contentStatus: 'published',
    contentPath: 'template/articles/tpl-page-anatomy.md',
    codeSnippets: [
      {
        id: 'tpl-code-tag',
        title: '用 code 标签书写多行代码',
        description: '内容文件中的代码都用 code 标签书写：保留换行，自动去掉公共缩进，反斜杠原样保留。',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'code-tag-demo.ts',
            kind: 'neutral',
            language: 'typescript',
            filename: 'code-tag-demo.ts',
            highlightLines: [4, 12],
            // 这段代码本身含有反引号，无法放进 code 标签，因此逐行拼接。
            code: [
              "import { code } from '@/types';",
              '',
              '// 内容文件里的代码可以跟随 TypeScript 缩进书写，code 标签会去掉公共缩进与首尾空行',
              'const query = code`',
              '  SELECT city, COUNT(*) AS orders',
              '  FROM orders',
              '  GROUP BY city;',
              '`;',
              'console.log(query);',
              '',
              '// 反斜杠原样保留，正则表达式与 Windows 路径不需要双写',
              'console.log(code`\\d+\\.\\d+`);',
            ].join('\n'),
            explanation:
              '前三行输出说明公共缩进与首尾空行已经去掉；最后一行说明反斜杠没有被当成转义字符。在项目根目录用 npx tsx 运行这个文件即可得到同样的输出。',
            preset: {
              status: 'success',
              stdout: 'SELECT city, COUNT(*) AS orders\nFROM orders\nGROUP BY city;\n\\d+\\.\\d+\n',
            },
          },
        ],
        tags: ['code 标签', '代码示例'],
      },
      {
        id: 'tpl-multiline-code',
        title: '在内容文件中书写多行代码',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '转义换行',
            kind: 'bad',
            language: 'typescript',
            code: code`
              const snippet: ICodeVariant = {
                id: 'main',
                label: '按城市统计订单数',
                kind: 'neutral',
                language: 'sql',
                code: 'SELECT city, COUNT(*) AS orders\nFROM orders\nGROUP BY city;',
              };
            `,
            explanation: '代码被挤成一行，看不出缩进与换行；代码一长就很难修改，引号和反斜杠还要再转义一次。',
          },
          {
            id: 'good',
            label: 'code 标签',
            kind: 'good',
            language: 'typescript',
            // 这段代码本身含有反引号，无法放进 code 标签，因此逐行拼接。
            code: [
              'const snippet: ICodeVariant = {',
              "  id: 'main',",
              "  label: '按城市统计订单数',",
              "  kind: 'neutral',",
              "  language: 'sql',",
              '  code: code`',
              '    SELECT city, COUNT(*) AS orders',
              '    FROM orders',
              '    GROUP BY city;',
              '  `,',
              '};',
            ].join('\n'),
            explanation: '代码保留原有的换行与缩进，和页面上显示的样子一致；code 标签会去掉公共缩进，不需要顶格书写。',
          },
        ],
        tags: ['code 标签', '最佳实践'],
      },
      {
        id: 'tpl-track-membership',
        title: '知识点属于哪条路线',
        description: '路线归属由模块的 track 与知识点的 priority 共同决定，作者不需要单独维护两份目录。',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'track-rules.ts',
            kind: 'neutral',
            language: 'typescript',
            filename: 'track-rules.ts',
            code: code`
              type TrackId = 'mvp' | 'full';
              type Priority = 'core' | 'advanced' | 'ecosystem';

              // 与引擎 src/core/tracks.ts 的规则一致
              function tracksOf(moduleTrack: TrackId, priority: Priority): TrackId[] {
                return moduleTrack === 'mvp' && priority === 'core' ? ['mvp', 'full'] : ['full'];
              }

              console.log(tracksOf('mvp', 'core'));
              console.log(tracksOf('mvp', 'advanced'));
              console.log(tracksOf('full', 'core'));
            `,
            explanation:
              '只有“mvp 模块中的 core 知识点”进入最小要求路线；其余知识点只出现在全知识路线。同一个知识点在两条路线中共用一份学习进度。',
            // 代码逐行解析：每一行有效代码都要说明“为什么存在、删掉会怎样”（空行、整行注释、单独的右括号可以跳过）。
            lineNotes: [
              {
                line: 1,
                endLine: 2,
                why: '先列出路线与级别的全部取值，函数参数只能传这几个值，拼错时编辑器会立刻标红。',
                ifRemoved: '下面的函数签名找不到 TrackId 与 Priority，类型检查直接报错。',
              },
              {
                line: 5,
                why: '函数接收模块所在路线与知识点级别，返回这个知识点出现在哪些路线中。',
                ifRemoved: '没有函数，下面三次调用都无处可去。',
              },
              {
                line: 6,
                why: '只有“mvp 模块 + core 级别”同时成立时才进入两条路线，其余情况只进入全知识路线。',
                ifRemoved: '函数没有返回值，三次输出都会变成 undefined。',
              },
              {
                line: 9,
                endLine: 11,
                why: '用三组典型输入验证规则：只有第一组进入最小要求路线。',
                ifRemoved: '规则不会被执行，运行后什么也看不到，也就无法确认规则写对了。',
              },
            ],
            preset: {
              status: 'success',
              stdout: "[ 'mvp', 'full' ]\n[ 'full' ]\n[ 'full' ]\n",
            },
          },
        ],
        tags: ['双轨', '最小要求', '全知识'],
      },
    ],
    videos: [{ resourceId: 'res-tpl-markdown-crash-course' }],
    references: [
      { resourceId: 'res-tpl-commonmark-help', focus: '写正文时随手查基础语法' },
      { resourceId: 'res-tpl-gfm-spec', focus: 'Tables (extension) 一节：表格语法' },
    ],
    caseIds: ['tpl-case-resource-fix'],
    pitfalls: [
      {
        title: '写好了正文，页面上却不显示',
        description:
          '知识点的 contentStatus 仍是 planned，或者 contentPath 与 articles 目录中的文件名不一致，网站就不会加载这篇正文。',
        fix: '发布正文时把 contentStatus 改为 published，并把 contentPath 写成“学科 ID/articles/文件名.md”；路径写错时 npm run validate 会报告找不到的文件。',
      },
      {
        title: '预设输出是手写的“期望结果”',
        description: '凭印象写出的 preset 常常和真实输出差一个空格、一个换行或一位小数，学习者照着运行时会以为自己做错了。',
        fix: '在本机实际运行代码，把输出原样复制进 preset（包括末尾的换行）；报错示例的 stderr 同样使用真实的报错信息。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请按 CodeAtlas 的 ILesson 结构编写一个入门知识点：包含 keyTakeaway、1 组 bad/good 对照代码片段（附真实运行 preset）、2 条 pitfalls 与 3 条 checklist；外部视频一律标为 needs_link 并提供“作者 + 主题”的精确 searchQuery，禁止编造视频链接。',
      commonAiTraps: [
        'AI 常把未核验的具体视频直链标为 verified，或编造看似合理的视频编号',
        'AI 常在代码片段中留下半截省略注释而不写完整实现，触发反偷懒校验失败',
      ],
      reviewChecklist: [
        '核对 contentStatus 与 contentPath 是否配对一致',
        '本机运行全部示例代码，确认 preset 与真实输出逐字一致',
        '运行 npm run validate 确认 0 个错误',
      ],
    },
    debugChallenge: {
      title: '【模板】找出导致内容校验失败的两处契约问题',
      language: 'typescript',
      buggyCode: code`
        const lessonDraft = {
          contentStatus: 'planned',
          contentPath: 'demo/articles/demo-intro.md',
          checklist: [{ id: 'only-one', text: '只有一条自检项' }],
        };
      `,
      hint: '检查 planned 状态是否允许携带 contentPath，以及 checklist 的最少条数限制。',
      fixedCode: code`
        const lessonDraft = {
          contentStatus: 'published',
          contentPath: 'demo/articles/demo-intro.md',
          checklist: [
            { id: 'can-explain', text: '能解释核心概念' },
            { id: 'can-verify', text: '能独立通过校验' },
          ],
        };
      `,
      explanation:
        'planned 知识点不得提前填写悬空的 contentPath（发布正文时再改为 published 并填写路径）；同时每篇知识点的 checklist 必须保持在 2-3 条之间。',
    },
    checklist: [
      { id: 'can-map-sections', text: '能说出知识页上每个区块来自内容文件中的哪个字段' },
      { id: 'can-publish-article', text: '能把一个 planned 知识点发布为带正文的知识点' },
      { id: 'can-pass-validate', text: '修改内容后能让 npm run validate 报告 0 个错误' },
    ],
  },
  {
    id: 'tpl-resource-rules',
    slug: 'resource-rules',
    subjectId: 'template',
    moduleId: 'tpl-mod-start',
    order: 2,
    title: '【模板】资料条目与防幻觉规则',
    summary: '学会判断一条资料该标为 verified 还是 needs_link，并写出便于回填的精确搜索词。',
    keyTakeaway:
      '只有官方主页、官方文档或人工逐条核对过的链接才能标为 verified；具体某一集视频在核对之前一律写成 needs_link 加精确搜索词。',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    priority: 'core',
    tags: ['资料', '防幻觉', 'needs_link'],
    prerequisites: ['tpl-page-anatomy'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'tpl-resource-status',
        title: '还没有核对过的视频',
        description: '卡片上的“打开”按钮由 status 决定：verified 打开 url，needs_link 打开平台搜索页。',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '把搜索页标成 verified',
            kind: 'bad',
            language: 'typescript',
            code: code`
              const video: IResourceLink = {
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
              };
            `,
            explanation:
              '校验会报错：“url 是搜索页而非资料本身，请改为 needs_link 并提供 searchQuery”。搜索页不是资料本身，标成 verified 等于声称已经核对过。',
          },
          {
            id: 'good',
            label: 'needs_link 加搜索词',
            kind: 'good',
            language: 'typescript',
            code: code`
              const video: IResourceLink = {
                id: 'res-tpl-markdown-crash-course',
                title: 'Markdown Crash Course',
                author: 'Traversy Media',
                language: 'en',
                type: 'video',
                platform: 'youtube',
                subjectIds: ['template'],
                searchQuery: 'Traversy Media Markdown Crash Course',
                reason: '用一个视频的时间过一遍 Markdown 常用语法。',
                status: 'needs_link',
                tags: ['Markdown'],
              };
            `,
            explanation:
              '卡片按钮会打开 YouTube 搜索页。有人打开核对过具体视频之后，再改为 verified，填入视频地址并加上 verification: { method: \'manual_review\', checkedAt }。',
          },
        ],
        tags: ['资料', 'needs_link'],
      },
    ],
    videos: [],
    references: [{ resourceId: 'res-tpl-zod-docs' }],
    caseIds: ['tpl-case-resource-fix'],
    pitfalls: [
      {
        title: '凭印象填写视频地址',
        description: '视频编号、BV 号或频道地址错一个字符，就会打开别的视频或者根本打不开，而且这种错误校验发现不了。',
        fix: '没有逐条打开核对过的视频一律写成 needs_link，只提供精确的 searchQuery；核对之后再改为 verified 并记录 manual_review。',
      },
      {
        title: '搜索词太宽泛',
        description: '只写主题（例如“Markdown 教程”）时，搜索结果有成百上千条，后续回填时无法确定原本推荐的是哪一个。',
        fix: '搜索词写成“作者 + 主题 + 集数或章节”；搜索词不含作者名时，npm run validate 会给出警告。',
      },
    ],
    checklist: [
      { id: 'can-choose-status', text: '能判断一条资料应该标为 verified 还是 needs_link' },
      { id: 'can-write-query', text: '能写出包含作者与主题的精确搜索词' },
      { id: 'can-fix-errors', text: '能根据校验报错修正不合规的资料条目' },
    ],
  },
];

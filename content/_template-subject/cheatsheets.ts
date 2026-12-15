import { code, type ICheatsheetSection } from '@/types';

/**
 * 速查表：按场景分组，order 在学科内唯一。
 * priority 为 core 的条目出现在两条路线，advanced / ecosystem 条目只出现在全知识路线。
 */
export const cheatsheets: ICheatsheetSection[] = [
  {
    id: 'tpl-cs-authoring',
    subjectId: 'template',
    order: 1,
    title: '【模板】内容编写速查',
    description: '编写正文、站内链接与资料条目时最常查的写法。',
    entries: [
      {
        id: 'tpl-cs-directives',
        title: '正文中的提示、注意与深入原理',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'Markdown',
            kind: 'neutral',
            language: 'markdown',
            code: code`
              :::tip{title="提示标题"}
              提示框里可以写列表、代码与链接。
              :::

              :::warning{title="注意"}
              需要特别提醒学习者的坑。
              :::

              :::deep-dive{title="深入原理"}
              进阶原理：最小要求路线默认折叠，全知识路线默认展开。
              :::
            `,
            explanation: '指令以 ::: 开头、单独一行 ::: 结束；只有这三种指令会被渲染为组件，写错名称时 npm run validate 会报错。',
          },
        ],
        tags: ['正文', '指令'],
        priority: 'core',
        relatedLessonIds: ['tpl-page-anatomy'],
      },
      {
        id: 'tpl-cs-internal-links',
        title: '站内链接写法',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'Markdown',
            kind: 'neutral',
            language: 'markdown',
            code: code`
              [同学科的另一个知识点](/learn/template/resource-rules)
              [其他知识点页面内的代码示例](/learn/template/page-anatomy#snippet-tpl-code-tag)
              [当前页面内的代码示例](#snippet-tpl-code-tag)
              [实战案例](/projects/tpl-case-resource-fix)
              [速查条目](/cheatsheets#cs-tpl-cs-directives)
              [资源中心的资料卡片](/resources#res-res-tpl-zod-docs)
            `,
            explanation: '站内链接一律以 / 开头，不写域名和 #/，部署到任何路径下都能正常跳转；npm run validate 会逐条检查目标是否存在。',
          },
        ],
        tags: ['正文', '链接'],
        priority: 'core',
        relatedLessonIds: ['tpl-page-anatomy'],
      },
      {
        id: 'tpl-cs-validate-commands',
        title: '校验与生成学科的命令',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '终端',
            kind: 'neutral',
            language: 'bash',
            code: code`
              # 校验全部内容；npm run build 会先执行它
              npm run validate

              # 警告也视为失败，CI 中使用
              npm run validate -- --strict

              # 用模板生成一个新学科
              npm run new:subject -- --id git --name Git --icon GitBranch --language bash
            `,
          },
        ],
        tags: ['校验', '脚手架'],
        priority: 'core',
        relatedLessonIds: ['tpl-page-anatomy'],
      },
      {
        id: 'tpl-cs-resource-status',
        title: '资料状态怎么选',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '对照表',
            kind: 'neutral',
            language: 'text',
            code: code`
              官方主页、官方文档            → verified + url + verification.method = 'official_site'
              人工逐条核对过的具体视频      → verified + url + verification.method = 'manual_review'
              还没有核对过的视频、单篇文章  → needs_link + searchQuery（作者 + 主题 + 集数或章节），不填 url
            `,
          },
        ],
        tags: ['资料', '防幻觉'],
        priority: 'advanced',
        relatedLessonIds: ['tpl-resource-rules'],
      },
    ],
  },
];

import { code, type ILesson } from '@/types';

/** 进阶模块（track: 'full'）的知识点：无论 priority 是什么，都只出现在全知识路线。 */
export const deepLessons: ILesson[] = [
  {
    id: 'tpl-icons-languages',
    slug: 'icons-languages',
    subjectId: 'template',
    moduleId: 'tpl-mod-deep',
    order: 1,
    title: '【模板】学科图标与代码高亮语言',
    summary: '为学科选择已注册的图标与默认代码语言，并了解需要扩展时应该改哪个文件。',
    keyTakeaway:
      '图标与代码语言都是引擎级注册表：从已注册的名称中选择即可；确实需要新图标时，只在 subject-icons.ts 中追加一行，不涉及任何页面组件。',
    difficulty: 'intermediate',
    estimatedMinutes: 10,
    priority: 'advanced',
    tags: ['图标', '代码高亮', '配置'],
    prerequisites: ['tpl-page-anatomy'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'tpl-registry-check',
        title: '确认图标与语言已经注册',
        description: '在项目根目录用 npx tsx 运行，确认打算使用的图标名与代码语言都在注册表中。',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'check-registry.ts',
            kind: 'neutral',
            language: 'typescript',
            filename: 'check-registry.ts',
            code: code`
              import { SUBJECT_ICON_NAMES } from '@/components/ui/subject-icons';
              import { CODE_LANGUAGES } from '@/types';

              // 学科卡片、目录与路线页使用的图标
              console.log(SUBJECT_ICON_NAMES.includes('GitBranch'));

              // 学科的默认代码语言（subject.primaryLanguage）与代码示例的 language
              console.log((CODE_LANGUAGES as readonly string[]).includes('bash'));
            `,
            explanation:
              '两行都输出 true，说明 GitBranch 图标与 bash 语言都可以直接使用。输出 false 的图标名会在页面上显示为默认的 BookOpen 图标。',
            preset: { status: 'success', stdout: 'true\ntrue\n' },
          },
        ],
        tags: ['图标', '代码语言'],
      },
    ],
    videos: [],
    references: [
      { resourceId: 'res-tpl-lucide-icons', focus: '挑选图标；页面上的名称转换为 PascalCase 后即为图标名' },
      { resourceId: 'res-tpl-shiki-languages', focus: '高亮引擎支持的语言列表' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '图标名写错时页面不会报错',
        description: '未注册的图标名不会让页面出错，只会显示默认的 BookOpen 图标，很容易注意不到。',
        fix: '从已注册的图标中选择；npm run validate 会对未注册的图标名给出警告。确实需要新图标时，在 src/components/ui/subject-icons.ts 中导入并登记一次。',
      },
      {
        title: '代码示例的 language 写成缩写',
        description:
          '正文 Markdown 的代码块可以写 py、ts、sh 等常见缩写，但 codeSnippets 中的 language 字段只接受完整的语言名，写成缩写会让校验失败。',
        fix: '对照 src/types/common.ts 中的 CODE_LANGUAGES 填写 python、typescript、bash 等完整名称。',
      },
    ],
    checklist: [
      { id: 'can-pick-icon', text: '能为学科挑选一个已注册的图标' },
      { id: 'can-pick-language', text: '能确认学科使用的代码语言在支持列表中' },
    ],
  },
];

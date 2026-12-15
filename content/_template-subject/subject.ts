import type { IModule, ISubject } from '@/types';

/**
 * 学科元信息。id 必须与 content/ 下的目录名相同；icon 必须是 src/components/ui/subject-icons.ts 中
 * 注册过的图标名。带“【模板】”标记的文本是模板示例，全部替换为本学科的真实内容后，
 * npm run validate 中的模板警告就会消失。
 */
export const subject: ISubject = {
  id: 'template',
  name: '模板学科',
  icon: 'BookOpen',
  description: '【模板】用一两句话介绍这个学科：学完能做什么、适合谁。首页卡片和学科路线页顶部会显示这段文字。',
  supportedTracks: ['mvp', 'full'],
  version: '0.1.0',
  recommendedPrereqSubjects: [],
  order: 99,
  primaryLanguage: 'typescript',
  trackGoals: {
    mvp: '【模板】学完最小要求路线后，学习者能独立完成的一件具体工作。',
    full: '【模板】在最小要求路线之上，还要掌握的原理、工程实践与第三方工具。',
  },
};

/**
 * 模块编排：track 为 mvp 的模块出现在两条路线（其中 priority 为 core 的知识点构成最小要求路线），
 * track 为 full 的模块只出现在全知识路线。order 在学科内唯一，决定目录顺序。
 */
export const modules: IModule[] = [
  {
    id: 'tpl-mod-start',
    subjectId: 'template',
    order: 1,
    title: '【模板】入门模块',
    summary: '最小要求路线的第一个模块：认识知识页的结构，学会编写资料条目。',
    track: 'mvp',
    outcomes: ['能说出知识页每个区块来自哪个字段', '能写出符合防幻觉规则的资料条目'],
    // 阶段综合实战：学完这个阶段后独立完成的小项目，必须是本学科的 mvp 案例，一个案例只对应一个阶段。
    capstoneCaseId: 'tpl-case-resource-fix',
  },
  {
    id: 'tpl-mod-deep',
    subjectId: 'template',
    order: 2,
    title: '【模板】进阶模块',
    summary: '只在全知识路线出现的模块：学科图标、代码语言等引擎级配置。',
    track: 'full',
    outcomes: ['能为学科选择已注册的图标与代码高亮语言'],
  },
];

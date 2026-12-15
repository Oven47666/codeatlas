import { defineSubjectPackage } from '@/types';
import { cases } from './cases';
import { cheatsheets } from './cheatsheets';
import { glossary } from './glossary';
import { deepLessons } from './lessons/deep';
import { startLessons } from './lessons/start';
import { resources } from './resources';
import { modules, subject } from './subject';

/**
 * 学科模板：以 _ 开头的目录不会被网站与 npm run validate 注册。
 *
 * 不要直接复制这个目录，使用脚手架生成新学科：
 *   npm run new:subject -- --id git --name Git --icon GitBranch --language bash
 * 脚手架会改写模板中的学科 ID 与 ID 前缀，替换掉这段说明，并在生成后立即校验。
 * 详细步骤见项目根目录的 HOW_TO_ADD_SUBJECT.md。
 */
export default defineSubjectPackage({
  subject,
  modules,
  lessons: [...startLessons, ...deepLessons],
  cases,
  cheatsheets,
  resources,
  glossary,
});

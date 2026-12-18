import { withLectures } from '../lecture-links';
import { defineSubjectPackage } from '@/types';
import { cases } from './cases';
import { cheatsheets } from './cheatsheets';
import { glossary } from './glossary';
import { aggregateLessons } from './lessons/aggregate';
import { analyticsLessons } from './lessons/analytics';
import { internalsLessons } from './lessons/internals';
import { joinLessons } from './lessons/join';
import { modelingLessons } from './lessons/modeling';
import { modernSqlLessons } from './lessons/modern-sql';
import { modifyLessons } from './lessons/modify';
import { pythonLessons } from './lessons/python';
import { queryLessons } from './lessons/query';
import { relationalLessons } from './lessons/relational';
import { resources } from './resources';
import { modules, subject } from './subject';

/** SQL 学科内容包：放在 content/ 下即被引擎自动注册，无需修改任何页面代码。 */
export default defineSubjectPackage({
  subject,
  modules,
  ...withLectures([
    ...relationalLessons,
    ...queryLessons,
    ...aggregateLessons,
    ...joinLessons,
    ...modifyLessons,
    ...analyticsLessons,
    ...modelingLessons,
    ...internalsLessons,
    ...pythonLessons,
    ...modernSqlLessons,
  ], resources),
  cases,
  cheatsheets,
  glossary,
});

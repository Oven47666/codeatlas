import { withLectures } from '../lecture-links';
import { defineSubjectPackage } from '@/types';
import { cases } from './cases';
import { cheatsheets } from './cheatsheets';
import { glossary } from './glossary';
import { advancedLessons } from './lessons/advanced';
import { aiEngineeringLessons } from './lessons/ai-engineering';
import { basicsLessons } from './lessons/basics';
import { collectionsLessons } from './lessons/collections';
import { dataLessons } from './lessons/data';
import { engineeringLessons } from './lessons/engineering';
import { filesLessons } from './lessons/files';
import { functionsLessons } from './lessons/functions';
import { networkLessons } from './lessons/network';
import { oopLessons } from './lessons/oop';
import { setupLessons } from './lessons/setup';
import { webLessons } from './lessons/web';
import { resources } from './resources';
import { modules, subject } from './subject';

/** Python 学科内容包：放在 content/ 下即被引擎自动注册，无需修改任何页面代码。 */
export default defineSubjectPackage({
  subject,
  modules,
  ...withLectures([
    ...setupLessons,
    ...basicsLessons,
    ...collectionsLessons,
    ...functionsLessons,
    ...filesLessons,
    ...oopLessons,
    ...networkLessons,
    ...dataLessons,
    ...advancedLessons,
    ...engineeringLessons,
    ...webLessons,
    ...aiEngineeringLessons,
  ], resources),
  cases,
  cheatsheets,
  glossary,
});

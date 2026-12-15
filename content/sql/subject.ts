import type { IModule, ISubject } from '@/types';

export const subject: ISubject = {
  id: 'sql',
  name: 'SQL',
  icon: 'Database',
  description: '从关系模型、单表查询到窗口函数与数据库原理，兼顾 MySQL、PostgreSQL、SQLite 三种主流方言。',
  supportedTracks: ['mvp', 'full'],
  version: '1.0.0',
  recommendedPrereqSubjects: [],
  order: 2,
  primaryLanguage: 'sql',
  trackGoals: {
    mvp: '能读懂表结构，独立写出筛选、分组统计、多表关联与增删改语句，满足日常取数需求。',
    full: '掌握子查询、CTE、窗口函数与事务、索引原理，能分析执行计划，并在 Python 中安全地访问数据库。',
  },
};

/**
 * 模块编排：前 5 个模块是最小要求路线（mvp），其中的 advanced 知识点只在全知识轨道出现；
 * 后 4 个模块只属于全知识轨道。
 */
export const modules: IModule[] = [
  {
    id: 'sql-mod-relational',
    subjectId: 'sql',
    order: 1,
    title: '关系模型与练习环境',
    summary: '表、行、列、主键与外键：先理解数据是怎样组织的，再搭好练习环境、认识常用数据类型。',
    track: 'mvp',
    outcomes: ['能看懂表之间的关系并指出主键与外键', '能在本机运行 SQL 并加载示例数据'],
  },
  {
    id: 'sql-mod-query',
    subjectId: 'sql',
    order: 2,
    title: '单表查询',
    summary: 'SELECT、WHERE、ORDER BY、LIMIT，再加上条件表达式与常用函数：覆盖大部分单表取数需求。',
    track: 'mvp',
    outcomes: ['能写出带筛选、排序与分页的查询', '能用 CASE 与内置函数加工查询结果'],
  },
  {
    id: 'sql-mod-aggregate',
    subjectId: 'sql',
    order: 3,
    title: '聚合与分组',
    summary: '聚合函数把多行汇总成一个值，GROUP BY 按维度分组，HAVING 筛选分组结果。',
    track: 'mvp',
    outcomes: ['能正确使用 COUNT、SUM、AVG 并处理 NULL', '能按维度分组统计并筛选分组结果'],
  },
  {
    id: 'sql-mod-join',
    subjectId: 'sql',
    order: 4,
    title: '多表连接',
    summary: '用 INNER JOIN 与 LEFT JOIN 把分散在多张表中的数据关联起来，并识别连接导致的行数放大。',
    track: 'mvp',
    outcomes: ['能根据需求选择内连接或左连接', '能找出“没有对应记录”的数据'],
  },
  {
    id: 'sql-mod-modify',
    subjectId: 'sql',
    order: 5,
    title: '建表与数据修改',
    summary: '用 DDL 建表并声明约束，用 INSERT、UPDATE、DELETE 安全地修改数据。',
    track: 'mvp',
    outcomes: ['能写出带主键、外键与检查约束的建表语句', '能在修改数据前先验证影响范围'],
  },
  {
    id: 'sql-mod-analytics',
    subjectId: 'sql',
    order: 6,
    title: '复杂查询',
    summary: '子查询、CTE、窗口函数（排名、前后行、滑动窗口）与集合运算：应对多步骤的分析需求。',
    track: 'full',
    outcomes: ['能用 CTE 拆解复杂查询', '能用窗口函数完成组内排名、环比与移动平均'],
  },
  {
    id: 'sql-mod-modeling',
    subjectId: 'sql',
    order: 7,
    title: '数据建模',
    summary: '范式、ER 图与视图：设计出不冗余、易维护、便于查询的表结构。',
    track: 'full',
    outcomes: ['能把业务需求整理为 ER 图并落地为表结构', '能判断何时遵循范式、何时适度冗余'],
  },
  {
    id: 'sql-mod-internals',
    subjectId: 'sql',
    order: 8,
    title: '事务、索引与性能',
    summary: '事务与 ACID、隔离级别与锁、B+Tree 索引、执行计划与慢查询调优。',
    track: 'full',
    outcomes: ['能解释隔离级别与常见并发问题', '能读懂执行计划并为慢查询设计索引'],
  },
  {
    id: 'sql-mod-python',
    subjectId: 'sql',
    order: 9,
    title: '多库差异与 Python 联动',
    summary: 'MySQL、PostgreSQL、SQLite 的常用语法差异，以及在 Python 中用 sqlite3、SQLAlchemy 与 pandas 访问数据库。',
    track: 'full',
    outcomes: ['能把常见语句在三种数据库之间相互改写', '能在 Python 中安全地执行参数化查询并处理结果'],
  },
];

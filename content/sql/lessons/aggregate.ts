import { code, type ILesson } from '@/types';

/** 本模块与单表查询模块共用 orders 示例数据（见 datasets.ts 的 ORDERS_SAMPLE_SQL）。 */
export const aggregateLessons: ILesson[] = [
  {
    id: 'sql-aggregate-functions',
    slug: 'aggregate-functions',
    subjectId: 'sql',
    moduleId: 'sql-mod-aggregate',
    order: 1,
    title: '聚合函数：COUNT、SUM、AVG、MIN、MAX',
    summary: '聚合函数把多行数据汇总为一个值。重点掌握 COUNT 的三种写法，以及聚合函数遇到 NULL 和空结果集时的行为。',
    keyTakeaway: '除 COUNT(*) 外，聚合函数都会忽略 NULL；对空结果集求 SUM 得到的是 NULL 而不是 0，需要用 COALESCE 兜底。',
    difficulty: 'beginner',
    estimatedMinutes: 25,
    priority: 'core',
    tags: ['聚合函数', 'COUNT', 'SUM', 'AVG', 'NULL'],
    prerequisites: ['sql-select-basics'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-agg-overview',
        title: '已支付订单的整体指标',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'paid_overview.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT COUNT(*)              AS order_count,
                     COUNT(DISTINCT city)  AS city_count,
                     SUM(amount)           AS total_amount,
                     ROUND(AVG(amount), 2) AS avg_amount,
                     MIN(amount)           AS min_amount,
                     MAX(amount)           AS max_amount
              FROM orders
              WHERE status = 'paid';
            `,
            explanation: '没有 GROUP BY 时，整个结果集就是一组，聚合后只返回一行。5 笔已支付订单分布在 4 个城市（北京有 2 笔）。',
            preset: {
              status: 'success',
              table: {
                columns: ['order_count', 'city_count', 'total_amount', 'avg_amount', 'min_amount', 'max_amount'],
                rows: [[5, 4, '734.40', '146.88', '85.50', '230.00']],
              },
            },
          },
        ],
        tags: ['COUNT DISTINCT', 'AVG'],
      },
      {
        id: 'sql-agg-null',
        title: '聚合函数如何对待 NULL',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'survey.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              CREATE TABLE survey (user_id INTEGER, score INTEGER);
              INSERT INTO survey (user_id, score) VALUES (1, 5), (2, NULL), (3, 3), (4, NULL);

              SELECT COUNT(*)                               AS all_rows,
                     COUNT(score)                           AS answered,
                     ROUND(AVG(score), 2)                   AS avg_answered,
                     ROUND(SUM(score) * 1.0 / COUNT(*), 2)  AS avg_all_users
              FROM survey;
            `,
            explanation: 'COUNT(score) 与 AVG(score) 都跳过了两个未作答的 NULL，所以平均分是 (5 + 3) / 2 = 4；如果业务上要把未作答视为 0 分，就得自己用总分除以总人数。',
            preset: {
              status: 'success',
              table: {
                columns: ['all_rows', 'answered', 'avg_answered', 'avg_all_users'],
                rows: [[4, 2, '4.00', '2.00']],
              },
            },
          },
        ],
        tags: ['NULL', 'COUNT'],
      },
      {
        id: 'sql-agg-empty',
        title: '空结果集上的聚合',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'empty_set.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT COUNT(*)                 AS order_count,
                     SUM(amount)              AS total_amount,
                     COALESCE(SUM(amount), 0) AS total_or_zero
              FROM orders
              WHERE city = '广州';
            `,
            explanation: '没有任何行满足条件时，COUNT 返回 0，SUM 却返回 NULL。报表和程序里直接拿 NULL 做加法会把结果也变成 NULL，所以要用 COALESCE 转为 0。',
            preset: {
              status: 'success',
              table: { columns: ['order_count', 'total_amount', 'total_or_zero'], rows: [[0, null, 0]] },
            },
          },
        ],
        tags: ['SUM', 'COALESCE'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-heima-mysql', focus: '基础篇 DQL 聚合函数' }],
    references: [
      { resourceId: 'res-sqlbolt', focus: 'SQL Lesson 10：Queries with aggregates (Pt. 1)' },
      { resourceId: 'res-pg-docs', focus: '9.21 节 Aggregate Functions' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '把 SUM 的 NULL 结果直接参与计算',
        description: '某天没有订单时 SUM(amount) 返回 NULL，“本日销售额 + 昨日销售额”的结果也随之变成 NULL。',
        fix: '对可能为空的聚合结果使用 COALESCE(SUM(amount), 0)。',
      },
      {
        title: '用 AVG 计算包含缺失值的平均数',
        description: 'AVG 会跳过 NULL，算出的是“有值的行”的平均数；如果缺失值在业务上应视为 0，结果就偏高。',
        fix: '先明确统计口径：需要把缺失视为 0 时写 AVG(COALESCE(score, 0))，或用 SUM / COUNT(*) 计算。',
      },
    ],
    checklist: [
      { id: 'count-forms', text: '能说清 COUNT(*)、COUNT(列) 与 COUNT(DISTINCT 列) 的区别' },
      { id: 'agg-null', text: '知道聚合函数会忽略 NULL，以及空结果集上 SUM 返回 NULL' },
    ],
  },
  {
    id: 'sql-group-by',
    slug: 'group-by',
    subjectId: 'sql',
    moduleId: 'sql-mod-aggregate',
    order: 2,
    title: 'GROUP BY 与 HAVING：分组统计',
    summary: '用 COUNT、SUM、AVG 等聚合函数配合 GROUP BY 按维度汇总，再用 HAVING 筛选分组结果。',
    keyTakeaway: 'WHERE 在分组前过滤行，HAVING 在分组后过滤组；SELECT 中的非聚合列必须出现在 GROUP BY 里。',
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    tags: ['GROUP BY', 'HAVING', '聚合函数', 'COUNT', 'SUM'],
    prerequisites: ['sql-aggregate-functions'],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-group-by.md',
    codeSnippets: [
      {
        id: 'sql-group-city',
        title: '各城市已支付订单汇总',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'city_sales.sql',
            kind: 'neutral',
            language: 'sql',
            filename: 'city_sales.sql',
            highlightLines: [5, 6, 7],
            code: code`
              SELECT city,
                     COUNT(*)    AS order_count,
                     SUM(amount) AS total_amount
              FROM orders
              WHERE status = 'paid'
              GROUP BY city
              HAVING SUM(amount) >= 150
              ORDER BY total_amount DESC;
            `,
            explanation: '先由 WHERE 去掉非 paid 的订单，再按城市分组，最后由 HAVING 去掉销售额不足 150 的城市（上海 120.00、杭州 99.90）。',
            preset: {
              status: 'success',
              table: {
                columns: ['city', 'order_count', 'total_amount'],
                rows: [
                  ['北京', 2, '284.50'],
                  ['深圳', 1, '230.00'],
                ],
              },
            },
          },
        ],
        tags: ['GROUP BY', 'HAVING'],
      },
      {
        id: 'sql-where-vs-having',
        title: '筛选聚合结果',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '在 WHERE 中使用聚合',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT city, SUM(amount) AS total_amount
              FROM orders
              WHERE SUM(amount) >= 150
              GROUP BY city;
            `,
            explanation: 'WHERE 执行时还没有分组，自然也算不出每组的 SUM。',
            preset: {
              status: 'error',
              stderr: 'ERROR:  aggregate functions are not allowed in WHERE\nLINE 3: WHERE SUM(amount) >= 150\n              ^',
            },
          },
          {
            id: 'good',
            label: '使用 HAVING',
            kind: 'good',
            language: 'sql',
            code: code`
              SELECT city, SUM(amount) AS total_amount
              FROM orders
              GROUP BY city
              HAVING SUM(amount) >= 150
              ORDER BY total_amount DESC;
            `,
            explanation: '这里没有过滤订单状态，所以已取消、已退款的订单也被计入了，统计口径与上一段不同。',
            preset: {
              status: 'success',
              table: {
                columns: ['city', 'total_amount'],
                rows: [
                  ['深圳', '380.00'],
                  ['北京', '284.50'],
                  ['上海', '180.00'],
                ],
              },
            },
          },
        ],
        tags: ['WHERE', 'HAVING'],
      },
    ],
    videos: [
      { resourceId: 'res-sql-video-alex-groupby', focus: '完整观看' },
      { resourceId: 'res-sql-video-alex-having', focus: '完整观看，对照本节的 WHERE 与 HAVING 示例' },
      { resourceId: 'res-sql-video-heima-mysql', focus: '基础篇 DQL 分组查询' },
    ],
    references: [{ resourceId: 'res-sqlbolt', focus: 'SQL Lesson 10–11：聚合与分组' }],
    caseIds: ['sql-case-city-sales'],
    pitfalls: [
      {
        title: 'SELECT 了既未分组也未聚合的列',
        description:
          'SELECT city, status, COUNT(*) ... GROUP BY city 中的 status 没有分组也没有聚合：PostgreSQL 直接报错，MySQL 在关闭 ONLY_FULL_GROUP_BY 时会返回组内任意一行的值，结果不可预测。',
        fix: 'SELECT 中的每个非聚合列都写进 GROUP BY，或用聚合函数（如 MAX(status)）明确取值规则。',
      },
      {
        title: '用 COUNT(列) 统计行数',
        description: 'COUNT(column) 不统计该列为 NULL 的行，用它来数“订单数”会少算。',
        fix: '统计行数用 COUNT(*)，统计非空值个数才用 COUNT(列)，去重计数用 COUNT(DISTINCT 列)。',
      },
    ],
    checklist: [
      { id: 'where-vs-having', text: '能说清 WHERE 与 HAVING 分别在什么时候过滤' },
      { id: 'group-rule', text: '能写出 SELECT 列与 GROUP BY 列匹配的分组查询' },
    ],
  },
  {
    id: 'sql-conditional-aggregation',
    slug: 'conditional-aggregation',
    subjectId: 'sql',
    moduleId: 'sql-mod-aggregate',
    order: 3,
    title: '条件聚合：一条查询算出多个口径',
    summary: '把 CASE 放进 SUM / COUNT，或使用 FILTER 子句，在一次分组中同时统计多个口径，实现行转列与比率计算。',
    keyTakeaway: 'SUM(CASE WHEN 条件 THEN 值 ELSE 0 END) 让每个口径成为一列；计算比率时先乘 1.0 或 100.0，避免整数除法把结果截断为 0。',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    priority: 'advanced',
    tags: ['条件聚合', 'CASE', 'FILTER', '行转列', '比率'],
    prerequisites: ['sql-group-by', 'sql-case-when'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-cond-agg-city',
        title: '各城市的全部订单与已支付口径',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'city_breakdown.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT city,
                     COUNT(*)                                              AS all_orders,
                     SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END)      AS paid_orders,
                     SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) AS paid_amount
              FROM orders
              GROUP BY city
              ORDER BY all_orders DESC, paid_amount DESC;
            `,
            explanation: '一次扫描、一次分组就同时得到总单量与已支付口径；如果分别写两条查询再拼接，不仅慢，还容易因筛选条件不一致而对不上数。',
            preset: {
              status: 'success',
              table: {
                columns: ['city', 'all_orders', 'paid_orders', 'paid_amount'],
                rows: [
                  ['北京', 2, 2, '284.50'],
                  ['深圳', 2, 1, '230.00'],
                  ['上海', 2, 1, '120.00'],
                  ['杭州', 1, 1, '99.90'],
                ],
              },
            },
          },
        ],
        tags: ['SUM CASE', '行转列'],
      },
      {
        id: 'sql-cond-agg-filter',
        title: 'FILTER 子句与 MySQL 写法',
        layout: 'tabs',
        variants: [
          {
            id: 'pg-sqlite',
            label: 'PostgreSQL / SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT COUNT(*) FILTER (WHERE status = 'paid')              AS paid_orders,
                     COUNT(*) FILTER (WHERE status <> 'paid')             AS other_orders,
                     ROUND(AVG(amount) FILTER (WHERE status = 'paid'), 2) AS avg_paid_amount
              FROM orders;
            `,
            explanation: 'FILTER 是 SQL 标准写法，PostgreSQL 与 SQLite 3.30 及以上版本支持，比 CASE 更直观。',
            preset: {
              status: 'success',
              table: {
                columns: ['paid_orders', 'other_orders', 'avg_paid_amount'],
                rows: [[5, 2, '146.88']],
              },
            },
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT SUM(status = 'paid')                                     AS paid_orders,
                     SUM(status <> 'paid')                                    AS other_orders,
                     ROUND(AVG(CASE WHEN status = 'paid' THEN amount END), 2) AS avg_paid_amount
              FROM orders;
            `,
            explanation: 'MySQL 不支持 FILTER；它的比较表达式返回 1 或 0，可以直接 SUM 计数。求平均时 CASE 不写 ELSE，让未命中的行成为 NULL 被 AVG 忽略。',
            preset: {
              status: 'success',
              table: {
                columns: ['paid_orders', 'other_orders', 'avg_paid_amount'],
                rows: [[5, 2, '146.88']],
              },
            },
          },
        ],
        tags: ['FILTER', '方言'],
      },
      {
        id: 'sql-cond-agg-ratio',
        title: '计算支付率',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '整数相除（PostgreSQL / SQLite）',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT COUNT(CASE WHEN status = 'paid' THEN 1 END) / COUNT(*) AS paid_rate
              FROM orders;
            `,
            explanation: '5 / 7 两边都是整数，PostgreSQL 与 SQLite 执行整数除法，结果被截断为 0；MySQL 则返回 0.7143。',
            preset: { status: 'success', table: { columns: ['paid_rate'], rows: [[0]] } },
          },
          {
            id: 'good',
            label: '先转为小数',
            kind: 'good',
            language: 'sql',
            code: code`
              SELECT ROUND(COUNT(CASE WHEN status = 'paid' THEN 1 END) * 100.0 / COUNT(*), 1) AS paid_rate_pct
              FROM orders;
            `,
            explanation: '乘以 100.0 让计算在小数上进行，三种数据库得到一致的结果：71.4%。',
            preset: { status: 'success', table: { columns: ['paid_rate_pct'], rows: [['71.4']] } },
          },
        ],
        tags: ['比率', '整数除法'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-case', focus: '后半部分在聚合中使用 CASE 的示例' }],
    references: [
      { resourceId: 'res-pg-docs', focus: '4.2.7 节 Aggregate Expressions（FILTER 子句）' },
      { resourceId: 'res-mode-sql', focus: 'SQL CASE 一课中的“Using CASE with aggregate functions”' },
    ],
    caseIds: ['sql-case-retention-funnel'],
    pitfalls: [
      {
        title: '用 COUNT(CASE … ELSE 0 END) 计数',
        description: 'COUNT 统计的是非 NULL 值的个数，ELSE 0 也是非 NULL，结果等于总行数，条件形同虚设。',
        fix: '计数时用 COUNT(CASE WHEN 条件 THEN 1 END)（不写 ELSE），或 SUM(CASE WHEN 条件 THEN 1 ELSE 0 END)。',
      },
      {
        title: '比率的分母为 0',
        description: '某个分组没有任何样本时，分母为 0，PostgreSQL 报 division by zero，MySQL 与 SQLite 返回 NULL。',
        fix: '分母写成 NULLIF(COUNT(*), 0)，再按需要用 COALESCE 兜底。',
      },
    ],
    checklist: [
      { id: 'sum-case', text: '能用 SUM(CASE …) 在一次分组中输出多个统计口径' },
      { id: 'ratio', text: '能写出不受整数除法影响的比率计算' },
    ],
  },
];

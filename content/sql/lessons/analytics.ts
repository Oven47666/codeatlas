import { code, type ILesson } from '@/types';

const CITY_ABOVE_AVG_RESULT = {
  status: 'success' as const,
  table: {
    columns: ['city', 'total_amount'],
    rows: [
      ['北京', '284.50'],
      ['深圳', '230.00'],
    ],
  },
};

const ORDERS_DATASET_NOTE = '本节示例沿用单表示例数据 orders.sql，便于与聚合模块的结果对照。';

const TOP_ORDER_PER_CUSTOMER = {
  status: 'success' as const,
  table: {
    columns: ['customer_id', 'order_id', 'amount'],
    rows: [
      [1, 101, '258.00'],
      [2, 102, '899.00'],
      [3, 108, '118.00'],
      [4, 106, '1098.00'],
    ],
  },
};

const MONTHLY_MOM_RESULT = {
  status: 'success' as const,
  table: {
    columns: ['order_month', 'revenue', 'prev_revenue', 'mom_pct'],
    rows: [
      ['2026-10', '1216.00', null, null],
      ['2026-11', '1555.00', '1216.00', '27.9'],
      ['2026-12', '317.00', '1555.00', '-79.6'],
    ],
  },
};

export const analyticsLessons: ILesson[] = [
  {
    id: 'sql-subqueries',
    slug: 'subqueries',
    subjectId: 'sql',
    moduleId: 'sql-mod-analytics',
    order: 1,
    title: '子查询：标量、IN / EXISTS 与相关子查询',
    summary: '把一条查询的结果作为另一条查询的条件、数据源或列值。重点区分标量子查询、IN / EXISTS 子查询与相关子查询。',
    keyTakeaway: '判断“是否存在”优先用 EXISTS / NOT EXISTS：语义清晰、遇到 NULL 也不会出错；NOT IN 的子查询结果里只要有一个 NULL，整个条件就查不到任何行。',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    priority: 'advanced',
    tags: ['子查询', 'EXISTS', 'NOT IN', '相关子查询'],
    prerequisites: ['sql-left-join'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-subquery-scalar',
        title: '标量子查询：高于平均客单价的订单',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'above_avg.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT id, customer_id, amount
              FROM orders
              WHERE status = 'paid'
                AND amount > (SELECT AVG(amount) FROM orders WHERE status = 'paid')
              ORDER BY amount DESC;
            `,
            explanation: '括号里的子查询只返回一个值（8 笔已支付订单的平均金额 386.00），可以像常量一样参与比较。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'customer_id', 'amount'],
                rows: [
                  [106, 4, '1098.00'],
                  [102, 2, '899.00'],
                ],
              },
            },
          },
        ],
        tags: ['标量子查询'],
      },
      {
        id: 'sql-subquery-exists',
        title: 'EXISTS：买过音频类商品的客户',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'audio_buyers.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT c.id, c.name
              FROM customers AS c
              WHERE EXISTS (
                  SELECT 1
                  FROM orders AS o
                  JOIN order_items AS oi ON oi.order_id = o.id
                  JOIN products    AS p  ON p.id = oi.product_id
                  WHERE o.customer_id = c.id
                    AND o.status = 'paid'
                    AND p.category = '音频'
              )
              ORDER BY c.id;
            `,
            explanation: '子查询引用了外层的 c.id，称为相关子查询。EXISTS 只关心“有没有行”，找到一行就停止，不会因为客户买了多件而重复返回。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'name'],
                rows: [
                  [2, '李四'],
                  [4, '赵六'],
                ],
              },
            },
          },
        ],
        tags: ['EXISTS', '相关子查询'],
      },
      {
        id: 'sql-subquery-not-in-null',
        title: '找出从未推荐过别人的客户',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: 'NOT IN',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT id, name
              FROM customers
              WHERE id NOT IN (SELECT referrer_id FROM customers)
              ORDER BY id;
            `,
            explanation: 'referrer_id 中有 NULL，id NOT IN (1, 1, 2, NULL, NULL) 对每一行都得到 UNKNOWN，结果一行也没有，而且不报任何错误。',
            preset: { status: 'success', table: { columns: ['id', 'name'], rows: [] } },
          },
          {
            id: 'good',
            label: 'NOT EXISTS',
            kind: 'good',
            language: 'sql',
            code: code`
              SELECT c.id, c.name
              FROM customers AS c
              WHERE NOT EXISTS (
                  SELECT 1 FROM customers AS r WHERE r.referrer_id = c.id
              )
              ORDER BY c.id;
            `,
            explanation: 'NOT EXISTS 逐行判断“是否存在以我为推荐人的客户”，不受 NULL 影响。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'name'],
                rows: [
                  [3, '王五'],
                  [4, '赵六'],
                  [5, '孙七'],
                ],
              },
            },
          },
        ],
        tags: ['NOT IN', 'NOT EXISTS', 'NULL'],
      },
      {
        id: 'sql-subquery-select-list',
        title: 'SELECT 中的相关子查询：最近一次下单日期',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'last_order.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT c.name,
                     (SELECT MAX(o.order_date)
                      FROM orders AS o
                      WHERE o.customer_id = c.id) AS last_order_date
              FROM customers AS c
              ORDER BY c.id;
            `,
            explanation: '外层每处理一位客户，子查询就执行一次。写法直观，但数据量大时可能很慢，通常改写为 LEFT JOIN + GROUP BY。',
            preset: {
              status: 'success',
              table: {
                columns: ['name', 'last_order_date'],
                rows: [
                  ['张三', '2026-11-25'],
                  ['李四', '2026-12-08'],
                  ['王五', '2026-12-01'],
                  ['赵六', '2026-12-03'],
                  ['孙七', null],
                ],
              },
            },
          },
        ],
        tags: ['相关子查询'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-subqueries', focus: '完整观看' }],
    references: [
      { resourceId: 'res-pg-docs', focus: '9.23 节 Subquery Expressions' },
      { resourceId: 'res-postgresqltutorial', focus: 'PostgreSQL Subquery 与 EXISTS 两节' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: 'NOT IN 遇到 NULL',
        description: '子查询结果只要含有一个 NULL，NOT IN 对所有行都返回 UNKNOWN，查询静默地返回空结果。',
        fix: '改用 NOT EXISTS；必须用 NOT IN 时，在子查询中加 WHERE 列 IS NOT NULL。',
      },
      {
        title: '标量子查询返回了多行',
        description: '用 = 比较的子查询本应只返回一个值，数据变化后返回多行时，PostgreSQL 与 MySQL 直接报错，SQLite 则静默取第一行。',
        fix: '确认子查询基于唯一键或聚合函数；可能返回多行时改用 IN 或 EXISTS。',
      },
    ],
    checklist: [
      { id: 'scalar-subquery', text: '能写出与聚合值比较的标量子查询' },
      { id: 'exists', text: '能用 EXISTS / NOT EXISTS 判断关联数据是否存在' },
      { id: 'not-in-null', text: '能解释 NOT IN 遇到 NULL 时的行为' },
    ],
  },
  {
    id: 'sql-cte',
    slug: 'cte',
    subjectId: 'sql',
    moduleId: 'sql-mod-analytics',
    order: 2,
    title: 'CTE：用 WITH 拆解复杂查询',
    summary: '公用表表达式（CTE）给子查询起名字，让多步计算像流水线一样自上而下阅读；递归 CTE 还能生成序列、遍历树形结构。',
    keyTakeaway: '当一条查询需要“先算 A，再基于 A 算 B”时，用 WITH 给每一步命名，比层层嵌套的子查询更易读、易调试。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'advanced',
    tags: ['CTE', 'WITH', '子查询', '递归查询'],
    prerequisites: ['sql-subqueries'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-cte-vs-subquery',
        title: '找出销售额高于各城市平均水平的城市',
        description: ORDERS_DATASET_NOTE,
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '嵌套子查询',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT city, total_amount
              FROM (
                  SELECT city, SUM(amount) AS total_amount
                  FROM orders
                  WHERE status = 'paid'
                  GROUP BY city
              ) AS city_totals
              WHERE total_amount > (
                  SELECT AVG(total_amount)
                  FROM (
                      SELECT SUM(amount) AS total_amount
                      FROM orders
                      WHERE status = 'paid'
                      GROUP BY city
                  ) AS t
              )
              ORDER BY total_amount DESC;
            `,
            explanation: '结果正确，但“按城市汇总”的逻辑写了两遍，修改口径时必须同步改两处，嵌套层级也让阅读顺序变成从内到外。',
            preset: CITY_ABOVE_AVG_RESULT,
          },
          {
            id: 'good',
            label: 'WITH 命名步骤',
            kind: 'good',
            language: 'sql',
            code: code`
              WITH city_totals AS (
                  SELECT city, SUM(amount) AS total_amount
                  FROM orders
                  WHERE status = 'paid'
                  GROUP BY city
              )
              SELECT city, total_amount
              FROM city_totals
              WHERE total_amount > (SELECT AVG(total_amount) FROM city_totals)
              ORDER BY total_amount DESC;
            `,
            explanation: '汇总逻辑只写一次并命名为 city_totals，后面可以像普通表一样多次引用。四个城市的平均销售额为 183.60。',
            preset: CITY_ABOVE_AVG_RESULT,
          },
        ],
        tags: ['CTE', '子查询'],
      },
      {
        id: 'sql-cte-recursive',
        title: '递归 CTE 生成连续序列',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'recursive.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              WITH RECURSIVE days(n) AS (
                  SELECT 1                              -- 锚点：递归的起点
                  UNION ALL
                  SELECT n + 1 FROM days WHERE n < 5   -- 递归部分：必须有终止条件
              )
              SELECT n FROM days;
            `,
            explanation: 'PostgreSQL、SQLite 与 MySQL 8.0+ 都支持 WITH RECURSIVE。常见用途：补齐缺失日期、展开组织架构树。',
            preset: {
              status: 'success',
              table: { columns: ['n'], rows: [[1], [2], [3], [4], [5]] },
            },
          },
        ],
        tags: ['递归 CTE'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-cte', focus: '完整观看' }],
    references: [{ resourceId: 'res-pg-docs', focus: '7.8 节 WITH Queries (Common Table Expressions)' }],
    caseIds: ['sql-case-ecommerce-analysis', 'sql-case-retention-funnel'],
    pitfalls: [
      {
        title: '以为 CTE 一定会缓存结果',
        description:
          'PostgreSQL 12 起，只被引用一次且没有副作用的 CTE 默认会被内联进主查询，被多次引用时才会物化；不同数据库的策略也不相同，CTE 本身不是性能优化手段。',
        fix: '把 CTE 当作可读性工具；在 PostgreSQL 中需要控制物化行为时，显式写 AS MATERIALIZED 或 AS NOT MATERIALIZED。',
      },
      {
        title: '递归 CTE 忘写终止条件',
        description: '递归部分没有限制条件时会不断产生新行，直到耗尽资源或触发数据库的递归深度上限（MySQL 默认 1000 层）。',
        fix: '递归成员中一定写终止条件，调试时在外层查询加 LIMIT 兜底。',
      },
    ],
    checklist: [
      { id: 'rewrite-subquery', text: '能把两层嵌套的子查询改写为 CTE' },
      { id: 'recursive-parts', text: '能说出递归 CTE 的锚点部分与递归部分各自的作用' },
    ],
  },
  {
    id: 'sql-window-functions',
    slug: 'window-functions',
    subjectId: 'sql',
    moduleId: 'sql-mod-analytics',
    order: 3,
    title: '窗口函数入门：OVER 与 PARTITION BY',
    summary: '窗口函数在保留明细行的同时完成分组计算。先对比 GROUP BY 与 OVER 的区别，再用 PARTITION BY 与 ORDER BY 定义窗口。',
    keyTakeaway: 'GROUP BY 会把多行折叠成一行，窗口函数不会：需要“每一行都带上组内统计值”时就用 OVER (PARTITION BY … ORDER BY …)。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'advanced',
    tags: ['窗口函数', 'OVER', 'PARTITION BY', '占比'],
    prerequisites: ['sql-group-by'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-window-vs-group',
        title: 'GROUP BY 与窗口函数的对比',
        description: ORDERS_DATASET_NOTE,
        layout: 'tabs',
        variants: [
          {
            id: 'group-by',
            label: 'GROUP BY：折叠成一行',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT city, SUM(amount) AS city_total
              FROM orders
              WHERE status = 'paid'
              GROUP BY city
              ORDER BY city_total DESC;
            `,
            preset: {
              status: 'success',
              table: {
                columns: ['city', 'city_total'],
                rows: [
                  ['北京', '284.50'],
                  ['深圳', '230.00'],
                  ['上海', '120.00'],
                  ['杭州', '99.90'],
                ],
              },
            },
          },
          {
            id: 'window',
            label: 'OVER：保留每一行',
            kind: 'neutral',
            language: 'sql',
            highlightLines: [4],
            code: code`
              SELECT id,
                     city,
                     amount,
                     SUM(amount) OVER (PARTITION BY city) AS city_total
              FROM orders
              WHERE status = 'paid'
              ORDER BY city_total DESC, id;
            `,
            explanation: '北京的两笔订单都保留了下来，并且每一行都带上了北京的合计 284.50，可以直接拿明细与合计对比。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'city', 'amount', 'city_total'],
                rows: [
                  [2, '北京', '85.50', '284.50'],
                  [5, '北京', '199.00', '284.50'],
                  [4, '深圳', '230.00', '230.00'],
                  [1, '上海', '120.00', '120.00'],
                  [6, '杭州', '99.90', '99.90'],
                ],
              },
            },
          },
        ],
        tags: ['OVER', 'PARTITION BY'],
      },
      {
        id: 'sql-window-share',
        title: '每笔订单占总销售额的百分比',
        description: ORDERS_DATASET_NOTE,
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'share.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT id,
                     city,
                     amount,
                     ROUND(amount * 100.0 / SUM(amount) OVER (), 1) AS pct_of_total
              FROM orders
              WHERE status = 'paid'
              ORDER BY amount DESC;
            `,
            explanation: 'OVER () 中什么都不写，窗口就是整个结果集，SUM 得到已支付订单的总额 734.40。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'city', 'amount', 'pct_of_total'],
                rows: [
                  [4, '深圳', '230.00', '31.3'],
                  [5, '北京', '199.00', '27.1'],
                  [1, '上海', '120.00', '16.3'],
                  [6, '杭州', '99.90', '13.6'],
                  [2, '北京', '85.50', '11.6'],
                ],
              },
            },
          },
        ],
        tags: ['OVER ()', '占比'],
      },
      {
        id: 'sql-window-rank',
        title: '城市内按金额排名',
        description: ORDERS_DATASET_NOTE,
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'rank_in_city.sql',
            kind: 'neutral',
            language: 'sql',
            highlightLines: [4],
            code: code`
              SELECT city,
                     id,
                     amount,
                     ROW_NUMBER() OVER (PARTITION BY city ORDER BY amount DESC) AS rank_in_city
              FROM orders
              WHERE status = 'paid'
              ORDER BY rank_in_city, amount DESC;
            `,
            explanation: 'PARTITION BY city 把数据按城市切成多个窗口，每个窗口内按金额从高到低编号；明细行一行都没有减少。',
            preset: {
              status: 'success',
              table: {
                columns: ['city', 'id', 'amount', 'rank_in_city'],
                rows: [
                  ['深圳', 4, '230.00', 1],
                  ['北京', 5, '199.00', 1],
                  ['上海', 1, '120.00', 1],
                  ['杭州', 6, '99.90', 1],
                  ['北京', 2, '85.50', 2],
                ],
              },
            },
          },
        ],
        tags: ['ROW_NUMBER', 'PARTITION BY'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-window', focus: '完整观看' }],
    references: [
      { resourceId: 'res-pg-docs', focus: 'Tutorial 3.5 节 Window Functions' },
      { resourceId: 'res-mode-sql', focus: 'SQL Window Functions 一课' },
    ],
    caseIds: ['sql-case-ecommerce-analysis'],
    pitfalls: [
      {
        title: '在 WHERE 中筛选窗口函数的结果',
        description: '窗口函数在 WHERE 之后才计算，WHERE rank_in_city = 1 会报错。',
        fix: '先在子查询或 CTE 中算出排名，再在外层查询的 WHERE 中筛选。',
      },
      {
        title: '误以为 PARTITION BY 会减少行数',
        description: '从 GROUP BY 改写为窗口函数后，结果行数从“每组一行”变回“每条明细一行”，直接拿去汇总会重复计算。',
        fix: '需要每组一行时用 GROUP BY；需要明细与组内统计并列时才用窗口函数，必要时配合 DISTINCT 或外层筛选。',
      },
    ],
    checklist: [
      { id: 'partition-order', text: '能说明 PARTITION BY 与 ORDER BY 在 OVER 子句中的作用' },
      { id: 'window-vs-group', text: '能说出窗口函数与 GROUP BY 在结果行数上的区别' },
      { id: 'share', text: '能用 SUM() OVER () 计算占比' },
    ],
  },
  {
    id: 'sql-window-ranking',
    slug: 'window-ranking',
    subjectId: 'sql',
    moduleId: 'sql-mod-analytics',
    order: 4,
    title: '排名函数：ROW_NUMBER、RANK 与 DENSE_RANK',
    summary: '三种排名函数在并列时的差异，以及“每组取前 N 名”的标准写法。',
    keyTakeaway: '每组只取一行用 ROW_NUMBER，并补充能唯一确定顺序的第二排序键；允许并列时用 RANK（跳号）或 DENSE_RANK（不跳号）。',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    priority: 'advanced',
    tags: ['ROW_NUMBER', 'RANK', 'DENSE_RANK', 'Top N'],
    prerequisites: ['sql-window-functions', 'sql-cte'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-ranking-compare',
        title: '商品销量排名：三种函数对比',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'product_rank.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              WITH product_units AS (
                  SELECT p.id, p.name, SUM(oi.quantity) AS units
                  FROM products AS p
                  JOIN order_items AS oi ON oi.product_id = p.id
                  JOIN orders      AS o  ON o.id = oi.order_id
                  WHERE o.status = 'paid'
                  GROUP BY p.id, p.name
              )
              SELECT name,
                     units,
                     ROW_NUMBER() OVER (ORDER BY units DESC, id) AS row_num,
                     RANK()       OVER (ORDER BY units DESC)     AS rnk,
                     DENSE_RANK() OVER (ORDER BY units DESC)     AS dense_rnk
              FROM product_units
              ORDER BY row_num;
            `,
            explanation: '键盘与鼠标都卖出 4 件：ROW_NUMBER 仍编为 1、2；RANK 都是 1，下一名跳到 3；DENSE_RANK 都是 1，下一名是 2。',
            preset: {
              status: 'success',
              table: {
                columns: ['name', 'units', 'row_num', 'rnk', 'dense_rnk'],
                rows: [
                  ['静音键盘', 4, 1, 1, 1],
                  ['无线鼠标', 4, 2, 1, 1],
                  ['降噪耳机', 2, 3, 3, 2],
                  ['显示器支架', 2, 4, 3, 2],
                ],
              },
            },
          },
        ],
        tags: ['并列', '排名'],
      },
      {
        id: 'sql-ranking-top-n',
        title: '每位客户金额最高的一笔订单',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '在 WHERE 中引用排名（PostgreSQL）',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT customer_id, id AS order_id, amount,
                     ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY amount DESC, id) AS rn
              FROM orders
              WHERE status = 'paid'
                AND rn = 1;
            `,
            explanation: 'WHERE 执行时窗口函数还没有计算，别名 rn 也不存在。',
            preset: { status: 'error', stderr: 'ERROR:  column "rn" does not exist' },
          },
          {
            id: 'good',
            label: '在 CTE 中排名，外层筛选',
            kind: 'good',
            language: 'sql',
            code: code`
              WITH ranked AS (
                  SELECT customer_id, id, amount,
                         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY amount DESC, id) AS rn
                  FROM orders
                  WHERE status = 'paid'
              )
              SELECT customer_id, id AS order_id, amount
              FROM ranked
              WHERE rn = 1
              ORDER BY customer_id;
            `,
            explanation: '把 rn = 1 改成 rn <= 3 就是“每组前三名”。孙七没有已支付订单，所以结果中没有客户 5。',
            preset: TOP_ORDER_PER_CUSTOMER,
          },
        ],
        tags: ['Top N', 'CTE'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-window', focus: 'ROW_NUMBER、RANK 与 DENSE_RANK 对比部分' }],
    references: [
      { resourceId: 'res-pg-docs', focus: '9.22 节 Window Functions 中的排名函数表' },
      { resourceId: 'res-postgresqltutorial', focus: 'PostgreSQL Window Functions 一节' },
    ],
    caseIds: ['sql-case-ecommerce-analysis'],
    pitfalls: [
      {
        title: '排序键不唯一导致结果不稳定',
        description: '两笔金额相同的订单在 ROW_NUMBER 中谁排第 1 由执行计划决定，同一条 SQL 多次执行可能取到不同的订单。',
        fix: '在 ORDER BY 末尾追加主键等唯一列作为决胜条件。',
      },
      {
        title: '用错排名函数',
        description: '“取销量前三的商品”用 ROW_NUMBER 会丢掉并列第三的商品，用 RANK 可能返回超过三个商品。',
        fix: '先和业务确认并列时的规则，再选择 ROW_NUMBER、RANK 或 DENSE_RANK。',
      },
    ],
    checklist: [
      { id: 'rank-diff', text: '能说出三种排名函数在并列时的输出差异' },
      { id: 'top-n', text: '能写出“每组取前 N 名”的查询' },
    ],
  },
  {
    id: 'sql-window-lag-lead',
    slug: 'window-lag-lead',
    subjectId: 'sql',
    moduleId: 'sql-mod-analytics',
    order: 5,
    title: 'LAG 与 LEAD：环比与前后行对比',
    summary: 'LAG 取前一行、LEAD 取后一行的值，用来计算环比增长、相邻两次行为的间隔等指标。',
    keyTakeaway: 'LAG / LEAD 依赖 OVER 中的 ORDER BY 确定“前后”；按用户分别计算时别忘了 PARTITION BY，否则会取到其他用户的数据。',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    priority: 'advanced',
    tags: ['LAG', 'LEAD', '环比', '时间序列'],
    prerequisites: ['sql-window-functions', 'sql-cte'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-lag-mom',
        title: '月度销售额与环比',
        layout: 'tabs',
        variants: [
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              WITH monthly AS (
                  SELECT to_char(order_date, 'YYYY-MM') AS order_month,
                         SUM(amount)                    AS revenue
                  FROM orders
                  WHERE status = 'paid'
                  GROUP BY order_month
              )
              SELECT order_month,
                     revenue,
                     LAG(revenue) OVER (ORDER BY order_month) AS prev_revenue,
                     ROUND((revenue - LAG(revenue) OVER (ORDER BY order_month)) * 100.0
                           / LAG(revenue) OVER (ORDER BY order_month), 1) AS mom_pct
              FROM monthly
              ORDER BY order_month;
            `,
            explanation: '第一个月没有上一行，LAG 返回 NULL，环比也是 NULL。11 月环比 +27.9%，12 月截至 8 日只完成了上月的约两成。',
            preset: MONTHLY_MOM_RESULT,
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              WITH monthly AS (
                  SELECT DATE_FORMAT(order_date, '%Y-%m') AS order_month,
                         SUM(amount)                      AS revenue
                  FROM orders
                  WHERE status = 'paid'
                  GROUP BY order_month
              )
              SELECT order_month,
                     revenue,
                     LAG(revenue) OVER w AS prev_revenue,
                     ROUND((revenue - LAG(revenue) OVER w) * 100.0 / LAG(revenue) OVER w, 1) AS mom_pct
              FROM monthly
              WINDOW w AS (ORDER BY order_month)
              ORDER BY order_month;
            `,
            explanation: 'WINDOW 子句给重复使用的窗口定义起名，三种数据库都支持（SQLite 3.28 起）。',
            preset: MONTHLY_MOM_RESULT,
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              WITH monthly AS (
                  SELECT strftime('%Y-%m', order_date) AS order_month,
                         SUM(amount)                   AS revenue
                  FROM orders
                  WHERE status = 'paid'
                  GROUP BY order_month
              )
              SELECT order_month,
                     revenue,
                     LAG(revenue) OVER w AS prev_revenue,
                     ROUND((revenue - LAG(revenue) OVER w) * 100.0 / LAG(revenue) OVER w, 1) AS mom_pct
              FROM monthly
              WINDOW w AS (ORDER BY order_month)
              ORDER BY order_month;
            `,
            preset: MONTHLY_MOM_RESULT,
          },
        ],
        tags: ['LAG', '环比', '方言'],
      },
      {
        id: 'sql-lead-next-order',
        title: '每位客户的下一次下单日期',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'next_order.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT customer_id,
                     id AS order_id,
                     order_date,
                     LEAD(order_date) OVER (PARTITION BY customer_id ORDER BY order_date) AS next_order_date
              FROM orders
              WHERE customer_id IN (1, 2)
              ORDER BY customer_id, order_date;
            `,
            explanation: 'PARTITION BY customer_id 保证只在同一客户的订单之间取“下一行”。在 PostgreSQL 中用 next_order_date - order_date 即可得到复购间隔天数。',
            preset: {
              status: 'success',
              table: {
                columns: ['customer_id', 'order_id', 'order_date', 'next_order_date'],
                rows: [
                  [1, 101, '2026-10-03', '2026-10-21'],
                  [1, 103, '2026-10-21', '2026-11-25'],
                  [1, 107, '2026-11-25', null],
                  [2, 102, '2026-10-05', '2026-11-11'],
                  [2, 105, '2026-11-11', '2026-12-08'],
                  [2, 110, '2026-12-08', null],
                ],
              },
            },
          },
        ],
        tags: ['LEAD', '复购间隔'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-window', focus: '结合本节示例理解窗口中的“前后行”' }],
    references: [
      { resourceId: 'res-mode-sql', focus: 'SQL Window Functions 一课中的 LAG 与 LEAD 部分' },
      { resourceId: 'res-pg-docs', focus: '9.22 节 Window Functions 中的 lag / lead' },
    ],
    caseIds: ['sql-case-ecommerce-analysis'],
    pitfalls: [
      {
        title: '缺失的月份没有对应的行',
        description: '某个月没有任何订单时，分组结果中根本没有这一行，LAG 会把两个月前的数据当成“上个月”，环比失真。',
        fix: '先用日历表或递归 CTE 生成完整的月份序列，再 LEFT JOIN 汇总结果并把缺失值补为 0。',
      },
      {
        title: '忘记 PARTITION BY',
        description: '计算每位客户的复购间隔时漏写 PARTITION BY customer_id，第一笔订单的“上一行”会取到其他客户的订单。',
        fix: '按实体计算前后行时，总是先 PARTITION BY 实体主键。',
      },
    ],
    checklist: [
      { id: 'lag-mom', text: '能用 LAG 计算环比增长率' },
      { id: 'lead-gap', text: '能用 LEAD 计算相邻两次行为之间的间隔' },
    ],
  },
  {
    id: 'sql-window-frames',
    slug: 'window-frames',
    subjectId: 'sql',
    moduleId: 'sql-mod-analytics',
    order: 6,
    title: '窗口框架：累计求和与移动平均',
    summary: '用 ROWS BETWEEN 精确控制窗口范围，实现累计值与滑动窗口；理解默认框架带来的意外结果。',
    keyTakeaway: '写了 ORDER BY 而没写框架时，默认是 RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW：排序值相同的行会被一起计入。需要逐行累计时显式写 ROWS。',
    difficulty: 'advanced',
    estimatedMinutes: 35,
    priority: 'advanced',
    tags: ['窗口框架', 'ROWS BETWEEN', '累计求和', '移动平均', 'LAST_VALUE'],
    prerequisites: ['sql-window-functions'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-frame-running-moving',
        title: '累计销售额与最近 3 笔订单的移动平均',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'running_moving.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT id,
                     order_date,
                     amount,
                     SUM(amount) OVER (ORDER BY order_date, id
                                       ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
                     ROUND(AVG(amount) OVER (ORDER BY order_date, id
                                             ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS moving_avg_3
              FROM orders
              WHERE status = 'paid'
              ORDER BY order_date, id;
            `,
            explanation: 'UNBOUNDED PRECEDING 表示从第一行开始；2 PRECEDING AND CURRENT ROW 表示“当前行与前两行”，前两行数据不足 3 笔时按实际行数求平均。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'order_date', 'amount', 'running_total', 'moving_avg_3'],
                rows: [
                  [101, '2026-10-03', '258.00', '258.00', '258.00'],
                  [102, '2026-10-05', '899.00', '1157.00', '578.50'],
                  [103, '2026-10-21', '59.00', '1216.00', '405.33'],
                  [105, '2026-11-11', '328.00', '1544.00', '428.67'],
                  [106, '2026-11-11', '1098.00', '2642.00', '495.00'],
                  [107, '2026-11-25', '129.00', '2771.00', '518.33'],
                  [108, '2026-12-01', '118.00', '2889.00', '448.33'],
                  [110, '2026-12-08', '199.00', '3088.00', '148.67'],
                ],
              },
            },
          },
        ],
        tags: ['ROWS BETWEEN', '移动平均'],
      },
      {
        id: 'sql-frame-default-range',
        title: '同一天的两笔订单：默认框架的陷阱',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '只写 ORDER BY',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT id, order_date, amount,
                     SUM(amount) OVER (ORDER BY order_date) AS running_total
              FROM orders
              WHERE status = 'paid'
                AND order_date BETWEEN '2026-11-01' AND '2026-11-30'
              ORDER BY order_date, id;
            `,
            explanation: '默认的 RANGE 框架把排序值相同（同为 11 月 11 日）的行视为一组同时计入，105 与 106 的“累计值”都是 1426.00。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'order_date', 'amount', 'running_total'],
                rows: [
                  [105, '2026-11-11', '328.00', '1426.00'],
                  [106, '2026-11-11', '1098.00', '1426.00'],
                  [107, '2026-11-25', '129.00', '1555.00'],
                ],
              },
            },
          },
          {
            id: 'good',
            label: '唯一排序键 + ROWS',
            kind: 'good',
            language: 'sql',
            code: code`
              SELECT id, order_date, amount,
                     SUM(amount) OVER (ORDER BY order_date, id
                                       ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total
              FROM orders
              WHERE status = 'paid'
                AND order_date BETWEEN '2026-11-01' AND '2026-11-30'
              ORDER BY order_date, id;
            `,
            explanation: '加上 id 让顺序唯一，并用 ROWS 逐行累计，每一行的累计值都不同。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'order_date', 'amount', 'running_total'],
                rows: [
                  [105, '2026-11-11', '328.00', '328.00'],
                  [106, '2026-11-11', '1098.00', '1426.00'],
                  [107, '2026-11-25', '129.00', '1555.00'],
                ],
              },
            },
          },
        ],
        tags: ['RANGE', 'ROWS'],
      },
      {
        id: 'sql-frame-first-last',
        title: 'FIRST_VALUE 与 LAST_VALUE',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'first_last.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT customer_id,
                     id AS order_id,
                     amount,
                     FIRST_VALUE(amount) OVER (PARTITION BY customer_id ORDER BY order_date) AS first_amount,
                     LAST_VALUE(amount)  OVER (PARTITION BY customer_id ORDER BY order_date) AS last_default,
                     LAST_VALUE(amount)  OVER (PARTITION BY customer_id ORDER BY order_date
                                               ROWS BETWEEN UNBOUNDED PRECEDING
                                                        AND UNBOUNDED FOLLOWING)        AS last_amount
              FROM orders
              WHERE status = 'paid'
                AND customer_id = 1
              ORDER BY order_date;
            `,
            explanation: '默认框架只到当前行为止，last_default 永远等于当前行自己的金额；把框架扩展到 UNBOUNDED FOLLOWING，才能取到分区内真正的最后一笔。',
            preset: {
              status: 'success',
              table: {
                columns: ['customer_id', 'order_id', 'amount', 'first_amount', 'last_default', 'last_amount'],
                rows: [
                  [1, 101, '258.00', '258.00', '258.00', '129.00'],
                  [1, 103, '59.00', '258.00', '59.00', '129.00'],
                  [1, 107, '129.00', '258.00', '129.00', '129.00'],
                ],
              },
            },
          },
        ],
        tags: ['FIRST_VALUE', 'LAST_VALUE'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-window', focus: '回顾 OVER 子句后再阅读本节框架示例' }],
    references: [
      { resourceId: 'res-pg-docs', focus: '4.2.8 节 Window Function Calls 中的 frame_clause' },
      { resourceId: 'res-sqlite-docs', focus: 'Window Functions 一页中的 Frame Specifications' },
    ],
    caseIds: ['sql-case-retention-funnel'],
    pitfalls: [
      {
        title: 'LAST_VALUE 总是返回当前行',
        description: '只写 ORDER BY 时框架结束于当前行，LAST_VALUE 取到的就是当前行本身。',
        fix: '显式写 ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING，或者改用倒序的 FIRST_VALUE。',
      },
      {
        title: '把“最近 7 行”当成“最近 7 天”',
        description: 'ROWS BETWEEN 6 PRECEDING AND CURRENT ROW 按行数计算，日期不连续或一天多条记录时就不再是 7 天。',
        fix: '先按天汇总并补齐缺失日期再用 ROWS；或在 PostgreSQL 中使用 RANGE BETWEEN INTERVAL \'6 days\' PRECEDING AND CURRENT ROW。',
      },
    ],
    checklist: [
      { id: 'frame-syntax', text: '能写出累计求和与 N 行移动平均' },
      { id: 'default-frame', text: '能解释默认框架下同值行与 LAST_VALUE 的表现' },
    ],
  },
  {
    id: 'sql-set-operations',
    slug: 'set-operations',
    subjectId: 'sql',
    moduleId: 'sql-mod-analytics',
    order: 7,
    title: '集合运算：UNION、INTERSECT 与 EXCEPT',
    summary: '把两个查询结果当作集合做并集、交集与差集，常用于合并多来源数据、找出同时或只在某一时期出现的用户。',
    keyTakeaway: 'UNION 会去重，UNION ALL 不去重且更快；不需要去重时一律用 UNION ALL。参与运算的查询列数必须相同、类型兼容。',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    priority: 'advanced',
    tags: ['UNION', 'UNION ALL', 'INTERSECT', 'EXCEPT', '集合运算'],
    prerequisites: ['sql-subqueries'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-set-union',
        title: '10 月或 12 月下过单的客户',
        layout: 'tabs',
        variants: [
          {
            id: 'union',
            label: 'UNION（去重）',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT customer_id FROM orders WHERE order_date <  '2026-11-01'
              UNION
              SELECT customer_id FROM orders WHERE order_date >= '2026-12-01'
              ORDER BY customer_id;
            `,
            explanation: '末尾的 ORDER BY 作用于整个合并结果。',
            preset: { status: 'success', table: { columns: ['customer_id'], rows: [[1], [2], [3], [4]] } },
          },
          {
            id: 'union-all',
            label: 'UNION ALL（保留重复）',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT customer_id FROM orders WHERE order_date <  '2026-11-01'
              UNION ALL
              SELECT customer_id FROM orders WHERE order_date >= '2026-12-01'
              ORDER BY customer_id;
            `,
            explanation: '客户 1 在 10 月下了两单，客户 2 在 10 月与 12 月各一单，所以各出现两次。',
            preset: {
              status: 'success',
              table: { columns: ['customer_id'], rows: [[1], [1], [2], [2], [3], [4]] },
            },
          },
        ],
        tags: ['UNION', 'UNION ALL'],
      },
      {
        id: 'sql-set-intersect-except',
        title: '11 月与 12 月的已支付客户：留存与流失',
        layout: 'tabs',
        variants: [
          {
            id: 'intersect',
            label: 'INTERSECT（两月都买）',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT customer_id FROM orders
              WHERE status = 'paid' AND order_date >= '2026-11-01' AND order_date < '2026-12-01'
              INTERSECT
              SELECT customer_id FROM orders
              WHERE status = 'paid' AND order_date >= '2026-12-01'
              ORDER BY customer_id;
            `,
            preset: { status: 'success', table: { columns: ['customer_id'], rows: [[2]] } },
          },
          {
            id: 'except',
            label: 'EXCEPT（11 月买、12 月没买）',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT customer_id FROM orders
              WHERE status = 'paid' AND order_date >= '2026-11-01' AND order_date < '2026-12-01'
              EXCEPT
              SELECT customer_id FROM orders
              WHERE status = 'paid' AND order_date >= '2026-12-01'
              ORDER BY customer_id;
            `,
            explanation: 'MySQL 从 8.0.31 开始支持 INTERSECT 与 EXCEPT；更早的版本需要用 EXISTS / NOT EXISTS 改写。',
            preset: { status: 'success', table: { columns: ['customer_id'], rows: [[1], [4]] } },
          },
        ],
        tags: ['INTERSECT', 'EXCEPT'],
      },
      {
        id: 'sql-set-timeline',
        title: '用 UNION ALL 拼出客户行为时间线',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'timeline.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT 'signup' AS event, signup_date AS event_date
              FROM customers
              WHERE id = 3
              UNION ALL
              SELECT status, order_date
              FROM orders
              WHERE customer_id = 3
              ORDER BY event_date;
            `,
            explanation: '结果的列名取自第一个查询；第二个查询的列按位置对应，列数必须相同、类型需要兼容。',
            preset: {
              status: 'success',
              table: {
                columns: ['event', 'event_date'],
                rows: [
                  ['signup', '2026-10-08'],
                  ['cancelled', '2026-11-02'],
                  ['paid', '2026-12-01'],
                ],
              },
            },
          },
        ],
        tags: ['UNION ALL', '时间线'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-unions', focus: '完整观看' }],
    references: [
      { resourceId: 'res-sqlbolt', focus: 'SQL Topic：Unions, Intersections & Exceptions' },
      { resourceId: 'res-pg-docs', focus: '7.4 节 Combining Queries (UNION, INTERSECT, EXCEPT)' },
    ],
    caseIds: ['sql-case-retention-funnel'],
    pitfalls: [
      {
        title: '习惯性使用 UNION',
        description: 'UNION 需要对整个结果去重，数据量大时要额外排序或哈希，明明不会重复的数据也白白付出了代价。',
        fix: '确定不需要去重时使用 UNION ALL。',
      },
      {
        title: '列顺序不一致',
        description: '集合运算按位置而不是按列名对应，两个查询的列顺序写反时，类型相同的列会被静默地错位合并。',
        fix: '各个查询的 SELECT 列按相同顺序书写，并在第一个查询中给每列起清晰的别名。',
      },
    ],
    checklist: [
      { id: 'union-vs-all', text: '能根据是否需要去重选择 UNION 或 UNION ALL' },
      { id: 'intersect-except', text: '能用 INTERSECT 与 EXCEPT 求两个时期用户的交集与差集' },
    ],
  },
];

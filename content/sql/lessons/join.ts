import { code, type ILesson } from '@/types';

/** 从本模块开始，示例使用电商示例库 shop.sql（见 datasets.ts 的 SHOP_SAMPLE_SQL）。 */
export const joinLessons: ILesson[] = [
  {
    id: 'sql-inner-join',
    slug: 'inner-join',
    subjectId: 'sql',
    moduleId: 'sql-mod-join',
    order: 1,
    title: 'INNER JOIN：关联多张表',
    summary: '通过外键把订单、客户、商品等表关联起来；INNER JOIN 只保留两边都能匹配上的行。',
    keyTakeaway: 'JOIN 的关键是 ON 条件：一般写“外键 = 被引用表的主键”；给表起短别名并在每个列名前加上别名，能避免列名歧义。',
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    tags: ['JOIN', 'INNER JOIN', '表别名', '多表查询'],
    prerequisites: ['sql-group-by', 'sql-relational-model'],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-inner-join.md',
    codeSnippets: [
      {
        id: 'sql-join-customer-name',
        title: '订单列表带上客户姓名',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'orders_with_customer.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT o.id, c.name, o.order_date, o.amount
              FROM orders AS o
              INNER JOIN customers AS c ON c.id = o.customer_id
              WHERE o.status = 'paid'
                AND o.order_date >= '2026-11-01'
              ORDER BY o.id;
            `,
            explanation: 'orders.customer_id 是外键，指向 customers.id。INNER 可以省略，单写 JOIN 就是内连接。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'name', 'order_date', 'amount'],
                rows: [
                  [105, '李四', '2026-11-11', '328.00'],
                  [106, '赵六', '2026-11-11', '1098.00'],
                  [107, '张三', '2026-11-25', '129.00'],
                  [108, '王五', '2026-12-01', '118.00'],
                  [110, '李四', '2026-12-08', '199.00'],
                ],
              },
            },
          },
        ],
        tags: ['INNER JOIN', '别名'],
      },
      {
        id: 'sql-join-missing-on',
        title: '统计已支付订单的金额',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '逗号连接，漏写条件',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT COUNT(*)      AS row_count,
                     SUM(o.amount) AS total_amount
              FROM orders AS o, customers AS c
              WHERE o.status = 'paid';
            `,
            explanation:
              '逗号连接没有写 c.id = o.customer_id，8 笔已支付订单与 5 位客户两两组合成 40 行，金额被放大 5 倍。查询不会报错，结果看上去也像一个正常的数字。',
            preset: {
              status: 'success',
              table: { columns: ['row_count', 'total_amount'], rows: [[40, '15440.00']] },
            },
          },
          {
            id: 'good',
            label: 'JOIN … ON',
            kind: 'good',
            language: 'sql',
            code: code`
              SELECT COUNT(*)      AS row_count,
                     SUM(o.amount) AS total_amount
              FROM orders AS o
              JOIN customers AS c ON c.id = o.customer_id
              WHERE o.status = 'paid';
            `,
            explanation:
              '连接条件紧跟在 JOIN 后面，漏写时一眼就能看出来（PostgreSQL 会直接报语法错误，MySQL 与 SQLite 则把没有 ON 的 JOIN 当作笛卡尔积）。每笔订单只匹配一位客户，行数与已支付订单数一致。',
            preset: {
              status: 'success',
              table: { columns: ['row_count', 'total_amount'], rows: [[8, '3088.00']] },
            },
          },
        ],
        tags: ['笛卡尔积', '连接条件'],
      },
      {
        id: 'sql-join-three-tables',
        title: '三表连接：张三买过的商品明细',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'order_lines.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT o.id                         AS order_id,
                     p.name                       AS product,
                     oi.quantity,
                     oi.quantity * oi.unit_price  AS line_total
              FROM orders AS o
              JOIN order_items AS oi ON oi.order_id = o.id
              JOIN products    AS p  ON p.id = oi.product_id
              WHERE o.customer_id = 1
              ORDER BY o.id, p.id;
            `,
            explanation: 'order_items 是订单与商品之间的“桥”：先由订单找到明细行，再由明细行找到商品。每多关联一张表就多写一个 JOIN … ON。',
            preset: {
              status: 'success',
              table: {
                columns: ['order_id', 'product', 'quantity', 'line_total'],
                rows: [
                  [101, '静音键盘', 1, '199.00'],
                  [101, '无线鼠标', 1, '59.00'],
                  [103, '无线鼠标', 1, '59.00'],
                  [107, '显示器支架', 1, '129.00'],
                ],
              },
            },
          },
        ],
        tags: ['多表连接'],
      },
      {
        id: 'sql-join-group',
        title: '连接后分组：各品类销量与销售额',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'category_sales.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT p.category,
                     SUM(oi.quantity)                 AS units,
                     SUM(oi.quantity * oi.unit_price) AS revenue
              FROM order_items AS oi
              JOIN orders   AS o ON o.id = oi.order_id
              JOIN products AS p ON p.id = oi.product_id
              WHERE o.status = 'paid'
              GROUP BY p.category
              ORDER BY revenue DESC;
            `,
            explanation: '按成交时的 unit_price 计算销售额，而不是商品表中的当前价格，因为商品价格之后可能会调整。',
            preset: {
              status: 'success',
              table: {
                columns: ['category', 'units', 'revenue'],
                rows: [
                  ['音频', 2, '1798.00'],
                  ['外设', 8, '1032.00'],
                  ['配件', 2, '258.00'],
                ],
              },
            },
          },
        ],
        tags: ['JOIN', 'GROUP BY'],
      },
    ],
    videos: [
      { resourceId: 'res-sql-video-alex-joins', focus: '完整观看' },
      { resourceId: 'res-sql-video-heima-mysql', focus: '基础篇「多表查询」中的内连接部分' },
    ],
    references: [
      { resourceId: 'res-sqlbolt', focus: 'SQL Lesson 6：Multi-table queries with JOINs' },
      { resourceId: 'res-pg-docs', focus: 'Tutorial 2.6 节 Joins Between Tables' },
    ],
    caseIds: ['sql-case-customer-orders'],
    pitfalls: [
      {
        title: '列名歧义',
        description: 'orders 与 customers 都有 id 列，SELECT id 时数据库无法判断取哪一个，报 ambiguous column 错误。',
        fix: '给每张表起别名，并在所有列前加上别名前缀，即使列名暂时不冲突也这样写。',
      },
      {
        title: '漏写或写错 ON 条件',
        description: 'ON 条件写错（例如 o.id = c.id）不会报错，却会产生毫无意义的结果；漏写 ON 在部分数据库中会退化为笛卡尔积。',
        fix: '按外键关系写 ON 条件，并在连接后用 COUNT(*) 核对行数是否符合预期。',
      },
    ],
    checklist: [
      { id: 'write-join', text: '能根据外键关系写出两表、三表连接' },
      { id: 'alias', text: '能用表别名消除列名歧义' },
      { id: 'join-group', text: '能在连接结果上做分组统计' },
    ],
  },
  {
    id: 'sql-left-join',
    slug: 'left-join',
    subjectId: 'sql',
    moduleId: 'sql-mod-join',
    order: 2,
    title: 'LEFT JOIN：保留没有匹配的行',
    summary: 'LEFT JOIN 保留左表的全部行，右表匹配不上的列填 NULL；用它统计“包括零值在内”的指标，以及找出没有对应记录的数据。',
    keyTakeaway: '对右表的筛选条件要写在 ON 里；写在 WHERE 里会把补出来的 NULL 行过滤掉，LEFT JOIN 就悄悄变成了 INNER JOIN。',
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    tags: ['LEFT JOIN', '外连接', '反连接', 'NULL'],
    prerequisites: ['sql-inner-join'],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-left-join.md',
    codeSnippets: [
      {
        id: 'sql-left-join-count',
        title: '每位客户的已支付订单数（含 0 单客户）',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'customer_orders.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT c.name,
                     COUNT(o.id)                AS paid_orders,
                     COALESCE(SUM(o.amount), 0) AS paid_amount
              FROM customers AS c
              LEFT JOIN orders AS o
                     ON o.customer_id = c.id
                    AND o.status = 'paid'
              GROUP BY c.id, c.name
              ORDER BY c.id;
            `,
            explanation: '孙七没有订单，右表各列补为 NULL。COUNT(o.id) 不统计 NULL，所以得到 0；若写成 COUNT(*) 会把这一行补出来的空行也算进去，得到 1。',
            preset: {
              status: 'success',
              table: {
                columns: ['name', 'paid_orders', 'paid_amount'],
                rows: [
                  ['张三', 3, '446.00'],
                  ['李四', 3, '1426.00'],
                  ['王五', 1, '118.00'],
                  ['赵六', 1, '1098.00'],
                  ['孙七', 0, '0'],
                ],
              },
            },
          },
        ],
        tags: ['LEFT JOIN', 'COUNT'],
      },
      {
        id: 'sql-left-join-where-trap',
        title: '列出所有客户及其 12 月的已支付订单',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '条件写在 WHERE',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT c.name, o.id AS order_id
              FROM customers AS c
              LEFT JOIN orders AS o ON o.customer_id = c.id
              WHERE o.status = 'paid'
                AND o.order_date >= '2026-12-01'
              ORDER BY c.id;
            `,
            explanation: '没有 12 月订单的客户在连接后 o.status 为 NULL，被 WHERE 过滤掉了，结果只剩 2 位客户。',
            preset: {
              status: 'success',
              table: {
                columns: ['name', 'order_id'],
                rows: [
                  ['李四', 110],
                  ['王五', 108],
                ],
              },
            },
          },
          {
            id: 'good',
            label: '条件写在 ON',
            kind: 'good',
            language: 'sql',
            code: code`
              SELECT c.name, o.id AS order_id
              FROM customers AS c
              LEFT JOIN orders AS o
                     ON o.customer_id = c.id
                    AND o.status = 'paid'
                    AND o.order_date >= '2026-12-01'
              ORDER BY c.id;
            `,
            explanation: 'ON 中的条件只决定“右表哪些行参与匹配”，左表的每位客户都会保留下来。',
            preset: {
              status: 'success',
              table: {
                columns: ['name', 'order_id'],
                rows: [
                  ['张三', null],
                  ['李四', 110],
                  ['王五', 108],
                  ['赵六', null],
                  ['孙七', null],
                ],
              },
            },
          },
        ],
        tags: ['ON 与 WHERE'],
      },
      {
        id: 'sql-anti-join',
        title: '找出从未下单的客户',
        layout: 'tabs',
        variants: [
          {
            id: 'left-join',
            label: 'LEFT JOIN … IS NULL',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT c.id, c.name, c.signup_date
              FROM customers AS c
              LEFT JOIN orders AS o ON o.customer_id = c.id
              WHERE o.id IS NULL;
            `,
            explanation: '这里的 WHERE 是有意为之：只保留右表没有匹配、被补成 NULL 的行。判断时用右表的主键或 NOT NULL 列。',
            preset: {
              status: 'success',
              table: { columns: ['id', 'name', 'signup_date'], rows: [[5, '孙七', '2026-11-05']] },
            },
          },
          {
            id: 'not-exists',
            label: 'NOT EXISTS',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT c.id, c.name, c.signup_date
              FROM customers AS c
              WHERE NOT EXISTS (
                  SELECT 1 FROM orders AS o WHERE o.customer_id = c.id
              );
            `,
            explanation: '语义更直接：“不存在属于该客户的订单”。主流数据库对两种写法通常会生成相同的执行计划。',
            preset: {
              status: 'success',
              table: { columns: ['id', 'name', 'signup_date'], rows: [[5, '孙七', '2026-11-05']] },
            },
          },
        ],
        tags: ['反连接', 'NOT EXISTS'],
      },
    ],
    videos: [
      { resourceId: 'res-sql-video-alex-joins', focus: 'LEFT JOIN 与 RIGHT JOIN 部分' },
      { resourceId: 'res-sql-video-heima-mysql', focus: '基础篇「多表查询」中的外连接部分' },
    ],
    references: [
      { resourceId: 'res-sqlbolt', focus: 'SQL Lesson 7–8：OUTER JOINs 与 NULL' },
      { resourceId: 'res-postgresqltutorial', focus: 'PostgreSQL LEFT JOIN 一节' },
    ],
    caseIds: ['sql-case-customer-orders'],
    pitfalls: [
      {
        title: '在 WHERE 中筛选右表列',
        description: 'LEFT JOIN 后在 WHERE 中写 o.status = \'paid\'，补出来的 NULL 行都会被过滤掉，左连接退化为内连接。',
        fix: '对右表的筛选写进 ON；WHERE 中只放对左表的条件，或者有意判断 IS NULL 的反连接条件。',
      },
      {
        title: '用 COUNT(*) 统计左连接后的数量',
        description: '没有匹配的左表行仍然占一行，COUNT(*) 会把它计为 1。',
        fix: '统计右表匹配数量时用 COUNT(右表主键)。',
      },
    ],
    checklist: [
      { id: 'left-vs-inner', text: '能根据“是否保留没有匹配的行”选择 INNER JOIN 或 LEFT JOIN' },
      { id: 'on-vs-where', text: '能说明右表条件写在 ON 与写在 WHERE 的区别' },
      { id: 'anti-join', text: '能写出“从未发生某行为”的反连接查询' },
    ],
  },
  {
    id: 'sql-self-cross-join',
    slug: 'self-cross-join',
    subjectId: 'sql',
    moduleId: 'sql-mod-join',
    order: 3,
    title: '自连接与交叉连接',
    summary: '自连接把同一张表当作两张表使用，处理推荐人、上下级等层级关系；交叉连接生成笛卡尔积，用于构造组合。',
    keyTakeaway: '自连接时必须给同一张表起两个不同的别名；CROSS JOIN 的结果行数是两表行数之积，使用前先估算规模。',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    priority: 'advanced',
    tags: ['自连接', 'CROSS JOIN', '笛卡尔积', '购物篮分析'],
    prerequisites: ['sql-left-join'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-self-join-referrer',
        title: '每位客户的推荐人',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'referrer.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT c.name AS customer,
                     r.name AS referrer
              FROM customers AS c
              LEFT JOIN customers AS r ON r.id = c.referrer_id
              ORDER BY c.id;
            `,
            explanation: 'c 代表“客户本人”，r 代表“推荐人”，两者都来自 customers。用 LEFT JOIN 是为了保留没有推荐人的客户。',
            preset: {
              status: 'success',
              table: {
                columns: ['customer', 'referrer'],
                rows: [
                  ['张三', null],
                  ['李四', '张三'],
                  ['王五', '张三'],
                  ['赵六', '李四'],
                  ['孙七', null],
                ],
              },
            },
          },
        ],
        tags: ['自连接'],
      },
      {
        id: 'sql-self-join-basket',
        title: '购物篮分析：哪些商品被一起购买',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'bought_together.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT pa.name  AS product_a,
                     pb.name  AS product_b,
                     COUNT(*) AS together
              FROM order_items AS a
              JOIN order_items AS b
                ON b.order_id = a.order_id
               AND b.product_id > a.product_id
              JOIN products AS pa ON pa.id = a.product_id
              JOIN products AS pb ON pb.id = b.product_id
              GROUP BY pa.id, pa.name, pb.id, pb.name
              ORDER BY together DESC, pa.id, pb.id;
            `,
            explanation: 'b.product_id > a.product_id 既排除了商品与自身配对，也避免了 (A, B) 与 (B, A) 重复出现。',
            preset: {
              status: 'success',
              table: {
                columns: ['product_a', 'product_b', 'together'],
                rows: [
                  ['静音键盘', '无线鼠标', 1],
                  ['静音键盘', '降噪耳机', 1],
                  ['静音键盘', '显示器支架', 1],
                ],
              },
            },
          },
        ],
        tags: ['自连接', '购物篮'],
      },
      {
        id: 'sql-cross-join',
        title: 'CROSS JOIN：为新客户生成推荐候选',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'candidates.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT c.name AS customer, p.name AS product, p.price
              FROM customers AS c
              CROSS JOIN products AS p
              WHERE c.id = 5
              ORDER BY p.id;
            `,
            explanation: 'CROSS JOIN 没有连接条件，把左表每一行与右表每一行配对。不加 WHERE 时得到 5 × 4 = 20 行。',
            preset: {
              status: 'success',
              table: {
                columns: ['customer', 'product', 'price'],
                rows: [
                  ['孙七', '静音键盘', '199.00'],
                  ['孙七', '无线鼠标', '59.00'],
                  ['孙七', '降噪耳机', '899.00'],
                  ['孙七', '显示器支架', '129.00'],
                ],
              },
            },
          },
        ],
        tags: ['CROSS JOIN'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-joins', focus: 'Self Join 部分' }],
    references: [
      { resourceId: 'res-postgresqltutorial', focus: 'PostgreSQL Self-Join 与 CROSS JOIN 两节' },
      { resourceId: 'res-pg-docs', focus: '7.2.1.1 节 Joined Tables' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '自连接产生重复配对',
        description: '只写 b.order_id = a.order_id 时，同一订单中的商品会与自身配对，(A, B) 与 (B, A) 也会各出现一次。',
        fix: '用 b.id > a.id（或 <>）这类不等式条件去掉自身配对与对称重复。',
      },
      {
        title: '意外的笛卡尔积',
        description: '在 FROM 中用逗号列出多张表却漏写连接条件，等价于 CROSS JOIN，两张十万行的表会产生一百亿行结果。',
        fix: '统一使用显式的 JOIN … ON 语法；确实需要笛卡尔积时写 CROSS JOIN，让意图一目了然。',
      },
    ],
    checklist: [
      { id: 'self-join', text: '能用自连接查询层级或推荐关系' },
      { id: 'cross-join', text: '能估算 CROSS JOIN 的结果行数并说出它的适用场景' },
    ],
  },
  {
    id: 'sql-join-fanout',
    slug: 'join-fanout',
    subjectId: 'sql',
    moduleId: 'sql-mod-join',
    order: 4,
    title: '连接导致的行数放大',
    summary: '一对多连接会复制“一”这一侧的行，此时再对“一”侧的列求和就会重复计算。学会识别并用“先聚合再连接”解决。',
    keyTakeaway: '连接到“多”的一侧之后，“一”侧的数值会被复制多份；对它们求和之前，先把“多”侧聚合到与“一”侧相同的粒度。',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    priority: 'advanced',
    tags: ['一对多', '行数放大', '重复计算', '粒度'],
    prerequisites: ['sql-inner-join'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-fanout-detect',
        title: '用行数核对连接结果',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'row_check.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT COUNT(*)             AS joined_rows,
                     COUNT(DISTINCT o.id) AS distinct_orders
              FROM orders AS o
              JOIN order_items AS oi ON oi.order_id = o.id;
            `,
            explanation: '10 笔订单连接明细后变成 13 行：有 3 笔订单各包含两件商品。两个数字不相等，说明结果的粒度已经从“订单”变成了“订单明细”。',
            preset: {
              status: 'success',
              table: { columns: ['joined_rows', 'distinct_orders'], rows: [[13, 10]] },
            },
          },
        ],
        tags: ['粒度检查'],
      },
      {
        id: 'sql-fanout-fix',
        title: '每位客户的消费金额与购买件数',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '连接后直接求和',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT c.name,
                     SUM(o.amount)    AS total_amount,
                     SUM(oi.quantity) AS units
              FROM customers AS c
              JOIN orders      AS o  ON o.customer_id = c.id
              JOIN order_items AS oi ON oi.order_id = o.id
              WHERE o.status = 'paid'
              GROUP BY c.id, c.name
              ORDER BY c.id;
            `,
            explanation: '订单 101、105、106 各有两条明细，它们的订单金额被加了两次：张三实际消费 446.00，这里却算成了 704.00。',
            preset: {
              status: 'success',
              table: {
                columns: ['name', 'total_amount', 'units'],
                rows: [
                  ['张三', '704.00', 4],
                  ['李四', '1754.00', 4],
                  ['王五', '118.00', 2],
                  ['赵六', '2196.00', 2],
                ],
              },
            },
          },
          {
            id: 'good',
            label: '先聚合明细再连接',
            kind: 'good',
            language: 'sql',
            code: code`
              SELECT c.name,
                     SUM(o.amount) AS total_amount,
                     SUM(i.units)  AS units
              FROM customers AS c
              JOIN orders AS o ON o.customer_id = c.id
              JOIN (
                  SELECT order_id, SUM(quantity) AS units
                  FROM order_items
                  GROUP BY order_id
              ) AS i ON i.order_id = o.id
              WHERE o.status = 'paid'
              GROUP BY c.id, c.name
              ORDER BY c.id;
            `,
            explanation: '子查询先把明细汇总成“每笔订单一行”，再与订单连接，粒度一致，金额不再重复。',
            preset: {
              status: 'success',
              table: {
                columns: ['name', 'total_amount', 'units'],
                rows: [
                  ['张三', '446.00', 4],
                  ['李四', '1426.00', 4],
                  ['王五', '118.00', 2],
                  ['赵六', '1098.00', 2],
                ],
              },
            },
          },
        ],
        tags: ['先聚合再连接'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-joins', focus: '回顾 INNER JOIN 的匹配规则后再阅读本节示例' }],
    references: [{ resourceId: 'res-mode-sql', focus: 'SQL Joins with Comparison Operators 与 Joining on Multiple Keys 两课' }],
    caseIds: [],
    pitfalls: [
      {
        title: '用 SUM(DISTINCT 金额) 掩盖重复',
        description: '把 SUM(o.amount) 改成 SUM(DISTINCT o.amount) 似乎“修好了”，但两笔金额恰好相同的不同订单会被合并成一笔，结果反而更隐蔽地出错。',
        fix: '从数据粒度入手：先把“多”的一侧聚合到订单粒度，再连接求和。',
      },
      {
        title: '连接多个“多”侧表',
        description: '订单同时连接明细表和支付流水表时，两边的行会两两组合（2 条明细 × 3 条流水 = 6 行），金额与件数都会被放大。',
        fix: '分别把每个“多”侧表聚合到订单粒度，再与订单表连接。',
      },
    ],
    checklist: [
      { id: 'detect-fanout', text: '能用 COUNT(*) 与 COUNT(DISTINCT 主键) 判断连接后粒度是否改变' },
      { id: 'fix-fanout', text: '能用“先聚合再连接”修正重复计算' },
    ],
  },
];

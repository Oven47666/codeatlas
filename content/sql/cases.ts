import { code, type ICaseStudy } from '@/types';
import { SHOP_SAMPLE_SQL } from './datasets';

const SHOP_SETUP = { language: 'sql' as const, filename: 'shop.sql', code: SHOP_SAMPLE_SQL };

const REVIEW_ROWS = code`
  INSERT INTO reviews (id, order_id, product_id, customer_id, rating, content, status, created_at) VALUES
      (1, 101, 1, 1, 5, '手感很好，声音小', 'approved', '2026-10-06 10:00:00'),
      (2, 101, 2, 1, 4, '续航不错',         'approved', '2026-10-06 10:05:00'),
      (3, 102, 3, 2, 5, '降噪效果明显',     'approved', '2026-10-09 20:30:00'),
      (4, 105, 1, 2, 3, '键帽有点打滑',     'pending',  '2026-11-15 09:12:00'),
      (5, 106, 3, 4, 2, '佩戴久了耳朵疼',   'approved', '2026-11-14 18:40:00'),
      (6, 106, 1, 4, 5, '办公很安静',       'approved', '2026-11-14 18:45:00'),
      (7, 110, 1, 2, 4, '第二次购买',       'approved', '2026-12-10 08:00:00');
`;

const REVIEW_QUERY = code`
  EXPLAIN QUERY PLAN
  SELECT id, rating, content, created_at
  FROM reviews
  WHERE product_id = 1
    AND status = 'approved'
  ORDER BY created_at DESC
  LIMIT 3;
`;

export const cases: ICaseStudy[] = [
  {
    id: 'sql-case-city-sales',
    subjectId: 'sql',
    title: '城市销售日报：分组统计与筛选',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 30,
    businessContext:
      '运营团队每天早上需要一张城市维度的销售日报：每个城市的已支付订单数、销售额和客单价。为了集中预算，只关注销售额不低于 150 元的城市，并按销售额从高到低排列。',
    requirements: [
      '只统计 status 为 paid 的订单',
      '按城市输出订单数、销售额与客单价（保留两位小数）',
      '只保留销售额不低于 150 的城市',
      '按销售额从高到低排序',
    ],
    hints: [
      '先用 WHERE 过滤订单状态，再 GROUP BY city',
      '客单价可以用 AVG(amount)，也可以用 SUM(amount) / COUNT(*)',
      '筛选聚合结果要用 HAVING 而不是 WHERE',
      'ROUND(x, 2) 保留两位小数',
    ],
    relatedLessonIds: ['sql-group-by'],
    techStack: ['SQL（PostgreSQL / MySQL / SQLite 通用写法）'],
    setupCode: {
      language: 'sql',
      filename: 'setup.sql',
      code: code`
        CREATE TABLE orders (
            id      INTEGER PRIMARY KEY,
            city    TEXT           NOT NULL,
            amount  NUMERIC(10, 2) NOT NULL,
            status  TEXT           NOT NULL
        );

        INSERT INTO orders (id, city, amount, status) VALUES
            (1, '上海', 120.00, 'paid'),
            (2, '北京',  85.50, 'paid'),
            (3, '上海',  60.00, 'cancelled'),
            (4, '深圳', 230.00, 'paid'),
            (5, '北京', 199.00, 'paid'),
            (6, '杭州',  99.90, 'paid'),
            (7, '深圳', 150.00, 'refunded');
      `,
    },
    starterCode: {
      language: 'sql',
      filename: 'daily_report.sql',
      code: code`
        -- TODO: 按城市统计已支付订单的订单数、销售额与客单价，
        --       只保留销售额不低于 150 的城市，并按销售额降序排列
        SELECT city
        FROM orders;
      `,
    },
    solutionCode: {
      language: 'sql',
      filename: 'daily_report.sql',
      code: code`
        SELECT city,
               COUNT(*)              AS order_count,
               SUM(amount)           AS total_amount,
               ROUND(AVG(amount), 2) AS avg_amount
        FROM orders
        WHERE status = 'paid'
        GROUP BY city
        HAVING SUM(amount) >= 150
        ORDER BY total_amount DESC;
      `,
    },
    expectedOutput: {
      status: 'success',
      table: {
        columns: ['city', 'order_count', 'total_amount', 'avg_amount'],
        rows: [
          ['北京', 2, '284.50', '142.25'],
          ['深圳', 1, '230.00', '230.00'],
        ],
      },
    },
    reviewNotes: [
      '先用 WHERE 排除已取消、已退款的订单再分组，统计口径才正确。',
      'HAVING 中重复写 SUM(amount) 而不是引用别名 total_amount，是为了兼容 PostgreSQL；MySQL 与 SQLite 允许在 HAVING 中使用别名。',
      '金额使用 NUMERIC / DECIMAL 类型存储，避免浮点误差影响财务报表。',
    ],
    tags: ['分组统计', '报表'],
  },
  {
    id: 'sql-case-customer-orders',
    subjectId: 'sql',
    title: '客户消费画像：识别活跃、沉睡与未转化客户',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 40,
    businessContext:
      '运营团队准备在 12 月中旬做一次唤醒活动，需要一份客户清单：每位客户的已支付订单数、累计消费与最近一次下单日期，并按最近的购买情况把客户分为“活跃”“沉睡”“未转化”三类，分别推送不同的优惠券。今天是 2026-12-14。',
    requirements: [
      '每位客户输出一行：姓名、城市、已支付订单数、已支付金额、最近一次已支付订单的日期',
      '从未有过已支付订单的客户也必须出现，订单数与金额显示为 0',
      '客户状态：2026-11-15 及之后有已支付订单为“活跃”，有过已支付订单但此后没有为“沉睡”，从未支付为“未转化”',
      '按已支付金额从高到低排序，金额相同时按客户 id 升序',
    ],
    hints: [
      '以 customers 为左表 LEFT JOIN orders，才能保留没有订单的客户',
      '“只统计已支付订单”的条件要写在 ON 中，写在 WHERE 中会把未转化客户过滤掉',
      '统计订单数用 COUNT(o.id)，没有匹配的客户会得到 0',
      '客户状态可以用 CASE 判断 MAX(o.order_date) 与 COUNT(o.id)',
    ],
    relatedLessonIds: ['sql-inner-join', 'sql-left-join'],
    techStack: ['SQL（PostgreSQL / MySQL / SQLite 通用写法）'],
    setupCode: SHOP_SETUP,
    starterCode: {
      language: 'sql',
      filename: 'customer_profile.sql',
      code: code`
        -- TODO: 以客户为主表关联已支付订单，补全统计列与客户状态
        SELECT c.name,
               c.city
        FROM customers AS c
        ORDER BY c.id;
      `,
    },
    solutionCode: {
      language: 'sql',
      filename: 'customer_profile.sql',
      code: code`
        SELECT c.name,
               c.city,
               COUNT(o.id)                AS paid_orders,
               COALESCE(SUM(o.amount), 0) AS paid_amount,
               MAX(o.order_date)          AS last_paid_date,
               CASE
                   WHEN MAX(o.order_date) >= '2026-11-15' THEN '活跃'
                   WHEN COUNT(o.id) > 0                   THEN '沉睡'
                   ELSE '未转化'
               END                        AS customer_status
        FROM customers AS c
        LEFT JOIN orders AS o
               ON o.customer_id = c.id
              AND o.status = 'paid'
        GROUP BY c.id, c.name, c.city
        ORDER BY paid_amount DESC, c.id;
      `,
    },
    expectedOutput: {
      status: 'success',
      table: {
        columns: ['name', 'city', 'paid_orders', 'paid_amount', 'last_paid_date', 'customer_status'],
        rows: [
          ['李四', '北京', 3, '1426.00', '2026-12-08', '活跃'],
          ['赵六', '深圳', 1, '1098.00', '2026-11-11', '沉睡'],
          ['张三', '上海', 3, '446.00', '2026-11-25', '活跃'],
          ['王五', '上海', 1, '118.00', '2026-12-01', '活跃'],
          ['孙七', '杭州', 0, '0', null, '未转化'],
        ],
      },
    },
    reviewNotes: [
      '赵六在 12 月 3 日有一笔订单，但已经退款，不计入已支付口径，所以被归为“沉睡”，这正是要把状态条件写进 ON 的原因。',
      '孙七没有任何订单，MAX(o.order_date) 为 NULL，与日期比较的结果是 UNKNOWN，CASE 会继续检查后续分支，最终落入 ELSE。',
      'GROUP BY 中同时写了 c.id：两位客户重名时也不会被错误地合并。',
      '实际项目中“今天”的日期应取自 CURRENT_DATE 等函数或由程序传入参数，这里写成常量是为了让结果可复现。',
    ],
    tags: ['客户分层', 'LEFT JOIN', 'CASE'],
  },
  {
    id: 'sql-case-ecommerce-analysis',
    subjectId: 'sql',
    title: '电商订单多维分析：品类月度贡献、排名与环比',
    difficulty: 'intermediate',
    track: 'full',
    estimatedMinutes: 60,
    businessContext:
      '品类经理在月度复盘会上需要一张表：每个月每个品类的销售额、占当月总销售额的比例、在当月的排名，以及与该品类上个月销售额的对比，用来判断哪些品类在增长、哪些在萎缩。',
    requirements: [
      '只统计已支付订单，销售额按订单明细的成交单价 × 数量计算',
      '输出月份（YYYY-MM）、品类、销售额',
      '计算品类销售额占当月总销售额的百分比，保留一位小数',
      '计算品类在当月的销售额排名，并列时名次相同',
      '给出同一品类上个月的销售额，没有上月数据时为空',
      '按月份升序、当月排名升序排列',
    ],
    hints: [
      '先用 CTE 把明细汇总到“月份 × 品类”粒度，再在外层计算窗口指标',
      '当月占比：SUM(revenue) OVER (PARTITION BY 月份)',
      '允许并列的排名用 RANK()',
      '上月销售额：LAG(revenue) OVER (PARTITION BY 品类 ORDER BY 月份)',
    ],
    relatedLessonIds: ['sql-cte', 'sql-window-functions', 'sql-window-ranking', 'sql-window-lag-lead'],
    techStack: ['PostgreSQL（SQLite 中把 to_char 换成 strftime(\'%Y-%m\', …)，MySQL 中换成 DATE_FORMAT）'],
    setupCode: SHOP_SETUP,
    starterCode: {
      language: 'sql',
      filename: 'category_monthly.sql',
      code: code`
        WITH monthly_category AS (
            -- TODO: 汇总每个月、每个品类的已支付销售额
            SELECT NULL AS order_month, NULL AS category, 0 AS revenue
        )
        -- TODO: 计算当月占比、当月排名与上月销售额
        SELECT order_month, category, revenue
        FROM monthly_category;
      `,
    },
    solutionCode: {
      language: 'sql',
      filename: 'category_monthly.sql',
      code: code`
        WITH monthly_category AS (
            SELECT to_char(o.order_date, 'YYYY-MM')  AS order_month,
                   p.category,
                   SUM(oi.quantity * oi.unit_price) AS revenue
            FROM orders AS o
            JOIN order_items AS oi ON oi.order_id = o.id
            JOIN products    AS p  ON p.id = oi.product_id
            WHERE o.status = 'paid'
            GROUP BY to_char(o.order_date, 'YYYY-MM'), p.category
        )
        SELECT order_month,
               category,
               revenue,
               ROUND(revenue * 100.0 / SUM(revenue) OVER (PARTITION BY order_month), 1) AS month_share_pct,
               RANK() OVER (PARTITION BY order_month ORDER BY revenue DESC)             AS rank_in_month,
               LAG(revenue) OVER (PARTITION BY category ORDER BY order_month)           AS prev_month_revenue
        FROM monthly_category
        ORDER BY order_month, rank_in_month;
      `,
    },
    expectedOutput: {
      status: 'success',
      table: {
        columns: ['order_month', 'category', 'revenue', 'month_share_pct', 'rank_in_month', 'prev_month_revenue'],
        rows: [
          ['2026-10', '音频', '899.00', '73.9', 1, null],
          ['2026-10', '外设', '317.00', '26.1', 2, null],
          ['2026-11', '音频', '899.00', '57.8', 1, '899.00'],
          ['2026-11', '外设', '398.00', '25.6', 2, '317.00'],
          ['2026-11', '配件', '258.00', '16.6', 3, null],
          ['2026-12', '外设', '317.00', '100.0', 1, '398.00'],
        ],
      },
    },
    reviewNotes: [
      '按成交单价而不是商品表的当前价格计算，商品调价后历史报表才不会变化。',
      '三个窗口函数的 PARTITION BY 各不相同：占比与排名按月份分区，上月对比按品类分区，这是一条查询里同时回答多个问题的关键。',
      '配件 10 月没有销售，11 月的上月销售额为空而不是 0；如果报表要求显示 0，需要先用“月份 × 品类”的完整组合 LEFT JOIN 汇总结果。',
      '音频 12 月没有销售，结果中也就没有这一行。要发现“销量归零”的品类，同样需要补全组合后再比较。',
    ],
    tags: ['窗口函数', '品类分析', '月度复盘'],
  },
  {
    id: 'sql-case-retention-funnel',
    subjectId: 'sql',
    title: '用户转化漏斗与次月留存',
    difficulty: 'intermediate',
    track: 'full',
    estimatedMinutes: 60,
    businessContext:
      '增长团队想知道新用户在哪一步流失最多：从注册到下单、支付、复购，每一步还剩多少人；同时关注 11 月支付过的客户在 12 月是否再次支付（次月留存）。结果用于决定下一季度把预算投向拉新、转化还是留存。',
    requirements: [
      '漏斗依次为：注册（全部客户）→ 下单（有任意订单）→ 支付（有已支付订单）→ 复购（已支付订单不少于 2 笔）→ 次月留存（11 月与 12 月都有已支付订单）',
      '输出步骤序号、步骤名称与人数',
      '计算每一步相对于注册人数的整体转化率，以及相对于上一步的步骤转化率，均保留一位小数',
      '第一步没有上一步，步骤转化率为空',
    ],
    hints: [
      '先用 LEFT JOIN 按客户统计订单数与已支付订单数，没下过单的客户也要保留',
      '“已支付订单数”可以用 COUNT(CASE WHEN status = \'paid\' THEN 1 END)',
      '次月留存可以用 INTERSECT 求两个月已支付客户的交集',
      '用 UNION ALL 把各步骤拼成一张表，再用 FIRST_VALUE 与 LAG 计算转化率',
    ],
    relatedLessonIds: ['sql-cte', 'sql-conditional-aggregation', 'sql-set-operations', 'sql-window-frames'],
    techStack: ['SQL（PostgreSQL / SQLite 通用写法；MySQL 需 8.0.31 及以上版本以支持 INTERSECT）'],
    setupCode: SHOP_SETUP,
    starterCode: {
      language: 'sql',
      filename: 'funnel.sql',
      code: code`
        WITH customer_stats AS (
            -- TODO: 每位客户一行，统计全部订单数与已支付订单数
            SELECT id FROM customers
        )
        -- TODO: 拼出漏斗各步骤的人数，并计算整体转化率与步骤转化率
        SELECT COUNT(*) AS users
        FROM customer_stats;
      `,
    },
    solutionCode: {
      language: 'sql',
      filename: 'funnel.sql',
      code: code`
        WITH customer_stats AS (
            SELECT c.id,
                   COUNT(o.id)                                   AS all_orders,
                   COUNT(CASE WHEN o.status = 'paid' THEN 1 END) AS paid_orders
            FROM customers AS c
            LEFT JOIN orders AS o ON o.customer_id = c.id
            GROUP BY c.id
        ),
        retained AS (
            SELECT customer_id FROM orders
            WHERE status = 'paid' AND order_date >= '2026-11-01' AND order_date < '2026-12-01'
            INTERSECT
            SELECT customer_id FROM orders
            WHERE status = 'paid' AND order_date >= '2026-12-01' AND order_date < '2027-01-01'
        ),
        funnel AS (
            SELECT 1 AS step, '注册' AS stage, COUNT(*) AS users FROM customer_stats
            UNION ALL
            SELECT 2, '下单', COUNT(*) FROM customer_stats WHERE all_orders > 0
            UNION ALL
            SELECT 3, '支付', COUNT(*) FROM customer_stats WHERE paid_orders > 0
            UNION ALL
            SELECT 4, '复购', COUNT(*) FROM customer_stats WHERE paid_orders >= 2
            UNION ALL
            SELECT 5, '次月留存', COUNT(*) FROM retained
        )
        SELECT step,
               stage,
               users,
               ROUND(users * 100.0 / FIRST_VALUE(users) OVER (ORDER BY step), 1) AS overall_pct,
               ROUND(users * 100.0 / LAG(users) OVER (ORDER BY step), 1)         AS step_pct
        FROM funnel
        ORDER BY step;
      `,
    },
    expectedOutput: {
      status: 'success',
      table: {
        columns: ['step', 'stage', 'users', 'overall_pct', 'step_pct'],
        rows: [
          [1, '注册', 5, '100.0', null],
          [2, '下单', 4, '80.0', '80.0'],
          [3, '支付', 4, '80.0', '100.0'],
          [4, '复购', 2, '40.0', '50.0'],
          [5, '次月留存', 1, '20.0', '50.0'],
        ],
      },
    },
    reviewNotes: [
      '王五唯一的 11 月订单被取消了，但他在 12 月完成了支付，所以“下单”与“支付”都算他；漏斗按客户去重，而不是按订单计数。',
      '复购到次月留存的流失最值得关注：11 月支付的 3 位客户中只有李四在 12 月再次支付。',
      'FIRST_VALUE 与 LAG 都基于 ORDER BY step 定义的窗口；漏斗表只有几行，窗口函数的开销可以忽略。',
      '真实业务中的“注册”往往来自独立的事件表，人数口径（是否剔除测试账号、是否限定注册时间段）要和业务方事先对齐。',
    ],
    tags: ['漏斗', '留存', '转化率'],
  },
  {
    id: 'sql-case-schema-tuning',
    subjectId: 'sql',
    title: '商品评价：表结构设计与慢查询优化',
    difficulty: 'advanced',
    track: 'full',
    estimatedMinutes: 75,
    businessContext:
      '商城要上线商品评价功能：买家可以对已购买的商品打分并写评价，评价需要审核后才能展示。商品详情页会频繁查询“某商品最近 3 条已审核的评价”。上线前请完成表结构设计，并确保这条高频查询既不全表扫描，也不需要额外排序。',
    requirements: [
      '评价关联订单、商品与客户，三者都要有外键约束',
      '评分只能是 1～5 的整数，评价内容与状态不能为空',
      '同一笔订单中的同一件商品只能评价一次',
      '为“某商品最近 3 条已审核评价”的查询设计索引',
      '用执行计划证明查询走了索引，并且不再出现 USE TEMP B-TREE FOR ORDER BY',
    ],
    hints: [
      '“只能评价一次”用 UNIQUE (order_id, product_id) 表达',
      '联合索引的列顺序：先放等值条件的列，再放排序列',
      '索引按 created_at 升序存储，数据库可以反向扫描来满足 ORDER BY created_at DESC',
      '优化前先执行一次 EXPLAIN QUERY PLAN，记录 SCAN 与 USE TEMP B-TREE，对比优化后的结果',
    ],
    relatedLessonIds: ['sql-normalization', 'sql-er-design', 'sql-btree-index', 'sql-explain', 'sql-slow-query-tuning'],
    techStack: ['SQLite（执行计划格式）', 'DDL 在 PostgreSQL 与 MySQL 中同样适用'],
    setupCode: SHOP_SETUP,
    starterCode: {
      language: 'sql',
      filename: 'reviews.sql',
      code: `${code`
        -- TODO 1：补全约束（外键、评分范围、非空、同一订单中的同一商品只能评价一次）
        CREATE TABLE reviews (
            id          INTEGER PRIMARY KEY,
            order_id    INTEGER,
            product_id  INTEGER,
            customer_id INTEGER,
            rating      INTEGER,
            content     TEXT,
            status      VARCHAR(20),
            created_at  TIMESTAMP
        );
      `}\n\n${REVIEW_ROWS}\n\n${code`
        -- TODO 2：设计索引，让下面这条查询不再全表扫描、也不再额外排序
        -- 优化前的执行计划：SCAN reviews / USE TEMP B-TREE FOR ORDER BY
      `}\n${REVIEW_QUERY}`,
    },
    solutionCode: {
      language: 'sql',
      filename: 'reviews.sql',
      code: `${code`
        CREATE TABLE reviews (
            id          INTEGER PRIMARY KEY,
            order_id    INTEGER     NOT NULL REFERENCES orders (id),
            product_id  INTEGER     NOT NULL REFERENCES products (id),
            customer_id INTEGER     NOT NULL REFERENCES customers (id),
            rating      INTEGER     NOT NULL CHECK (rating BETWEEN 1 AND 5),
            content     TEXT        NOT NULL,
            status      VARCHAR(20) NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'approved', 'rejected')),
            created_at  TIMESTAMP   NOT NULL,
            UNIQUE (order_id, product_id)
        );
      `}\n\n${REVIEW_ROWS}\n\n${code`
        -- 等值条件列在前，排序列在后
        CREATE INDEX idx_reviews_product_status_time ON reviews (product_id, status, created_at);
      `}\n\n${REVIEW_QUERY}`,
    },
    expectedOutput: {
      status: 'success',
      table: {
        columns: ['detail'],
        rows: [['SEARCH reviews USING INDEX idx_reviews_product_status_time (product_id=? AND status=?)']],
      },
    },
    reviewNotes: [
      '执行计划中只剩一行 SEARCH：通过索引定位到“商品 1 + approved”的连续区间，并按 created_at 倒序读取前 3 条，不需要排序。去掉 EXPLAIN QUERY PLAN 执行查询，返回 id 为 7、6、1 的三条评价。',
      '把 status 放在 product_id 之后、created_at 之前：两个等值条件都能用上索引，排序列紧随其后，顺序才对得上。若写成 (product_id, created_at, status)，status 只能在扫描时逐行过滤。',
      'UNIQUE (order_id, product_id) 本身也会创建一个索引，可以加速“查询某订单的评价”；与订单明细表使用相同的组合，保证评价的一定是真实购买过的“订单—商品”。',
      '没有把商品名称、客户姓名冗余进评价表，展示时通过 JOIN 获取，符合第三范式；如果详情页压力很大，再考虑缓存或冗余字段。',
      'customer_id 可以由 order_id 推导出来，严格来说存在冗余；保留它是为了高效地查询“我的评价”，需要在写入时保证与订单的客户一致。',
    ],
    tags: ['表设计', '索引', '执行计划'],
  },
];

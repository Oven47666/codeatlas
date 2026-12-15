import { code, type ILesson } from '@/types';

export const modelingLessons: ILesson[] = [
  {
    id: 'sql-normalization',
    slug: 'normalization',
    subjectId: 'sql',
    moduleId: 'sql-mod-modeling',
    order: 1,
    title: '范式：消除冗余与更新异常',
    summary: '第一、第二、第三范式分别解决什么问题；如何把一张“宽表”拆分为多张职责单一的表，以及何时有意保留冗余。',
    keyTakeaway: '范式的核心是“一个事实只存一处”：客户的城市只存在客户表里，修改时只改一行。为保留历史或提升读取性能而冗余时，要清楚自己在做什么。',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    priority: 'advanced',
    tags: ['范式', '1NF', '2NF', '3NF', '冗余', '反范式'],
    prerequisites: ['sql-create-table', 'sql-inner-join'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-norm-wide-table',
        title: '订单宽表与拆分后的表结构',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '一张宽表存所有信息',
            kind: 'bad',
            language: 'sql',
            code: code`
              CREATE TABLE order_wide (
                  order_id      INTEGER,
                  customer_name VARCHAR(20),
                  customer_city VARCHAR(20),
                  products      VARCHAR(200),   -- 例如 '静音键盘,无线鼠标'
                  total_amount  NUMERIC(10, 2)
              );
            `,
            explanation:
              'products 一个格子里存了多个值，违反第一范式；客户姓名与城市随每笔订单重复存储，违反第三范式。客户搬家要改很多行（更新异常），删掉客户最后一笔订单，客户信息也随之消失（删除异常）。',
          },
          {
            id: 'good',
            label: '按实体拆分',
            kind: 'good',
            language: 'sql',
            code: code`
              CREATE TABLE customers (
                  id   INTEGER PRIMARY KEY,
                  name VARCHAR(20) NOT NULL,
                  city VARCHAR(20) NOT NULL
              );
              CREATE TABLE products (
                  id    INTEGER PRIMARY KEY,
                  name  VARCHAR(50)    NOT NULL,
                  price NUMERIC(10, 2) NOT NULL
              );
              CREATE TABLE orders (
                  id          INTEGER PRIMARY KEY,
                  customer_id INTEGER        NOT NULL REFERENCES customers (id),
                  amount      NUMERIC(10, 2) NOT NULL
              );
              CREATE TABLE order_items (
                  order_id   INTEGER        NOT NULL REFERENCES orders (id),
                  product_id INTEGER        NOT NULL REFERENCES products (id),
                  quantity   INTEGER        NOT NULL,
                  unit_price NUMERIC(10, 2) NOT NULL,
                  PRIMARY KEY (order_id, product_id)
              );
            `,
            explanation: '客户、商品、订单各自一张表，订单与商品的多对多关系由 order_items 表达。这就是本课程 shop.sql 示例库的结构。',
          },
        ],
        tags: ['宽表', '拆分'],
      },
      {
        id: 'sql-norm-1nf-query',
        title: '第一范式：按商品查找订单',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '在逗号分隔的字符串中模糊匹配',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT order_id
              FROM order_wide
              WHERE products LIKE '%键盘%';
            `,
            explanation: '“机械键盘”“键盘膜”也会被匹配到；前置 % 让索引失效；统计每种商品的销量更是要先在 SQL 中拆分字符串。',
          },
          {
            id: 'good',
            label: '通过明细表精确关联',
            kind: 'good',
            language: 'sql',
            code: code`
              SELECT DISTINCT oi.order_id
              FROM order_items AS oi
              JOIN products    AS p ON p.id = oi.product_id
              WHERE p.name = '静音键盘'
              ORDER BY oi.order_id;
            `,
            explanation: '每个“订单—商品”组合是 order_items 中独立的一行，精确匹配、可以走索引，统计销量也只是一次 GROUP BY。',
            preset: {
              status: 'success',
              table: { columns: ['order_id'], rows: [[101], [104], [105], [106], [110]] },
            },
          },
        ],
        tags: ['1NF'],
      },
      {
        id: 'sql-norm-snapshot',
        title: '有意的冗余：订单明细中的成交单价',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'price_snapshot.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              UPDATE products SET price = 179.00 WHERE id = 1;   -- 静音键盘降价

              SELECT oi.order_id,
                     oi.unit_price AS paid_price,
                     p.price       AS current_price
              FROM order_items AS oi
              JOIN products    AS p ON p.id = oi.product_id
              WHERE oi.product_id = 1
              ORDER BY oi.order_id;
            `,
            explanation: 'unit_price 看似与 products.price 重复，实际记录的是“成交那一刻的价格”这个独立事实。如果只引用商品表的当前价格，降价后所有历史订单的金额都会被改写。',
            preset: {
              status: 'success',
              table: {
                columns: ['order_id', 'paid_price', 'current_price'],
                rows: [
                  [101, '199.00', '179.00'],
                  [104, '199.00', '179.00'],
                  [105, '199.00', '179.00'],
                  [106, '199.00', '179.00'],
                  [110, '199.00', '179.00'],
                ],
              },
            },
          },
        ],
        tags: ['快照', '反范式'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-heima-mysql', focus: '基础篇「多表查询」开头的多表关系与表设计部分' }],
    references: [
      { resourceId: 'res-liaoxuefeng', focus: 'SQL 教程 › 关系模型' },
      { resourceId: 'res-pg-docs', focus: '5.4 节 Constraints 中的外键示例' },
    ],
    caseIds: ['sql-case-schema-tuning'],
    pitfalls: [
      {
        title: '在一个字段里存多个值',
        description: '用逗号分隔的字符串或 JSON 数组保存“一对多”的数据，后续的查询、统计、约束与索引都会变得困难。',
        fix: '为“多”的一侧单独建表，每个值一行，用外键关联。',
      },
      {
        title: '为了“少写 JOIN”而冗余',
        description: '把客户姓名复制到订单表中省掉一次连接，客户改名后两边数据不一致，而且没人知道哪一份是对的。',
        fix: '默认遵循第三范式；只有在报表、搜索等读多写少的场景，经过测量确认有必要时，才通过汇总表或物化视图有控制地冗余。',
      },
    ],
    checklist: [
      { id: 'nf-rules', text: '能用自己的话说出第一、二、三范式分别约束什么' },
      { id: 'split-wide', text: '能把一张含重复信息的宽表拆分为多张表' },
      { id: 'snapshot', text: '能区分“冗余数据”与“需要保留的历史快照”' },
    ],
  },
  {
    id: 'sql-er-design',
    slug: 'er-design',
    subjectId: 'sql',
    moduleId: 'sql-mod-modeling',
    order: 2,
    title: 'ER 图与表结构设计',
    summary: '用实体—关系图梳理业务对象及其关系，再把一对一、一对多、多对多关系落地为表、主键与外键。',
    keyTakeaway: '一对多：外键放在“多”的一侧；多对多：新建关联表，以两个外键组成联合主键；一对一：用相同的主键或带唯一约束的外键。',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    priority: 'advanced',
    tags: ['ER 图', '实体关系', '多对多', '关联表', '表设计'],
    prerequisites: ['sql-normalization'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-er-diagram',
        title: '电商示例库的实体关系',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'shop-er.txt',
            kind: 'neutral',
            language: 'text',
            code: code`
              customers 1 ──< orders 1 ──< order_items >── 1 products
                  │
                  └── referrer_id ──> customers（自关联：一位客户可以推荐多位客户）

              读法：
              - 一位客户可以有多笔订单，一笔订单只属于一位客户       → 一对多，外键 orders.customer_id
              - 一笔订单包含多种商品，一种商品出现在多笔订单中       → 多对多，关联表 order_items
              - order_items 的主键是 (order_id, product_id)          → 同一订单中同一商品只占一行
            `,
            explanation: '“1 ──<”表示一对多（鸦脚一侧是“多”）。画 ER 图时先列出名词（实体），再用“一个 A 有几个 B”逐对确认关系的基数。',
          },
        ],
        tags: ['ER 图'],
      },
      {
        id: 'sql-er-many-to-many',
        title: '多对多：商品与标签',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'product_tags.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              CREATE TABLE tags (
                  id   INTEGER PRIMARY KEY,
                  name VARCHAR(20) NOT NULL UNIQUE
              );

              CREATE TABLE product_tags (
                  product_id INTEGER NOT NULL REFERENCES products (id),
                  tag_id     INTEGER NOT NULL REFERENCES tags (id),
                  PRIMARY KEY (product_id, tag_id)
              );

              INSERT INTO tags (id, name) VALUES (1, '无线'), (2, '办公'), (3, '降噪');
              INSERT INTO product_tags (product_id, tag_id) VALUES (1, 2), (2, 1), (2, 2), (3, 1), (3, 3);

              SELECT p.name AS product, COUNT(pt.tag_id) AS tag_count
              FROM products AS p
              LEFT JOIN product_tags AS pt ON pt.product_id = p.id
              GROUP BY p.id, p.name
              ORDER BY p.id;
            `,
            explanation: '联合主键 (product_id, tag_id) 防止同一商品重复打上同一个标签。需要“按标签找商品”时，再为 tag_id 单独建索引。',
            preset: {
              status: 'success',
              table: {
                columns: ['product', 'tag_count'],
                rows: [
                  ['静音键盘', 1],
                  ['无线鼠标', 2],
                  ['降噪耳机', 2],
                  ['显示器支架', 0],
                ],
              },
            },
          },
        ],
        tags: ['多对多', '联合主键'],
      },
      {
        id: 'sql-er-one-to-one',
        title: '一对一：拆出不常用的客户资料',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'customer_profiles.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              CREATE TABLE customer_profiles (
                  customer_id INTEGER PRIMARY KEY REFERENCES customers (id),  -- 既是主键也是外键
                  birthday    DATE,
                  bio         TEXT,
                  avatar_url  VARCHAR(500)
              );
            `,
            explanation: '主键同时引用 customers.id，保证每位客户最多一份资料。把大字段和低频字段拆出去，能让高频查询的主表保持精简。',
          },
        ],
        tags: ['一对一'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-hanshunping-mysql', focus: '表设计与多表关系相关章节' }],
    references: [
      { resourceId: 'res-postgresqltutorial', focus: 'PostgreSQL Foreign Key 一节' },
      { resourceId: 'res-pg-docs', focus: '5.5.5 节 Foreign Keys' },
    ],
    caseIds: ['sql-case-schema-tuning'],
    pitfalls: [
      {
        title: '把外键放在“一”的一侧',
        description: '在客户表中加 order_id 列表示订单关系，一位客户只能关联一笔订单，或者被迫把客户信息复制成多行。',
        fix: '一对多关系中，外键总是放在“多”的一侧（orders.customer_id）。',
      },
      {
        title: '关联表只有自增 id，没有唯一约束',
        description: '关联表只用一个自增 id 做主键，同一组 (product_id, tag_id) 可以被重复插入，统计时出现重复计数。',
        fix: '以两个外键组成联合主键，或至少为它们加上唯一约束。',
      },
    ],
    checklist: [
      { id: 'draw-er', text: '能为一个小型业务画出 ER 图并标出关系基数' },
      { id: 'map-relations', text: '能把一对一、一对多、多对多关系分别落地为表结构' },
    ],
  },
  {
    id: 'sql-views',
    slug: 'views',
    subjectId: 'sql',
    moduleId: 'sql-mod-modeling',
    order: 3,
    title: '视图与物化视图',
    summary: '视图把常用查询保存为“虚拟表”，统一口径、简化查询并控制可见列；物化视图把结果存下来，用空间换查询速度。',
    keyTakeaway: '普通视图不存数据，每次查询都会重新执行定义它的 SQL；物化视图存储结果，查询快但需要刷新，数据存在延迟。',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    priority: 'advanced',
    tags: ['VIEW', '物化视图', '口径统一', '权限'],
    prerequisites: ['sql-left-join', 'sql-er-design'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-view-customer-sales',
        title: '把“客户消费汇总”定义为视图',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'customer_sales.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              CREATE VIEW customer_sales AS
              SELECT c.id                       AS customer_id,
                     c.name,
                     COUNT(o.id)                AS paid_orders,
                     COALESCE(SUM(o.amount), 0) AS paid_amount
              FROM customers AS c
              LEFT JOIN orders AS o
                     ON o.customer_id = c.id
                    AND o.status = 'paid'
              GROUP BY c.id, c.name;

              SELECT name, paid_orders, paid_amount
              FROM customer_sales
              WHERE paid_orders >= 2
              ORDER BY paid_amount DESC;
            `,
            explanation: '“已支付”的口径只在视图中定义一次，报表、接口与临时分析都查询这个视图，就不会出现各算各的情况。',
            preset: {
              status: 'success',
              table: {
                columns: ['name', 'paid_orders', 'paid_amount'],
                rows: [
                  ['李四', 3, '1426.00'],
                  ['张三', 3, '446.00'],
                ],
              },
            },
          },
        ],
        tags: ['CREATE VIEW'],
      },
      {
        id: 'sql-view-materialized',
        title: '物化视图与替代方案',
        layout: 'tabs',
        variants: [
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE MATERIALIZED VIEW daily_sales AS
              SELECT order_date, COUNT(*) AS paid_orders, SUM(amount) AS revenue
              FROM orders
              WHERE status = 'paid'
              GROUP BY order_date;

              -- CONCURRENTLY 刷新期间不阻塞查询，但要求物化视图上有唯一索引
              CREATE UNIQUE INDEX daily_sales_date_idx ON daily_sales (order_date);
              REFRESH MATERIALIZED VIEW CONCURRENTLY daily_sales;
            `,
          },
          {
            id: 'mysql-sqlite',
            label: 'MySQL / SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              -- 没有物化视图：用汇总表 + 定时任务重建代替
              CREATE TABLE daily_sales (
                  order_date  DATE PRIMARY KEY,
                  paid_orders INTEGER        NOT NULL,
                  revenue     NUMERIC(12, 2) NOT NULL
              );

              -- 由定时任务在事务中执行：先清空再写入
              DELETE FROM daily_sales;
              INSERT INTO daily_sales (order_date, paid_orders, revenue)
              SELECT order_date, COUNT(*), SUM(amount)
              FROM orders
              WHERE status = 'paid'
              GROUP BY order_date;
            `,
          },
        ],
        tags: ['物化视图', '汇总表'],
      },
      {
        id: 'sql-view-security',
        title: '用视图限制可见列',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'PostgreSQL',
            kind: 'neutral',
            language: 'sql',
            code: code`
              CREATE VIEW customer_public AS
              SELECT id, name, city      -- 不暴露推荐关系、注册时间等字段
              FROM customers;

              CREATE ROLE analyst LOGIN;
              GRANT SELECT ON customer_public TO analyst;   -- 只授权视图，不授权底层表
            `,
            explanation: '分析账号只能看到视图中的三列。MySQL 中对应的写法是 CREATE USER 与 GRANT SELECT ON 库名.customer_public TO …；SQLite 没有用户与权限体系。',
          },
        ],
        tags: ['权限', 'GRANT'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-heima-mysql', focus: '进阶篇「视图」章节' }],
    references: [
      { resourceId: 'res-pg-docs', focus: 'SQL Commands › CREATE VIEW 与 CREATE MATERIALIZED VIEW' },
      { resourceId: 'res-postgresqltutorial', focus: 'PostgreSQL Views 章节' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '视图层层嵌套',
        description: '视图引用视图、再被另一个视图引用，最终执行的 SQL 极其复杂，性能问题难以定位，修改一个底层视图会波及一大片。',
        fix: '视图嵌套控制在一两层；复杂的口径用 CTE 写在一个视图里，并为视图写好注释说明口径。',
      },
      {
        title: '忘记刷新物化视图',
        description: '物化视图只在刷新时更新，报表数据停留在上次刷新的时刻，却没有任何提示。',
        fix: '用定时任务按业务能接受的延迟刷新，并在报表上标注“数据截至”时间。',
      },
    ],
    checklist: [
      { id: 'create-view', text: '能把常用的统计口径定义为视图' },
      { id: 'mat-view', text: '能说出普通视图与物化视图在存储与时效上的差异' },
    ],
  },
  {
    id: 'sql-oltp-vs-olap',
    slug: 'oltp-vs-olap',
    subjectId: 'sql',
    moduleId: 'sql-mod-modeling',
    order: 4,
    title: 'OLTP 与 OLAP：行存事务建模 vs 列存星型数仓',
    summary: '为什么同一套表结构不能既抗住每秒上万笔下单事务，又在 0.5 秒内汇总全年十亿行明细？彻底厘清行式存储与列式存储、第三范式与星型模型（事实表 + 维度表）的核心分野。',
    keyTakeaway:
      'OLTP 用“行存 + 第三范式 + 短事务”守护写入一致性与点查延迟；OLAP 用“列存 + 星型模型（事实表 × 维度表）+ 批量追加”换取跨亿行聚合吞吐，两者必须物理隔离。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'advanced',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['OLTP', 'OLAP', '星型模型', '事实表', '维度表', '列式存储'],
    prerequisites: ['sql-normalization', 'sql-views'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-star-schema-demo',
        title: '从 OLTP 业务多表映射为 OLAP 星型模型（事实表 + 维度表）',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'star_schema.sql',
            kind: 'neutral',
            language: 'sql',
            filename: 'star_schema.sql',
            code: code`
              -- 维度表（dim_）：描述“谁、什么、哪里”，行数少、属性宽，适度反范式合并层级
              CREATE VIEW dim_product AS
              SELECT id AS product_key, name AS product_name, category
              FROM products;

              -- 事实表（fact_）：记录每一次业务度量事件，明确声明最细表粒度（一行 = 一条已支付订单明细）
              CREATE VIEW fact_order_item_sales AS
              SELECT oi.order_id,
                     oi.product_id                    AS product_key,
                     o.customer_id                    AS customer_key,
                     o.order_date                     AS date_key,
                     oi.quantity,
                     oi.unit_price,
                     oi.quantity * oi.unit_price      AS net_revenue
              FROM order_items AS oi
              JOIN orders AS o ON o.id = oi.order_id
              WHERE o.status = 'paid';

              SELECT d.category, SUM(f.quantity) AS units, SUM(f.net_revenue) AS revenue
              FROM fact_order_item_sales AS f
              JOIN dim_product           AS d ON d.product_key = f.product_key
              GROUP BY d.category
              ORDER BY revenue DESC;
            `,
            explanation: '星型模型以一张粒度极度清晰的中心事实表连接外围一层扁平维度表，既大幅减少 JOIN 层数，又让分析师和 Text-to-SQL 一眼认清度量列（net_revenue）与分组维度列（category）。',
            preset: {
              status: 'success',
              table: {
                columns: ['category', 'units', 'revenue'],
                rows: [
                  ['音频', 2, 1798],
                  ['外设', 8, 1032],
                  ['配件', 2, 258],
                ],
              },
            },
          },
        ],
        tags: ['星型模型', '事实表', '维度表'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-cmu-intro-db', focus: '行存（NSM）与列存（DSM）存储布局及 OLTP vs OLAP 工作负载对比' }],
    references: [
      { resourceId: 'res-duckdb-docs', focus: 'Why DuckDB：列式向量化执行引擎为何适合 OLAP 聚合' },
      { resourceId: 'res-pg-docs', focus: '并发控制与物化视图章节' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '在一张事实表里混放两种不同粒度的行',
        description: '既存订单明细行又存订单级优惠汇总行，一旦直接 SUM(net_revenue) 就会把汇总行重复算进去。',
        fix: '每张事实表在建表第一天就必须写死唯一表粒度（例如“一行严格代表一个订单商品明细项”），绝不混存不同粒度的数据。',
      },
      {
        title: '在列式 OLAP 引擎里高频执行单行 UPDATE / DELETE',
        description: '列存引擎按大块压缩存储，单行随机修改需要重写整个数据块，吞吐会断崖式下跌。',
        fix: 'OLAP 数仓采用批量追加（Append-only）或按天分区整体覆盖写入，高频单行事务留在 PostgreSQL / MySQL 等 OLTP 库中。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请将给定的 OLTP 业务表结构重构为面向分析报表的星型模型（1 张中心事实表 + 若干维度表）：要求明确写出事实表的精确行粒度（Table Grain）、外键维度键以及可加性度量列（Additive Measures），并指出维度属性变更时的历史快照策略。',
      commonAiTraps: [
        'AI 常把单价、折扣率这类“不可直接跨行相加（Non-additive）”的比率列当成可累加指标直接 SUM',
        'AI 常忽略客户搬家等缓慢变化维（SCD），直接用维度表当前城市覆盖所有历史订单归属地',
      ],
      reviewChecklist: [
        '确认事实表有且仅有一种明确的行粒度声明',
        '确认度量列区分了可加指标（金额、件数）与不可直接相加指标（单价、比率）',
        '确认重度 OLAP 聚合查询不会直接指向线上高并发 OLTP 主库',
      ],
    },
    debugChallenge: {
      title: '找出这段数仓宽表聚合查询里的“不可加指标直接求和”错误',
      language: 'sql',
      buggyCode: code`
        -- fact_daily_shop 粒度：每家门店每天 1 行（含 orders_cnt、revenue、conversion_rate 转化率）
        SELECT city,
               SUM(revenue)         AS city_revenue,
               SUM(conversion_rate) AS city_conversion_rate
        FROM fact_daily_shop
        GROUP BY city;
      `,
      hint: '一家市中心门店转化率 40%，郊区门店转化率 35%，把两家店的转化率直接 SUM 加起来等于 75% 合理吗？即使改成 AVG 呢？',
      fixedCode: code`
        -- 比率属于不可加指标：事实表应存储分子（paid_visitors）与分母（total_visitors），聚合时重新相除
        SELECT city,
               SUM(revenue)                                                 AS city_revenue,
               ROUND(SUM(paid_visitors) * 100.0 / NULLIF(SUM(total_visitors), 0), 2) AS city_conversion_rate_pct
        FROM fact_daily_shop
        GROUP BY city;
      `,
      explanation:
        '比率、客单价、转化率统称不可加度量（Non-additive Measures）：SUM 会算出荒谬的超过 100% 数值，简单 AVG 也会因忽略各门店客流权重而失真；事实表必须保留原始分子与分母列，在任意汇总粒度上用 SUM(分子) / SUM(分母) 重算。',
    },
    checklist: [
      { id: 'oltp-olap-diff', text: '能从存储结构（行存/列存）、读写负载与范式设计三个维度对比 OLTP 与 OLAP' },
      { id: 'star-schema-grain', text: '能设计粒度单一的星型模型事实表并区分可加与不可加度量' },
    ],
  },
];

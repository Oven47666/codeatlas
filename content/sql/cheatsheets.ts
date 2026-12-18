import { code, type ICheatsheetSection } from '@/types';

/** 速查条目中带预设结果的示例，基于电商示例库 shop.sql（见 datasets.ts）。 */
const NEVER_ORDERED = {
  status: 'success' as const,
  table: { columns: ['id', 'name'], rows: [[5, '孙七']] },
};

const DATE_MATH_RESULT = {
  status: 'success' as const,
  table: {
    columns: ['plus_7d', 'days_left', 'month_start', 'order_year', 'order_month'],
    rows: [['2026-10-10', 89, '2026-10-01', 2026, '2026-10']],
  },
};

export const cheatsheets: ICheatsheetSection[] = [
  {
    id: 'sql-cs-safety',
    subjectId: 'sql',
    order: 0,
    title: 'SQL 安全与防删库保命红线',
    description: '执行写操作与使用 AI 生成 SQL 前的五条强制保命红线：同条件 SELECT 预检、事务包裹、参数化防注入、AI 只读权限隔离与大表防锁表。',
    entries: [
      {
        id: 'sql-cs-safe-dml-precheck',
        title: '红线 1 & 2：UPDATE / DELETE 前先同条件 SELECT 预检 + 事务包裹',
        description: '永远不要裸跑 UPDATE 或 DELETE：先把同一套 WHERE 条件写成 SELECT 核对影响行数，再放进显式事务中确认无误后 COMMIT。',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'safe_dml.sql',
            kind: 'good',
            language: 'sql',
            sqlRun: { mode: 'runnable', dataset: 'shop' },
            code: code`
              BEGIN;
              -- 在同一事务中记下待修改的主键、原值和行数（此处是单连接练习）
              SELECT id, customer_id, status, amount
              FROM orders
              WHERE status = 'cancelled'
                AND order_date < '2026-11-15';

              -- 第 2 步：按相同条件修改

              UPDATE orders
              SET amount = 0.00
              WHERE status = 'cancelled'
                AND order_date < '2026-11-15';

              -- SQLite：核对行数与主键；演练默认回滚
              SELECT changes() AS changed_rows;
              SELECT id, amount FROM orders
              WHERE status = 'cancelled' AND order_date < '2026-11-15';
              ROLLBACK;
            `,
            explanation: '演练不保留修改。正式执行时在同一事务内逐步核对主键、原值、行数与结果，全部符合预期才能提交。并发写入时使用合适的锁或旧值条件。',
          },
        ],
        tags: ['防删库', 'UPDATE', 'DELETE', '事务', 'ROLLBACK'],
        priority: 'core',
        relatedLessonIds: ['sql-update-delete', 'sql-transactions-acid'],
      },
      {
        id: 'sql-cs-param-anti-injection',
        title: '红线 3：参数化查询防 SQL 注入（严禁字符串拼接）',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: 'f-string 拼接（高危注入）',
            kind: 'bad',
            language: 'python',
            code: code`
              # 恶意输入 city = "上海' OR '1'='1" 时条件恒为真，整表数据泄露甚至被拖库
              sql = f"SELECT id, amount FROM orders WHERE city = '{user_city}'"
              cursor.execute(sql)
            `,
            explanation: '外部输入直接拼进 SQL 文本会改变语法树结构，任何手工转义都难以防住全部变形绕过。',
          },
          {
            id: 'good',
            label: '占位符参数化绑定',
            kind: 'good',
            language: 'python',
            code: code`
              # SQLite 用 ?，psycopg / MySQL Connector 用 %s，SQLAlchemy text() 用 :city
              cursor.execute(
                  "SELECT id, amount FROM orders WHERE city = ?",
                  (user_city,),
              )
            `,
            explanation: 'SQL 结构与数据在协议层彻底分离，数据库把参数纯当作字面值，引号与 OR 关键字永远不会变成代码。',
          },
        ],
        tags: ['SQL 注入', '参数化查询', '安全'],
        priority: 'core',
        relatedLessonIds: ['sql-python-sqlite3', 'sql-python-sqlalchemy'],
      },
      {
        id: 'sql-cs-ai-least-privilege',
        title: '红线 4：绝不向 AI Agent 或分析工具开放生产库写权限',
        description: '接入 Text-to-SQL、MCP 数据库工具或 BI 助手时，必须连接只读从库并使用专用只读账号 + 查询超时熔断。',
        layout: 'tabs',
        variants: [
          {
            id: 'postgresql',
            label: 'PostgreSQL 只读账号',
            kind: 'dialect',
            language: 'sql',
            code: code`
              -- 1. 创建专用只读角色，并强制单条 SQL 最长执行 5 秒（防止笛卡尔积拖垮库）
              CREATE ROLE ai_reader LOGIN PASSWORD 'replace_in_vault';
              ALTER ROLE ai_reader SET statement_timeout = '5s';
              ALTER ROLE ai_reader SET default_transaction_read_only = on;

              -- 2. 仅授予脱敏视图或指定表的 SELECT 权限，绝不授予 UPDATE / DELETE / DROP
              GRANT USAGE ON SCHEMA public TO ai_reader;
              GRANT SELECT ON orders, products TO ai_reader;
            `,
          },
          {
            id: 'mysql',
            label: 'MySQL 只读账号',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE USER 'ai_reader'@'%' IDENTIFIED BY 'replace_in_vault';
              -- 仅授予指定业务表或脱敏视图的只读权限，并限制最大执行时长
              GRANT SELECT ON shop.orders TO 'ai_reader'@'%';
              GRANT SELECT ON shop.products TO 'ai_reader'@'%';
              -- 查询中可加 /*+ MAX_EXECUTION_TIME(5000) */ 限制毫秒超时
            `,
          },
        ],
        tags: ['AI 安全', '最小权限', '只读账号', '超时熔断'],
        priority: 'core',
        relatedLessonIds: ['sql-views', 'sql-update-delete'],
      },
      {
        id: 'sql-cs-large-table-no-lock',
        title: '红线 5：大表 DDL 与批量更新防锁表雪崩',
        layout: 'tabs',
        variants: [
          {
            id: 'batch-dml',
            label: '分批主键区间更新',
            kind: 'neutral',
            language: 'sql',
            code: code`
              -- 千万行大表一次 UPDATE 会长时间持有行锁、撑爆 undo/WAL 日志并导致主从延迟
              -- 正确做法：按主键区间小步分批提交（每批 1000～5000 行）
              UPDATE orders
              SET status = 'archived'
              WHERE id >= 100001 AND id <= 102000
                AND status = 'cancelled';
            `,
          },
          {
            id: 'online-ddl',
            label: '在线建索引防阻塞',
            kind: 'dialect',
            language: 'sql',
            code: code`
              -- PostgreSQL：CONCURRENTLY 在线建索引，不阻塞线上读写（不能放在事务块内）
              CREATE INDEX CONCURRENTLY idx_orders_customer_date
              ON orders (customer_id, order_date);

              -- MySQL 8.0：显式指定无锁/在线 DDL 算法，不兼容时宁可报错也不静默锁全表
              -- ALTER TABLE orders ADD COLUMN source VARCHAR(20) DEFAULT 'web', ALGORITHM=INSTANT;
            `,
          },
        ],
        tags: ['大表操作', '防锁表', 'CONCURRENTLY', '分批更新'],
        priority: 'core',
        relatedLessonIds: ['sql-alter-table', 'sql-isolation-locks', 'sql-btree-index'],
      },
    ],
  },
  {
    id: 'sql-cs-query',
    subjectId: 'sql',
    order: 1,
    title: '查询骨架与条件',
    description: '单表查询的完整写法，注释中的序号是逻辑执行顺序；以及最常用的筛选条件与 CASE 表达式。',
    entries: [
      {
        id: 'sql-cs-select-skeleton',
        title: 'SELECT 七个子句',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '标准 SQL',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT   city, COUNT(*) AS cnt    -- 5. 计算并选择输出列
              FROM     orders                   -- 1. 确定数据来源
              WHERE    status = 'paid'          -- 2. 过滤行
              GROUP BY city                     -- 3. 分组
              HAVING   COUNT(*) >= 2            -- 4. 过滤分组
              ORDER BY cnt DESC                 -- 6. 排序（可以使用别名）
              LIMIT    10;                      -- 7. 截取行数
            `,
          },
        ],
        tags: ['SELECT', '执行顺序'],
        priority: 'core',
        relatedLessonIds: ['sql-select-basics', 'sql-group-by'],
      },
      {
        id: 'sql-cs-where-conditions',
        title: '常用筛选条件',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'WHERE',
            kind: 'neutral',
            language: 'sql',
            code: code`
              -- 以下每一行都是可以替换进 WHERE 子句的条件
              city IN ('北京', '深圳')                                -- 匹配列表中的任一值
              amount BETWEEN 100 AND 200                              -- 闭区间，包含两个端点
              name LIKE '张%'                                          -- % 任意个字符，_ 恰好一个字符
              phone IS NULL                                           -- 判断空值不能写 = NULL
              (city = '上海' OR city = '深圳') AND status = 'paid'     -- AND 优先于 OR，混用时加括号
              created_at >= '2026-12-01' AND created_at < '2027-01-01' -- 时间范围用左闭右开
              NOT EXISTS (SELECT 1 FROM orders AS o WHERE o.customer_id = c.id)  -- 代替 NOT IN，不怕 NULL
            `,
          },
        ],
        tags: ['WHERE', 'IN', 'LIKE', 'NULL'],
        priority: 'core',
        relatedLessonIds: ['sql-select-basics', 'sql-where-operators'],
      },
      {
        id: 'sql-cs-case',
        title: 'CASE 表达式',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'CASE',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT id,
                     CASE                                   -- 搜索型：从上到下，命中第一个为真的分支
                         WHEN amount >= 200 THEN '大额'
                         WHEN amount >= 100 THEN '中额'
                         ELSE '小额'                        -- 不写 ELSE 时未命中的行得到 NULL
                     END AS amount_level,
                     CASE status                            -- 简单型：与各个值逐一比较
                         WHEN 'paid' THEN '已支付'
                         WHEN 'cancelled' THEN '已取消'
                         ELSE '其他'
                     END AS status_cn
              FROM orders
              ORDER BY CASE status WHEN 'refunded' THEN 1 ELSE 2 END, id;   -- 自定义排序
            `,
          },
        ],
        tags: ['CASE'],
        priority: 'core',
        relatedLessonIds: ['sql-case-when'],
      },
    ],
  },
  {
    id: 'sql-cs-aggregate',
    subjectId: 'sql',
    order: 2,
    title: '聚合与分组',
    description: 'COUNT 的几种写法、空值与空结果集的处理，以及一次分组输出多个口径。',
    entries: [
      {
        id: 'sql-cs-count-forms',
        title: '聚合函数与 NULL',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '聚合',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT COUNT(*)                 AS all_rows,      -- 行数，包含任意列为 NULL 的行
                     COUNT(coupon_code)       AS used_coupon,   -- 该列非 NULL 的个数
                     COUNT(DISTINCT city)     AS city_count,    -- 去重计数
                     COALESCE(SUM(amount), 0) AS total,         -- 没有任何行时 SUM 返回 NULL
                     ROUND(AVG(amount), 2)    AS avg_amount     -- AVG 忽略 NULL
              FROM orders
              WHERE status = 'paid';
            `,
          },
        ],
        tags: ['COUNT', 'SUM', 'AVG', 'NULL'],
        priority: 'core',
        relatedLessonIds: ['sql-aggregate-functions', 'sql-group-by'],
      },
      {
        id: 'sql-cs-conditional-agg',
        title: '条件聚合：一次分组输出多个口径',
        layout: 'tabs',
        variants: [
          {
            id: 'sum-case',
            label: 'SUM(CASE …)：三者通用',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT city,
                     COUNT(*)                                                      AS all_orders,
                     SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END)              AS paid_orders,
                     SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END)         AS paid_amount,
                     ROUND(AVG(CASE WHEN status = 'paid' THEN 1.0 ELSE 0 END) * 100, 1) AS paid_rate_pct
              FROM orders
              GROUP BY city;
            `,
          },
          {
            id: 'filter',
            label: 'FILTER：PostgreSQL / SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT city,
                     COUNT(*) FILTER (WHERE status = 'paid')       AS paid_orders,
                     SUM(amount) FILTER (WHERE status = 'paid')    AS paid_amount
              FROM orders
              GROUP BY city;
            `,
          },
        ],
        tags: ['条件聚合', 'FILTER', '行转列'],
        priority: 'advanced',
        relatedLessonIds: ['sql-conditional-aggregation'],
      },
    ],
  },
  {
    id: 'sql-cs-join',
    subjectId: 'sql',
    order: 3,
    title: '多表连接',
    description: '内连接、左连接与自连接的写法，以及“找出没有对应记录的数据”。',
    entries: [
      {
        id: 'sql-cs-join-types',
        title: '三种常用连接',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'JOIN',
            kind: 'neutral',
            language: 'sql',
            code: code`
              -- 内连接：只保留两边都能匹配的行
              SELECT o.id, c.name
              FROM orders AS o
              JOIN customers AS c ON c.id = o.customer_id;

              -- 左连接：保留左表全部行，右表没有匹配时为 NULL；对右表的筛选写在 ON 中
              SELECT c.name, COUNT(o.id) AS paid_orders
              FROM customers AS c
              LEFT JOIN orders AS o ON o.customer_id = c.id AND o.status = 'paid'
              GROUP BY c.id, c.name;

              -- 自连接：同一张表起两个别名
              SELECT c.name, r.name AS referrer
              FROM customers AS c
              LEFT JOIN customers AS r ON r.id = c.referrer_id;
            `,
          },
        ],
        tags: ['JOIN', 'LEFT JOIN', '自连接'],
        priority: 'core',
        relatedLessonIds: ['sql-inner-join', 'sql-left-join', 'sql-self-cross-join'],
      },
      {
        id: 'sql-cs-anti-join',
        title: '反连接：从未下单的客户',
        layout: 'tabs',
        variants: [
          {
            id: 'not-exists',
            label: 'NOT EXISTS',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT c.id, c.name
              FROM customers AS c
              WHERE NOT EXISTS (SELECT 1 FROM orders AS o WHERE o.customer_id = c.id);
            `,
            preset: NEVER_ORDERED,
          },
          {
            id: 'left-join',
            label: 'LEFT JOIN … IS NULL',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT c.id, c.name
              FROM customers AS c
              LEFT JOIN orders AS o ON o.customer_id = c.id
              WHERE o.id IS NULL;
            `,
            explanation: '不要写成 c.id NOT IN (SELECT customer_id FROM orders)：子查询结果中只要有一个 NULL，就会一行都查不到。',
            preset: NEVER_ORDERED,
          },
        ],
        tags: ['反连接', 'NOT EXISTS'],
        priority: 'core',
        relatedLessonIds: ['sql-left-join', 'sql-subqueries'],
      },
      {
        id: 'sql-cs-fanout-check',
        title: '连接后核对粒度',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '行数核对',
            kind: 'neutral',
            language: 'sql',
            code: code`
              -- 两个数不相等，说明一对多连接复制了订单行，此时对订单金额求和会重复计算
              SELECT COUNT(*) AS joined_rows, COUNT(DISTINCT o.id) AS distinct_orders
              FROM orders AS o
              JOIN order_items AS oi ON oi.order_id = o.id;
            `,
            preset: { status: 'success', table: { columns: ['joined_rows', 'distinct_orders'], rows: [[13, 10]] } },
          },
        ],
        tags: ['行数放大'],
        priority: 'advanced',
        relatedLessonIds: ['sql-join-fanout'],
      },
    ],
  },
  {
    id: 'sql-cs-window',
    subjectId: 'sql',
    order: 4,
    title: '窗口函数',
    description: '组内排名、Top-N、前后行对比与滑动窗口的固定写法。',
    entries: [
      {
        id: 'sql-cs-top-n',
        title: '每组取前 N 名',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'Top-N',
            kind: 'neutral',
            language: 'sql',
            code: code`
              -- 每位客户金额最高的 2 笔订单
              WITH ranked AS (
                  SELECT customer_id, id, amount,
                         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY amount DESC, id) AS rn
                  FROM orders
              )
              SELECT customer_id, id, amount
              FROM ranked
              WHERE rn <= 2;
            `,
          },
        ],
        tags: ['ROW_NUMBER', 'Top-N'],
        priority: 'advanced',
        relatedLessonIds: ['sql-window-ranking', 'sql-cte'],
      },
      {
        id: 'sql-cs-rank-functions',
        title: '三种排名函数的差异',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '排名',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT name, units,
                     ROW_NUMBER() OVER (ORDER BY units DESC, id) AS row_num,    -- 1 2 3 4：连续且唯一
                     RANK()       OVER (ORDER BY units DESC)     AS rnk,        -- 1 1 3 3：并列后跳号
                     DENSE_RANK() OVER (ORDER BY units DESC)     AS dense_rnk   -- 1 1 2 2：并列后不跳号
              FROM product_units;
            `,
          },
        ],
        tags: ['ROW_NUMBER', 'RANK', 'DENSE_RANK'],
        priority: 'advanced',
        relatedLessonIds: ['sql-window-ranking'],
      },
      {
        id: 'sql-cs-lag-lead',
        title: '前后行与环比',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'LAG / LEAD',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT order_month,
                     revenue,
                     LAG(revenue)  OVER (ORDER BY order_month)             AS prev_revenue,   -- 上一行
                     LEAD(revenue) OVER (ORDER BY order_month)             AS next_revenue,   -- 下一行
                     LAG(revenue, 12) OVER (ORDER BY order_month)          AS last_year,      -- 12 行之前（月份连续时即去年同月）
                     ROUND((revenue - LAG(revenue) OVER (ORDER BY order_month)) * 100.0
                           / NULLIF(LAG(revenue) OVER (ORDER BY order_month), 0), 1) AS mom_pct
              FROM monthly_revenue;
            `,
          },
        ],
        tags: ['LAG', 'LEAD', '环比'],
        priority: 'advanced',
        relatedLessonIds: ['sql-window-lag-lead'],
      },
      {
        id: 'sql-cs-running-moving',
        title: '累计、移动平均与占比',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '窗口框架',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT order_date,
                     amount,
                     SUM(amount) OVER (ORDER BY order_date, id
                                       ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
                     AVG(amount) OVER (ORDER BY order_date, id
                                       ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)         AS moving_avg_7,
                     amount * 100.0 / SUM(amount) OVER ()                                AS pct_of_total,
                     SUM(amount) OVER (PARTITION BY customer_id)                         AS customer_total
              FROM orders;
            `,
            explanation: '只写 ORDER BY 时默认框架是 RANGE … CURRENT ROW，排序值相同的行会被一起累计；逐行累计请显式写 ROWS。',
          },
        ],
        tags: ['ROWS BETWEEN', '累计', '移动平均'],
        priority: 'advanced',
        relatedLessonIds: ['sql-window-frames', 'sql-window-functions'],
      },
    ],
  },
  {
    id: 'sql-cs-modify',
    subjectId: 'sql',
    order: 5,
    title: '建表与数据修改',
    description: '建表约束、安全地增删改，以及三种数据库的 UPSERT 写法。',
    entries: [
      {
        id: 'sql-cs-ddl-constraints',
        title: '建表与常用约束',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'DDL',
            kind: 'neutral',
            language: 'sql',
            code: code`
              CREATE TABLE coupons (
                  id          INTEGER PRIMARY KEY,
                  code        VARCHAR(20)    NOT NULL UNIQUE,
                  discount    NUMERIC(10, 2) NOT NULL CHECK (discount > 0),
                  min_amount  NUMERIC(10, 2) NOT NULL DEFAULT 0,
                  customer_id INTEGER REFERENCES customers (id)
              );

              ALTER TABLE coupons ADD COLUMN expires_on DATE;
              CREATE INDEX idx_coupons_customer ON coupons (customer_id);
              DROP TABLE IF EXISTS coupons;
            `,
            explanation: 'SQLite 需要在每个连接上执行 PRAGMA foreign_keys = ON 才会检查外键。',
          },
        ],
        tags: ['CREATE TABLE', '约束'],
        priority: 'core',
        relatedLessonIds: ['sql-create-table', 'sql-alter-table'],
      },
      {
        id: 'sql-cs-safe-dml',
        title: '增删改的安全流程',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'DML',
            kind: 'neutral',
            language: 'sql',
            sqlRun: { mode: 'runnable', dataset: 'shop' },
            code: code`
              BEGIN;
              INSERT INTO products (id, name, category, price)
              VALUES (5, '机械键盘', '外设', 399.00);

              -- 1. 先用相同条件查询，确认影响范围
              SELECT id, status FROM orders WHERE status = 'cancelled' AND order_date < '2026-11-15';

              -- 2. 修改并检查，最后撤销本次练习
              UPDATE orders SET status = 'archived'
              WHERE status = 'cancelled' AND order_date < '2026-11-15';
              SELECT id, status FROM orders WHERE status = 'archived';
              DELETE FROM products WHERE id = 5 AND name = '机械键盘';
              SELECT COUNT(*) AS remaining FROM products WHERE id = 5;
              ROLLBACK;
            `,
          },
        ],
        tags: ['INSERT', 'UPDATE', 'DELETE', '事务'],
        priority: 'core',
        relatedLessonIds: ['sql-insert', 'sql-update-delete'],
      },
      {
        id: 'sql-cs-upsert',
        title: 'UPSERT：存在则更新，不存在则插入',
        layout: 'tabs',
        variants: [
          {
            id: 'pg-sqlite',
            label: 'PostgreSQL / SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              INSERT INTO inventory (product_id, stock) VALUES (2, 3)
              ON CONFLICT (product_id)
              DO UPDATE SET stock = inventory.stock + excluded.stock;   -- 或 DO NOTHING
            `,
          },
          {
            id: 'mysql',
            label: 'MySQL 8.0.19+',
            kind: 'dialect',
            language: 'sql',
            code: code`
              INSERT INTO inventory (product_id, stock) VALUES (2, 3) AS new
              ON DUPLICATE KEY UPDATE stock = inventory.stock + new.stock;
            `,
          },
        ],
        tags: ['UPSERT', 'ON CONFLICT'],
        priority: 'advanced',
        relatedLessonIds: ['sql-upsert'],
      },
    ],
  },
  {
    id: 'sql-cs-dialects',
    subjectId: 'sql',
    order: 6,
    title: 'MySQL / PostgreSQL / SQLite 语法差异',
    description: '同一需求在三种数据库中的写法对照：自增主键、字符串拼接、日期计算、分页、空值处理与查看表结构。',
    entries: [
      {
        id: 'sql-cs-dialect-autoinc',
        title: '自增主键与取回新 id',
        layout: 'tabs',
        variants: [
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE TABLE notes (id BIGINT AUTO_INCREMENT PRIMARY KEY, body TEXT NOT NULL);
              INSERT INTO notes (body) VALUES ('first');
              SELECT LAST_INSERT_ID();
            `,
          },
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE TABLE notes (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, body TEXT NOT NULL);
              INSERT INTO notes (body) VALUES ('first') RETURNING id;
            `,
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT NOT NULL);
              INSERT INTO notes (body) VALUES ('first') RETURNING id;   -- 3.35+；旧版本用 last_insert_rowid()
            `,
          },
        ],
        tags: ['自增主键', 'RETURNING'],
        priority: 'advanced',
        relatedLessonIds: ['sql-dialect-differences', 'sql-data-types'],
      },
      {
        id: 'sql-cs-dialect-concat',
        title: '字符串拼接与聚合',
        layout: 'tabs',
        variants: [
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT CONCAT(city, '-', id)                             AS code,   -- || 在 MySQL 中是逻辑或
                     CONCAT_WS('/', city, name)                        AS path    -- 跳过 NULL
              FROM customers;
              SELECT GROUP_CONCAT(name ORDER BY id SEPARATOR '、') FROM customers;
            `,
          },
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT city || '-' || id                                 AS code,   -- 任一侧为 NULL 结果即为 NULL
                     CONCAT_WS('/', city, name)                        AS path
              FROM customers;
              SELECT STRING_AGG(name, '、' ORDER BY id) FROM customers;
            `,
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT city || '-' || id                                 AS code,
                     CONCAT_WS('/', city, name)                        AS path    -- 3.44+
              FROM customers;
              SELECT GROUP_CONCAT(name, '、' ORDER BY id) FROM customers;         -- 聚合内 ORDER BY 需 3.44+
            `,
          },
        ],
        tags: ['CONCAT', 'STRING_AGG', 'GROUP_CONCAT'],
        priority: 'core',
        relatedLessonIds: ['sql-builtin-functions', 'sql-dialect-differences'],
      },
      {
        id: 'sql-cs-current-date',
        title: '当前日期与时间',
        layout: 'tabs',
        variants: [
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT CURDATE(), NOW();
            `,
          },
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT CURRENT_DATE, NOW();
            `,
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT date('now'), datetime('now');  -- 返回 UTC 时间
            `,
          },
        ],
        tags: ['日期', '方言'],
        priority: 'core',
        relatedLessonIds: ['sql-builtin-functions'],
      },
      {
        id: 'sql-cs-dialect-date-math',
        title: '日期加减、相差天数与按月截断',
        layout: 'tabs',
        variants: [
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT DATE_ADD(order_date, INTERVAL 7 DAY) AS plus_7d,
                     DATEDIFF('2026-12-31', order_date)   AS days_left,
                     DATE_FORMAT(order_date, '%Y-%m-01')  AS month_start,
                     YEAR(order_date)                     AS order_year,
                     DATE_FORMAT(order_date, '%Y-%m')     AS order_month
              FROM orders
              WHERE id = 101;
            `,
            preset: DATE_MATH_RESULT,
          },
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT order_date + 7                        AS plus_7d,
                     DATE '2026-12-31' - order_date        AS days_left,
                     DATE_TRUNC('month', order_date)::date AS month_start,
                     EXTRACT(YEAR FROM order_date)         AS order_year,
                     to_char(order_date, 'YYYY-MM')        AS order_month
              FROM orders
              WHERE id = 101;
            `,
            preset: DATE_MATH_RESULT,
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT DATE(order_date, '+7 days')                     AS plus_7d,
                     JULIANDAY('2026-12-31') - JULIANDAY(order_date) AS days_left,
                     DATE(order_date, 'start of month')              AS month_start,
                     CAST(strftime('%Y', order_date) AS INTEGER)     AS order_year,
                     strftime('%Y-%m', order_date)                   AS order_month
              FROM orders
              WHERE id = 101;
            `,
            explanation: 'SQLite 中 JULIANDAY 相减得到的是浮点数（89.0）。',
            preset: DATE_MATH_RESULT,
          },
        ],
        tags: ['日期函数', 'DATE_TRUNC', 'DATEDIFF'],
        priority: 'core',
        relatedLessonIds: ['sql-builtin-functions'],
      },
      {
        id: 'sql-cs-dialect-paging',
        title: '分页',
        layout: 'tabs',
        variants: [
          {
            id: 'limit-offset',
            label: '三者通用',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT id, amount FROM orders ORDER BY id LIMIT 10 OFFSET 20;   -- 第 3 页，每页 10 行
            `,
          },
          {
            id: 'mysql-short',
            label: 'MySQL / SQLite 简写',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT id, amount FROM orders ORDER BY id LIMIT 20, 10;   -- 先写偏移量，再写行数
            `,
          },
          {
            id: 'fetch',
            label: 'SQL 标准 / PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT id, amount FROM orders ORDER BY id OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY;
            `,
          },
          {
            id: 'keyset',
            label: '键集分页（大表）',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT id, amount FROM orders WHERE id > 120 ORDER BY id LIMIT 10;   -- 120 为上一页最后一行的 id
            `,
          },
        ],
        tags: ['分页', 'LIMIT', 'OFFSET'],
        priority: 'core',
        relatedLessonIds: ['sql-select-basics', 'sql-slow-query-tuning'],
      },
      {
        id: 'sql-cs-dialect-null-default',
        title: '空值兜底与避免除以零',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '三者通用',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT COALESCE(nickname, name, '匿名')  AS display_name,   -- 标准写法，可接多个参数
                     total / NULLIF(order_count, 0)   AS avg_amount      -- 除数为 0 时返回 NULL
              FROM user_stats;
              -- MySQL / SQLite 另有 IFNULL(a, b)，只接受两个参数；PostgreSQL 没有 IFNULL
            `,
          },
        ],
        tags: ['COALESCE', 'NULLIF', 'IFNULL'],
        priority: 'core',
        relatedLessonIds: ['sql-builtin-functions'],
      },
      {
        id: 'sql-cs-dialect-describe',
        title: '查看表与表结构',
        layout: 'tabs',
        variants: [
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SHOW TABLES;
              DESCRIBE orders;
              SHOW CREATE TABLE orders;
              SHOW INDEX FROM orders;
            `,
          },
          {
            id: 'postgresql',
            label: 'PostgreSQL（psql）',
            kind: 'dialect',
            language: 'sql',
            code: code`
              \dt                 -- 列出表
              \d orders           -- 表结构、索引与外键
              \di                 -- 列出索引
              SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'orders';
            `,
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              .tables                      -- 命令行工具中列出表
              .schema orders               -- 建表语句
              PRAGMA table_info(orders);   -- 列信息
              PRAGMA index_list(orders);   -- 索引
            `,
          },
        ],
        tags: ['元数据', 'DESCRIBE'],
        priority: 'advanced',
        relatedLessonIds: ['sql-dialect-differences', 'sql-practice-env'],
      },
    ],
  },
  {
    id: 'sql-cs-performance',
    subjectId: 'sql',
    order: 7,
    title: '事务、索引与执行计划',
    description: '查看执行计划、设计索引与常见索引失效写法、事务与行锁的基本语句。',
    entries: [
      {
        id: 'sql-cs-explain',
        title: '查看执行计划',
        layout: 'tabs',
        variants: [
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              EXPLAIN FORMAT=TREE SELECT id FROM orders WHERE customer_id = 2;
              EXPLAIN ANALYZE SELECT id FROM orders WHERE customer_id = 2;   -- 8.0.18+，会真正执行
              -- 传统格式重点看：type（ALL = 全表扫描）、key（实际使用的索引）、Extra（Using filesort / Using temporary）
            `,
          },
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              EXPLAIN SELECT id FROM orders WHERE customer_id = 2;                       -- 只看计划
              EXPLAIN (ANALYZE, BUFFERS) SELECT id FROM orders WHERE customer_id = 2;   -- 真正执行并给出实际耗时
              -- 重点看：Seq Scan / Index Scan / Index Only Scan，以及预估行数与实际行数是否接近
            `,
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              EXPLAIN QUERY PLAN SELECT id FROM orders WHERE customer_id = 2;
              -- SCAN：全表扫描；SEARCH … USING INDEX：走索引；USE TEMP B-TREE：额外的排序或分组
            `,
          },
        ],
        tags: ['EXPLAIN', '执行计划'],
        priority: 'advanced',
        relatedLessonIds: ['sql-explain'],
      },
      {
        id: 'sql-cs-index',
        title: '索引设计与常见失效写法',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '索引',
            kind: 'neutral',
            language: 'sql',
            code: code`
              CREATE INDEX idx_orders_customer_date ON orders (customer_id, order_date);  -- 等值列在前，范围 / 排序列在后
              CREATE UNIQUE INDEX uq_users_email ON users (email);
              DROP INDEX idx_orders_customer_date;          -- MySQL：DROP INDEX idx_orders_customer_date ON orders;

              -- 以下条件会让索引失效，右侧注释是改写方式
              WHERE YEAR(order_date) = 2026         -- order_date >= '2026-01-01' AND order_date < '2027-01-01'
              WHERE name LIKE '%键盘'                -- 前缀匹配 LIKE '键盘%'，或使用全文索引
              WHERE phone = 13800000000             -- phone 是字符串列时写成 '13800000000'
              WHERE order_date >= '2026-12-01'      -- 联合索引 (customer_id, order_date) 缺少最左列
            `,
          },
        ],
        tags: ['CREATE INDEX', '最左前缀', '索引失效'],
        priority: 'advanced',
        relatedLessonIds: ['sql-btree-index', 'sql-slow-query-tuning'],
      },
      {
        id: 'sql-cs-transaction',
        title: '事务与行锁',
        layout: 'tabs',
        variants: [
          {
            id: 'main',
            label: '撤销整笔转账',
            kind: 'neutral',
            language: 'sql',
            sqlRun: { mode: 'runnable', dataset: 'empty', setup: 'CREATE TABLE accounts (id INTEGER PRIMARY KEY, balance INTEGER NOT NULL CHECK(balance >= 0)); INSERT INTO accounts VALUES (1,500),(2,100);' },
            code: code`
              BEGIN;
              SAVEPOINT before_transfer;
              UPDATE accounts SET balance = balance - 200 WHERE id = 1;
              UPDATE accounts SET balance = balance + 200 WHERE id = 2;
              ROLLBACK TO SAVEPOINT before_transfer;
              COMMIT;
              SELECT id, balance, (SELECT SUM(balance) FROM accounts) AS total FROM accounts ORDER BY id;
              `,
              explanation: '先设保存点再扣款。撤销后应为 500 和 100，总额 600。如果把保存点放在扣款后，只会撤回入账，总额会错误地变成 400。',
              },
              {
                id: 'commit', label: '完成转账', kind: 'good', language: 'sql',
                sqlRun: { mode: 'runnable', dataset: 'empty', setup: 'CREATE TABLE accounts (id INTEGER PRIMARY KEY, balance INTEGER NOT NULL CHECK(balance >= 0)); INSERT INTO accounts VALUES (1,500),(2,100);' },
                code: code`
                  BEGIN;
                  UPDATE accounts SET balance = balance + CASE id WHEN 1 THEN -200 WHEN 2 THEN 200 END
                  WHERE id IN (1,2) AND (SELECT COUNT(*) FROM accounts WHERE id IN (1,2)) = 2;
                  COMMIT;
                  SELECT id, balance, (SELECT SUM(balance) FROM accounts) AS total FROM accounts ORDER BY id;
                `,
                explanation: '单连接示例。两个账户必须同时存在。核对结果为 300 和 300，总额仍为 600。实际应用应检查更新行数，异常时回滚。',
              },
              {
                id: 'stock', label: '扣减库存', kind: 'neutral', language: 'sql',
                sqlRun: { mode: 'runnable', dataset: 'empty', setup: 'CREATE TABLE inventory (product_id INTEGER PRIMARY KEY, stock INTEGER); INSERT INTO inventory VALUES(1,10);' },
                code: code`
                  UPDATE inventory SET stock = stock - 1 WHERE product_id = 1 AND stock >= 1;
                  SELECT stock FROM inventory WHERE product_id = 1;
                `,
              },
              {
                id: 'queue', label: '行锁 · PostgreSQL / MySQL 8', kind: 'neutral', language: 'sql',
                sqlRun: { mode: 'other-database', dataset: 'empty', databases: ['postgresql', 'mysql'] },
                code: code`
                  -- 需要 jobs(id, status) 表，在同一个事务中领取并处理任务
                  BEGIN;
                  SELECT id FROM jobs WHERE status = 'pending'
                  ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED;
                  ROLLBACK;
                `,
          },
        ],
        tags: ['事务', 'SAVEPOINT', 'FOR UPDATE'],
        priority: 'advanced',
        relatedLessonIds: ['sql-transactions-acid', 'sql-isolation-locks'],
      },
    ],
  },
];

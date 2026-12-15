import { code, type ILesson } from '@/types';
import { ORDERS_SAMPLE_SQL, SHOP_SAMPLE_SQL } from '../datasets';

export const relationalLessons: ILesson[] = [
  {
    id: 'sql-relational-model',
    slug: 'relational-model',
    subjectId: 'sql',
    moduleId: 'sql-mod-relational',
    order: 1,
    title: '表、主键与外键',
    summary: '关系型数据库用二维表存储数据：主键唯一标识一行，外键把多张表连接起来。',
    keyTakeaway: '主键回答“这一行是谁”，外键回答“它属于谁”；一对多关系总是把外键放在“多”的那一方。',
    difficulty: 'beginner',
    estimatedMinutes: 25,
    priority: 'core',
    tags: ['关系模型', '主键', '外键', '约束', 'CREATE TABLE'],
    prerequisites: [],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-create-shop',
        title: '客户与订单：一对多关系',
        description: '一个客户可以有多笔订单，所以外键 customer_id 放在 orders 表中。',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'schema.sql',
            kind: 'neutral',
            language: 'sql',
            filename: 'schema.sql',
            highlightLines: [9],
            code: code`
              CREATE TABLE customers (
                  id    INTEGER PRIMARY KEY,
                  name  TEXT NOT NULL,
                  city  TEXT NOT NULL
              );

              CREATE TABLE orders (
                  id          INTEGER PRIMARY KEY,
                  customer_id INTEGER NOT NULL REFERENCES customers (id),
                  amount      NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
                  created_at  DATE NOT NULL
              );
            `,
            explanation: 'REFERENCES customers (id) 声明外键：插入订单时 customer_id 必须是已存在的客户编号；CHECK 约束拒绝负数金额。',
          },
        ],
        tags: ['DDL', '外键'],
      },
      {
        id: 'sql-normalize-customer',
        title: '客户信息存在哪里',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '抄进订单表',
            kind: 'bad',
            language: 'sql',
            code: code`
              -- 每笔订单都重复存储客户的姓名和城市
              CREATE TABLE orders_flat (
                  id            INTEGER PRIMARY KEY,
                  customer_name TEXT,
                  customer_city TEXT,
                  amount        NUMERIC(10, 2)
              );
              -- 客户搬家后，必须更新他所有的历史订单，漏改一行就出现矛盾数据
            `,
            explanation: '同一事实存了多份，修改时容易遗漏，形成“更新异常”；还浪费存储空间。',
          },
          {
            id: 'good',
            label: '外键引用',
            kind: 'good',
            language: 'sql',
            code: code`
              -- 客户信息只在 customers 表中存一份，订单通过外键引用
              CREATE TABLE orders (
                  id          INTEGER PRIMARY KEY,
                  customer_id INTEGER NOT NULL REFERENCES customers (id),
                  amount      NUMERIC(10, 2) NOT NULL
              );
              -- 客户搬家只需修改一行
              UPDATE customers SET city = '杭州' WHERE id = 1;
            `,
            explanation: '每个事实只存一次，查询时再通过 JOIN 把订单和客户信息拼起来。',
          },
        ],
        tags: ['范式', '外键'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-heima-mysql', focus: '基础篇「约束」章节中的外键部分' }],
    references: [{ resourceId: 'res-pg-docs', focus: 'Tutorial 3.3 节 Foreign Keys' }],
    caseIds: [],
    pitfalls: [
      {
        title: 'SQLite 默认不检查外键',
        description: '为了兼容旧版本，SQLite 默认关闭外键约束，插入不存在的 customer_id 也不会报错。',
        fix: '每次建立连接后执行 PRAGMA foreign_keys = ON;（MySQL 的 InnoDB 引擎与 PostgreSQL 默认强制外键）。',
      },
      {
        title: '用业务字段做主键',
        description: '用手机号、邮箱做主键，一旦业务允许修改，所有引用它的外键都要跟着级联更新。',
        fix: '使用与业务无关的自增整数或 UUID 作为主键，业务字段另加 UNIQUE 约束。',
      },
    ],
    checklist: [
      { id: 'identify-keys', text: '能指出一张表的主键，并说明外键指向哪张表' },
      { id: 'one-to-many', text: '能判断一对多关系中外键应该放在哪一侧' },
    ],
  },
  {
    id: 'sql-practice-env',
    slug: 'practice-env',
    subjectId: 'sql',
    moduleId: 'sql-mod-relational',
    order: 2,
    title: '搭建练习环境并加载示例数据',
    summary: 'SQLite 零配置、单文件，最适合入门练习；PostgreSQL 与 MySQL 是生产环境中最常见的两种数据库。本节用三者的命令行客户端加载课程示例数据。',
    keyTakeaway:
      '学 SQL 一定要边写边运行：先用 SQLite 把示例数据跑起来，再按工作需要安装 PostgreSQL 或 MySQL；本课程的示例 SQL 在三种数据库中均可执行，方言差异会单独标注。',
    difficulty: 'beginner',
    estimatedMinutes: 30,
    priority: 'core',
    tags: ['SQLite', 'PostgreSQL', 'MySQL', '命令行', '示例数据'],
    prerequisites: ['sql-relational-model'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-env-clients',
        title: '用命令行客户端加载脚本',
        layout: 'tabs',
        variants: [
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'bash',
            code: code`
              sqlite3 shop.db              # 打开数据库文件，不存在时自动创建
              # 进入 sqlite> 提示符后：
              .read shop.sql               # 执行脚本，建表并插入示例数据
              .tables                      # 列出所有表
              .schema orders               # 查看建表语句
              .mode box                    # 以带边框的表格显示查询结果
              .quit
            `,
          },
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'bash',
            code: code`
              # 用 Docker 启动一个本地 PostgreSQL（也可以使用官方安装包）
              docker run --name pg-dev -e POSTGRES_PASSWORD=dev -p 5432:5432 -d postgres:17

              createdb -h localhost -U postgres shop
              psql -h localhost -U postgres -d shop -f shop.sql
              psql -h localhost -U postgres -d shop
              # 进入 shop=# 提示符后：\dt 列出表，\d orders 查看表结构，\q 退出
            `,
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'bash',
            code: code`
              mysql -u root -p -e "CREATE DATABASE shop DEFAULT CHARACTER SET utf8mb4"
              mysql -u root -p shop < shop.sql
              mysql -u root -p shop
              # 进入 mysql> 提示符后：SHOW TABLES; DESCRIBE orders; exit
            `,
            explanation: '建库时指定 utf8mb4，才能完整存储中文与表情符号；MySQL 中的 utf8 只是最多 3 字节的子集。',
          },
        ],
        tags: ['命令行', '加载脚本'],
      },
      {
        id: 'sql-env-datasets',
        title: '课程使用的两套示例数据',
        description: '单表查询与聚合模块使用 orders.sql，多表连接及之后的模块使用 shop.sql。保存为文件后按上一段的方法加载。',
        layout: 'tabs',
        variants: [
          {
            id: 'shop',
            label: 'shop.sql',
            kind: 'neutral',
            language: 'sql',
            filename: 'shop.sql',
            code: SHOP_SAMPLE_SQL,
            explanation: '四张表：客户、商品、订单与订单明细。孙七（id 5）注册后还没有下过单，用于演示左连接。',
          },
          {
            id: 'orders',
            label: 'orders.sql',
            kind: 'neutral',
            language: 'sql',
            filename: 'orders.sql',
            code: ORDERS_SAMPLE_SQL,
          },
        ],
        tags: ['示例数据'],
      },
      {
        id: 'sql-env-verify',
        title: '加载后核对各表行数',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'check.sql',
            kind: 'neutral',
            language: 'sql',
            filename: 'check.sql',
            code: code`
              SELECT 'customers' AS table_name, COUNT(*) AS row_count FROM customers
              UNION ALL SELECT 'products', COUNT(*) FROM products
              UNION ALL SELECT 'orders', COUNT(*) FROM orders
              UNION ALL SELECT 'order_items', COUNT(*) FROM order_items;
            `,
            explanation: '行数与下表一致，说明 shop.sql 已完整加载。UNION ALL 把几条查询的结果上下拼接在一起，后面的课程会详细讲解。',
            preset: {
              status: 'success',
              table: {
                columns: ['table_name', 'row_count'],
                rows: [
                  ['customers', 5],
                  ['products', 4],
                  ['orders', 10],
                  ['order_items', 13],
                ],
              },
            },
          },
        ],
        tags: ['COUNT'],
      },
    ],
    videos: [
      { resourceId: 'res-sql-video-heima-mysql', focus: '基础篇开头的安装、启动与客户端连接部分' },
      { resourceId: 'res-sql-video-fcc-sql', focus: '开头的环境安装部分' },
    ],
    references: [
      { resourceId: 'res-sqlite-docs', focus: 'Command Line Shell For SQLite' },
      { resourceId: 'res-pg-docs', focus: 'Tutorial 第 1 章 Getting Started' },
      { resourceId: 'res-mysql-docs', focus: 'MySQL 8.0 Reference Manual › Tutorial' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '中文数据导入后变成问号或乱码',
        description: '数据库、表或客户端连接的字符集不是 UTF-8（MySQL 中尤其常见 latin1 或 3 字节的 utf8），中文与表情符号无法正确存储。',
        fix: 'MySQL 建库时指定 DEFAULT CHARACTER SET utf8mb4，客户端连接同样使用 utf8mb4；脚本文件本身保存为 UTF-8 编码。',
      },
      {
        title: '在生产库上练习',
        description: '直接连接公司的线上数据库做练习，一条没有 WHERE 的 UPDATE 或 DELETE 就可能造成事故。',
        fix: '练习一律使用本地 SQLite 文件或本机容器中的数据库；连接线上库只申请只读账号。',
      },
    ],
    checklist: [
      { id: 'run-sqlite', text: '能用 sqlite3 打开数据库文件并执行 SQL 脚本' },
      { id: 'load-shop', text: '已在本机加载 shop.sql，并核对各表行数' },
      { id: 'know-clients', text: '知道 psql 与 mysql 客户端查看表结构的命令' },
    ],
  },
  {
    id: 'sql-data-types',
    slug: 'data-types',
    subjectId: 'sql',
    moduleId: 'sql-mod-relational',
    order: 3,
    title: '常用数据类型与 NULL',
    summary: '整数、定点小数、浮点数、字符串、日期时间与布尔类型怎么选，三种数据库的类型差异，以及 NULL 的三值逻辑。',
    keyTakeaway:
      '金额用 NUMERIC / DECIMAL，不用 FLOAT；时间统一按 UTC 存储；NULL 表示“未知”，与任何值比较的结果都是 NULL，判断时只能用 IS NULL。',
    difficulty: 'beginner',
    estimatedMinutes: 30,
    priority: 'core',
    tags: ['数据类型', 'NUMERIC', 'VARCHAR', '日期时间', 'NULL'],
    prerequisites: ['sql-practice-env'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-types-payments',
        title: '同一张支付表在三种数据库中的类型写法',
        layout: 'tabs',
        variants: [
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE TABLE payments (
                  id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                  order_id  BIGINT         NOT NULL,
                  amount    NUMERIC(12, 2) NOT NULL,              -- 定点小数：精确
                  currency  CHAR(3)        NOT NULL DEFAULT 'CNY',
                  note      TEXT,
                  is_refund BOOLEAN        NOT NULL DEFAULT FALSE,
                  paid_at   TIMESTAMPTZ    NOT NULL               -- 带时区的时间戳
              );
            `,
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE TABLE payments (
                  id        BIGINT AUTO_INCREMENT PRIMARY KEY,
                  order_id  BIGINT         NOT NULL,
                  amount    DECIMAL(12, 2) NOT NULL,
                  currency  CHAR(3)        NOT NULL DEFAULT 'CNY',
                  note      VARCHAR(500),
                  is_refund BOOLEAN        NOT NULL DEFAULT FALSE,   -- 实际存储为 TINYINT(1)
                  paid_at   DATETIME       NOT NULL                  -- 不含时区，约定统一存 UTC
              ) DEFAULT CHARSET = utf8mb4;
            `,
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE TABLE payments (
                  id        INTEGER PRIMARY KEY,          -- rowid 的别名，自动递增
                  order_id  INTEGER NOT NULL,
                  amount    NUMERIC NOT NULL,             -- 没有真正的定点小数，可改为以“分”为单位的整数
                  currency  TEXT    NOT NULL DEFAULT 'CNY',
                  note      TEXT,
                  is_refund INTEGER NOT NULL DEFAULT 0,   -- 用 0 / 1 表示布尔值
                  paid_at   TEXT    NOT NULL              -- 约定存储 ISO 8601 字符串，例如 2026-12-14T08:00:00Z
              );
            `,
            explanation: 'SQLite 采用“类型亲和性”：声明的类型只是建议，同一列可以存入不同类型的值，需要靠应用自己保证数据规范。',
          },
        ],
        tags: ['DDL', '方言'],
      },
      {
        id: 'sql-types-money',
        title: '金额应该用什么类型',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '浮点数（PostgreSQL / SQLite）',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT CAST(0.1 AS DOUBLE PRECISION) + CAST(0.2 AS DOUBLE PRECISION)       AS float_sum,
                     CAST(0.1 AS DOUBLE PRECISION) + CAST(0.2 AS DOUBLE PRECISION) = 0.3 AS is_equal;
            `,
            explanation: '二进制浮点数无法精确表示 0.1，累加后出现微小误差，对账时金额对不上，等值比较也会失败。',
            preset: {
              status: 'success',
              table: { columns: ['float_sum', 'is_equal'], rows: [['0.30000000000000004', false]] },
            },
          },
          {
            id: 'good',
            label: '定点小数（PostgreSQL / MySQL）',
            kind: 'good',
            language: 'sql',
            code: code`
              SELECT CAST(0.1 AS DECIMAL(10, 2)) + CAST(0.2 AS DECIMAL(10, 2))       AS numeric_sum,
                     CAST(0.1 AS DECIMAL(10, 2)) + CAST(0.2 AS DECIMAL(10, 2)) = 0.3 AS is_equal;
            `,
            explanation: 'NUMERIC / DECIMAL 按十进制精确存储与计算（PostgreSQL 中两者是同一类型，MySQL 的 CAST 只接受 DECIMAL 写法）。MySQL 把比较结果显示为 1。SQLite 没有真正的定点小数，金额通常以“分”为单位存成整数。',
            preset: {
              status: 'success',
              table: { columns: ['numeric_sum', 'is_equal'], rows: [['0.30', true]] },
            },
          },
        ],
        tags: ['NUMERIC', '浮点误差'],
      },
      {
        id: 'sql-types-null',
        title: 'NULL 的三值逻辑',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'null.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT NULL = NULL       AS null_equals_null,
                     NULL IS NULL      AS null_is_null,
                     1 + NULL          AS one_plus_null,
                     COALESCE(NULL, 0) AS with_default;
            `,
            explanation: 'NULL 表示“未知”：两个未知值是否相等仍然未知，所以 NULL = NULL 的结果是 NULL 而不是真；任何值与 NULL 运算结果也是 NULL。COALESCE 返回第一个非 NULL 的参数。',
            preset: {
              status: 'success',
              table: {
                columns: ['null_equals_null', 'null_is_null', 'one_plus_null', 'with_default'],
                rows: [[null, true, null, 0]],
              },
            },
          },
        ],
        tags: ['NULL', 'COALESCE'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-heima-mysql', focus: '基础篇「数据类型」章节' }],
    references: [
      { resourceId: 'res-pg-docs', focus: '第 8 章 Data Types' },
      { resourceId: 'res-sqlite-docs', focus: 'Datatypes In SQLite（类型亲和性）' },
      { resourceId: 'res-mysql-docs', focus: 'Data Types 一章' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '用 FLOAT / DOUBLE 存储金额',
        description: '浮点数存在二进制表示误差，累加大量订单后合计金额与财务系统对不上。',
        fix: '金额使用 NUMERIC / DECIMAL(总位数, 小数位数)，或以“分”为单位存储为整数。',
      },
      {
        title: '时间不统一时区',
        description: '有的服务写入北京时间，有的写入 UTC，按天统计时同一笔订单可能被算进不同的日期。',
        fix: '数据库中统一存储 UTC（PostgreSQL 使用 TIMESTAMPTZ），只在展示时转换为本地时区。',
      },
      {
        title: '把空字符串当作 NULL',
        description: '空字符串 \'\' 是一个确定的值，而 NULL 表示未知：WHERE phone IS NULL 查不到 phone = \'\' 的行，统计结果因此出现偏差。',
        fix: '在建表时约定缺失值统一用 NULL，并用 CHECK 或应用层校验禁止写入空字符串。',
      },
    ],
    checklist: [
      { id: 'pick-types', text: '能为金额、名称、时间、开关状态选择合适的类型' },
      { id: 'dialect-types', text: '知道三种数据库在自增主键、布尔与时间类型上的差异' },
      { id: 'null-logic', text: '能解释 NULL = NULL 为什么不是真' },
    ],
  },
];

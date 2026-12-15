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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '把所有信息塞进一张大表，就像在每张快递单上都重抄一遍收件人的完整档案：抄得多、容易抄错，改地址时还得把所有单子翻一遍。关系数据库的做法是客户档案只存一份，订单上只写客户编号。',
      definition: '关系模型把不同的事物拆成不同的表，用主键唯一标识每一行，用外键表达“属于谁”；一对多关系总是把外键放在“多”的一方。每张表都要先说清“一行代表什么”，也就是表粒度。',
    },
    keyTerms: ['sql-term-table', 'sql-term-primary-key', 'sql-term-foreign-key', 'sql-term-grain'],
    depthGuide: [
      { topic: '主键与外键各自回答什么问题', depth: 'master' },
      { topic: '一对多关系中外键放在哪一边', depth: 'master' },
      { topic: '说出一张表“一行代表什么”', depth: 'master' },
      { topic: 'OLTP 与 OLAP 的分工', depth: 'understand', note: '知道业务库和分析库为什么长得不一样' },
      { topic: '各数据库建表语法的细节', depth: 'lookup', note: '如 NUMERIC 的精度写法，用时查文档' },
      { topic: '根据需求文档起草表结构', depth: 'delegate', note: '让 AI 起草后，逐表检查主键、外键方向和“一行代表什么”' },
    ],
    connections: {
      buildsOn: [],
      usedIn: [
        { scenario: '阶段综合实战：为社区图书角设计借阅数据库的三张表', caseId: 'sql-case-library-schema' },
        { scenario: '多表连接时，ON 条件写的就是“外键 = 主键”', lessonId: 'sql-inner-join' },
        { scenario: '建表时用 PRIMARY KEY、REFERENCES 把关系写进表结构', lessonId: 'sql-create-table' },
        { scenario: '一对多连接后数字变大，根源往往是没弄清表粒度', lessonId: 'sql-join-fanout' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 25,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['关系模型', '主键', '外键', '约束', 'CREATE TABLE', 'OLTP', 'OLAP'],
    prerequisites: [],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-relational-model.md',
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
            sqlRun: {
              dataset: 'empty',
              mode: 'runnable',
            },
            lineNotes: [
              { line: 1, why: '新建客户表，括号里逐列定义它有哪些栏目。', ifRemoved: '下面几行的列定义失去所属的语句，执行时报语法错误。' },
              { line: 2, why: '主键回答“这一行是谁”：每位客户一个不重复的编号。', ifRemoved: '订单表的外键失去可以引用的唯一编号，两位同名同城的客户也无法区分。' },
              {
                line: 3,
                endLine: 4,
                why: '客户的姓名和城市只在客户表里存一份；NOT NULL 表示必须填写。',
                ifRemoved: '客户表只剩编号，看不出是谁、在哪座城市。',
              },
              { line: 7, why: '新建订单表。一位客户可以有多笔订单，所以订单单独成表。', ifRemoved: '下面几行的列定义失去所属的语句，执行时报语法错误。' },
              { line: 8, why: '每笔订单自己的编号。', ifRemoved: '订单之间无法区分，重复导入的同一笔订单也发现不了。' },
              {
                line: 9,
                why: '外键回答“它属于谁”：一对多关系把外键放在“多”的一方，也就是订单表。REFERENCES 让数据库拒绝指向不存在客户的订单（SQLite 需要先执行 PRAGMA foreign_keys = ON 才会检查）。',
                ifRemoved: '订单不知道属于哪位客户，“每位客户买了多少”这类问题就无从回答。',
              },
              {
                line: 10,
                why: '金额用定点小数（共 10 位，其中 2 位小数）避免浮点误差；CHECK 拒绝负数金额。',
                ifRemoved: '订单没有金额，后面所有的销售统计都做不了。',
              },
              { line: 11, why: '下单日期，按天、按月统计时要用。', ifRemoved: '无法回答“12 月卖了多少”这类按时间统计的问题。' },
            ],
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
            sqlRun: {
              dataset: 'empty',
              mode: 'runnable',
            },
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
            sqlRun: {
              dataset: 'empty',
              mode: 'runnable',
              setup: code`
                CREATE TABLE customers (
                    id   INTEGER PRIMARY KEY,
                    name TEXT NOT NULL,
                    city TEXT NOT NULL
                );
                INSERT INTO customers (id, name, city) VALUES (1, '张三', '上海'), (2, '李四', '北京');
              `,
            },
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
              SELECT id, name, city FROM customers WHERE id = 1;
            `,
            explanation: '每个事实只存一次，查询时再通过 JOIN 把订单和客户信息拼起来。',
          },
        ],
        tags: ['范式', '外键'],
      },
      {
        id: 'sql-oltp-vs-olap-overview',
        title: '认识数据库的两大分工：交易库（OLTP）与分析库（OLAP）',
        description: '选型与跑查询前先分清当前连接的是承载线上实时交易的业务库，还是承载大批量统计报表的分析引擎。',
        layout: 'tabs',
        variants: [
          {
            id: 'oltp',
            label: 'OLTP 联机事务处理（PostgreSQL / MySQL）',
            kind: 'dialect',
            sqlRun: {
              dataset: 'shop',
              mode: 'other-database',
              databases: ['postgresql', 'mysql'],
            },
            language: 'sql',
            code: code`
              -- OLTP 特征：按行存储、高并发毫秒级点查与短事务写入、遵循范式防数据矛盾
              BEGIN;
              INSERT INTO orders (id, customer_id, amount, created_at)
              VALUES (9001, 1, 199.00, '2026-12-14');
              COMMIT;
            `,
            explanation: '面向收银下单、转账扣库存等实时业务；严禁在高峰期往 OLTP 主库直接跑扫描千万行的报表大查询，否则会打满磁盘 I/O 与缓冲池拖垮线上交易。',
          },
          {
            id: 'olap',
            label: 'OLAP 联机分析处理（DuckDB / ClickHouse）',
            kind: 'dialect',
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
            language: 'sql',
            code: code`
              -- OLAP 特征：按列存储（只读查询涉及的 2 列）、擅长跨千万行聚合扫描、常用大宽表或星型模型
              SELECT city, COUNT(*) AS order_cnt, SUM(amount) AS total_gmv
              FROM orders
              GROUP BY city;
            `,
            explanation: '分析报表应连接只读从库或同步到 DuckDB / Parquet 数仓执行，实现交易与分析读写隔离。',
          },
        ],
        tags: ['OLTP', 'OLAP', '架构认知'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-heima-mysql', focus: '基础篇「约束」章节中的外键部分' }],
    references: [{ resourceId: 'res-pg-docs', focus: 'Tutorial 3.3 节 Foreign Keys' }],
    caseIds: ['sql-case-library-schema'],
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
    aiGuidance: {
      specPrompt:
        '请根据业务实体关系设计关系型数据库 DDL 建表语句：1) 每张表必须在注释中注明清晰的表粒度（一行代表什么）；2) 使用与业务无关的代理主键，业务唯一标识另加 UNIQUE 约束；3) 一对多外键统一放在“多”的一侧并显式声明 REFERENCES 与 ON DELETE RESTRICT，多对多新建关联表并使用联合主键或联合唯一约束；4) 金额与状态列补齐 NOT NULL 与 CHECK 域约束。',
      commonAiTraps: [
        'AI 常偷懒不写 FOREIGN KEY / REFERENCES 或漏加关联表的联合唯一约束，导致生产库攒出大量孤儿记录与重复关联行',
        'AI 常在外键上随手加 ON DELETE CASCADE，导致后台误删一条基础配置记录时瞬间级联清空成千上万条历史交易流水',
      ],
      reviewChecklist: [
        '确认每张表的粒度单一明确，不存在一个格子里存逗号分隔多值的反第一范式设计',
        '确认一对多外键位于“多”侧，且核心交易流水外键未滥用 ON DELETE CASCADE',
        '确认在 SQLite 环境验证外键时已开启 PRAGMA foreign_keys = ON',
      ],
    },
    debugChallenge: {
      title: '找出这段“课程选课表”建表 DDL 允许同一学生重复选同一门课且孤儿数据可落库的两处缺陷',
      language: 'sql',
      buggyCode: code`
        CREATE TABLE enrollments (
            id         INTEGER PRIMARY KEY,
            student_id INTEGER,
            course_id  INTEGER,
            score      INTEGER
        );
      `,
      hint: '1) student_id 和 course_id 允许为 NULL 吗？有外键指向学生表和课程表吗？2) 同一个 (student_id, course_id) 插入 5 次会被拦住吗？score 填 999 分呢？',
      fixedCode: code`
        CREATE TABLE enrollments (
            id         INTEGER PRIMARY KEY,
            student_id INTEGER NOT NULL REFERENCES students (id),
            course_id  INTEGER NOT NULL REFERENCES courses (id),
            score      INTEGER CHECK (score IS NULL OR score BETWEEN 0 AND 100),
            UNIQUE (student_id, course_id)
        );
      `,
      explanation:
        '多对多关联表如果只建一个自增 id 主键而不加 UNIQUE (student_id, course_id)（或直接用这两列做联合主键），前端连点两下就会插入两条重复选课记录导致学分统计翻倍；同时补齐 NOT NULL、REFERENCES 外键与分数区间 CHECK 约束才能从源头挡住脏数据。',
    },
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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: 'SQLite 像一本随身携带的账本：不用去银行开户，账本本身就是全部数据，翻坏了换一本新的重新抄就行。PostgreSQL 和 MySQL 则像银行：数据放在专门的服务器上，很多人通过柜台（客户端）同时办理业务。',
      definition: 'SQLite 是嵌入式数据库，整个库就是一个文件，适合学习练习；PostgreSQL 与 MySQL 是客户端/服务器数据库，适合多人同时读写的业务系统。用 sqlite3、psql、mysql 等客户端加载 SQL 脚本；以点号或反斜杠开头的命令是客户端命令，不是 SQL。',
    },
    keyTerms: ['sql-term-sqlite', 'sql-term-client', 'sql-term-table'],
    depthGuide: [
      { topic: '用 sqlite3 打开数据库文件并执行 .read 加载脚本', depth: 'master' },
      { topic: '加载后核对各表的行数', depth: 'master' },
      { topic: '认识课程示例数据中的四张表和订单状态', depth: 'master' },
      { topic: '嵌入式与客户端/服务器数据库的区别', depth: 'understand' },
      { topic: 'psql 与 mysql 客户端的命令', depth: 'lookup', note: '用时查本节的对照表' },
      {
        topic: '在本机安装和配置 PostgreSQL 或 MySQL',
        depth: 'delegate',
        note: '让 AI 给出步骤后逐步执行，遇到报错把完整信息交给它；密码由你自己设置和保管',
      },
    ],
    connections: {
      buildsOn: [{ lessonId: 'sql-relational-model', relation: '加载的示例数据，就是上一节讲的客户、订单与订单明细表' }],
      usedIn: [
        { scenario: '在练习库里观察各种数据类型的实际行为', lessonId: 'sql-data-types' },
        { scenario: '从下一章起，每条查询都在示例数据上运行', lessonId: 'sql-select-basics' },
        { scenario: '练习库可以随时重建，放心练习修改与删除', lessonId: 'sql-update-delete' },
        { scenario: '阶段综合实战：为社区图书角设计借阅数据库', caseId: 'sql-case-library-schema' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 30,
    priority: 'core',
    stability: 'evolving',
    lastVerifiedAt: '2026-12',
    tags: ['SQLite', 'PostgreSQL', 'MySQL', '命令行', '示例数据'],
    prerequisites: ['sql-relational-model'],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-practice-env.md',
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
            sqlRun: {
              dataset: 'empty',
              mode: 'runnable',
            },
            language: 'sql',
            filename: 'shop.sql',
            code: SHOP_SAMPLE_SQL,
            explanation: '四张表：客户、商品、订单与订单明细。孙七（id 5）注册后还没有下过单，用于演示左连接。',
          },
          {
            id: 'orders',
            label: 'orders.sql',
            kind: 'neutral',
            sqlRun: {
              dataset: 'empty',
              mode: 'runnable',
            },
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
            sqlRun: {
              dataset: 'shop',
              mode: 'runnable',
            },
            lineNotes: [
              {
                line: 1,
                why: '统计客户表的行数；第一条 SELECT 中的 AS 决定了结果的列名。',
                ifRemoved: '剩下的语句以 UNION ALL 开头，报语法错误。',
              },
              { line: 2, why: '再统计商品表，UNION ALL 把结果追加到上一行的下面。', ifRemoved: '结果少了 products 这一行，其余三行不变。' },
              { line: 3, why: '统计订单表，应该是 10 行。', ifRemoved: '结果少了 orders 这一行。' },
              {
                line: 4,
                why: '统计订单明细表，应该是 13 行；分号表示整条语句结束。',
                ifRemoved: '结果少了 order_items 这一行，同时也删掉了结尾的分号，命令行客户端会显示 ...> 等你继续输入。',
              },
            ],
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
    aiGuidance: {
      specPrompt: '我在 Windows 上学习 SQL，想用 SQLite 命令行工具加载一个 shop.sql 脚本（包含四张表的建表与插入语句）。请给出：1) 下载与安装 sqlite3 的步骤；2) 创建 shop.db 并执行脚本的命令；3) 核对四张表行数的 SQL；4) 想把数据库恢复成初始状态时该怎么做。不要让我连接任何线上数据库。',
      commonAiTraps: [
        'AI 给出的 sqlite3 点命令末尾加了分号，或者把 psql 的 \\dt 当成 SQLite 命令',
        'AI 在 MySQL 建库示例中使用 utf8 而不是 utf8mb4，导入后部分中文和表情符号变成问号',
      ],
      reviewChecklist: ['分清哪些是客户端命令（.tables、\\dt），哪些是 SQL 语句', '确认操作对象是本地的练习库，而不是公司的线上数据库', '加载完成后核对各表行数，与预期一致再开始练习'],
    },
    debugChallenge: {
      title: '为什么这个“重置练习库”的脚本在开启外键检查后执行失败',
      language: 'sql',
      buggyCode: code`
        PRAGMA foreign_keys = ON;

        DROP TABLE IF EXISTS customers;
        DROP TABLE IF EXISTS products;
        DROP TABLE IF EXISTS orders;
        DROP TABLE IF EXISTS order_items;
      `,
      hint: '订单表的 customer_id 引用着客户表。还有订单的时候，客户能先被删掉吗？',
      fixedCode: code`
        PRAGMA foreign_keys = ON;

        DROP TABLE IF EXISTS order_items;
        DROP TABLE IF EXISTS orders;
        DROP TABLE IF EXISTS products;
        DROP TABLE IF EXISTS customers;
      `,
      explanation:
        '开启外键检查后，删除一张仍被其他表引用的表，相当于删除所有仍被引用的行，SQLite 报 FOREIGN KEY constraint failed。删除顺序要与依赖方向相反：先删引用别人的“子表”（订单明细、订单），最后删被引用的“父表”（商品、客户）。',
    },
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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '数据类型像收纳盒的格子形状：圆格子放瓶子，方格子放书，放错了要么装不进去，要么取用时出问题。NULL 则像问卷上空着的一格，它不是 0，也不是空字符串，而是“不知道”。',
      definition: '建表时为每一列声明类型：整数用 INTEGER，金额用 NUMERIC / DECIMAL，文字用 VARCHAR 或 TEXT，日期用 DATE 并按 ISO 8601 书写，时间统一按 UTC 存储。NULL 表示未知，任何值与 NULL 比较都得到未知，WHERE 只保留结果为真的行，判断空值必须用 IS NULL。',
    },
    keyTerms: ['sql-term-data-type', 'sql-term-numeric', 'sql-term-null', 'sql-term-iso-date'],
    depthGuide: [
      { topic: '金额用 NUMERIC / DECIMAL，不用 FLOAT', depth: 'master' },
      { topic: 'NULL 的三值逻辑与 IS NULL', depth: 'master', note: '最常见的静默错误来源之一' },
      { topic: '日期写成 YYYY-MM-DD，时间统一存 UTC', depth: 'master' },
      { topic: 'SQLite 的类型亲和性与 STRICT 表', depth: 'understand' },
      { topic: '三种数据库在自增、布尔、时间类型上的写法', depth: 'lookup', note: '用时查本节的对照表' },
      { topic: '为一张新表起草所有列的类型', depth: 'delegate', note: '让 AI 起草后，要求它逐列说明理由，重点检查金额、时间和允许为空的列' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'sql-relational-model', relation: '为表的每一列选择合适的类型' },
        { lessonId: 'sql-practice-env', relation: '在 SQLite 中观察类型的实际行为' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：为借阅库的每一列选择类型', caseId: 'sql-case-library-schema' },
        { scenario: 'NULL 的三值逻辑决定了 WHERE 的筛选结果', lessonId: 'sql-where-operators' },
        { scenario: '日期函数与数值函数作用在这些类型上', lessonId: 'sql-builtin-functions' },
        { scenario: '建表时类型与约束一起写', lessonId: 'sql-create-table' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 30,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['数据类型', 'NUMERIC', 'VARCHAR', '日期时间', 'NULL'],
    prerequisites: ['sql-practice-env'],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-data-types.md',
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
            sqlRun: {
              dataset: 'empty',
              mode: 'other-database',
              databases: ['postgresql'],
            },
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
            sqlRun: {
              dataset: 'empty',
              mode: 'other-database',
              databases: ['mysql'],
            },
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
            sqlRun: {
              dataset: 'empty',
              mode: 'runnable',
            },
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
            sqlRun: {
              dataset: 'empty',
              mode: 'runnable',
            },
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
            sqlRun: {
              dataset: 'empty',
              mode: 'other-database',
              databases: ['postgresql', 'mysql'],
            },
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
            sqlRun: {
              dataset: 'empty',
              mode: 'runnable',
            },
            lineNotes: [
              {
                line: 1,
                why: '两个未知值是否相等，结果仍然未知，所以是 NULL 而不是真。',
                ifRemoved: '这一行带着 SELECT 关键字，删掉后语句以 NULL IS NULL 开头，报语法错误。',
              },
              {
                line: 2,
                why: '判断是否为空只能用 IS NULL，结果为真（SQLite 显示为 1）。',
                ifRemoved: '结果少了 null_is_null 列，其余不变。',
              },
              { line: 3, why: '任何值与 NULL 运算，结果都是 NULL。', ifRemoved: '结果少了 one_plus_null 列。' },
              {
                line: 4,
                why: 'COALESCE 返回第一个不为 NULL 的参数，这里得到 0。',
                ifRemoved: '第 3 行末尾的逗号后面没有了内容，结尾的分号也随之删除，SQLite 报 incomplete input（语句不完整）。',
              },
            ],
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
    caseIds: ['sql-case-library-schema'],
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
    aiGuidance: {
      specPrompt: '请为“会员支付记录”设计一张 PostgreSQL 表：支付编号自增主键、会员编号、金额（精确到分）、币种（3 位代码，默认 CNY）、支付时间（带时区）、备注（可为空）、是否退款（默认否）。要求：金额用 NUMERIC(12, 2)，时间用 TIMESTAMPTZ，逐列说明类型与是否允许为空的理由，并给出一条查询“备注为空的记录”的 SQL。',
      commonAiTraps: ['AI 把金额写成 FLOAT 或 DOUBLE，累加后对账差几分钱', 'AI 用 = NULL 或 <> 某值 来筛选，把 NULL 行悄悄漏掉'],
      reviewChecklist: [
        '金额列是否为 NUMERIC / DECIMAL，时间是否统一了时区',
        '判断空值是否一律用 IS NULL / IS NOT NULL',
        '“不等于”条件是否考虑了 NULL 行（必要时加 OR 列 IS NULL）',
      ],
    },
    debugChallenge: {
      title: '为什么“不是张三推荐的客户”只查出了 1 位',
      language: 'sql',
      buggyCode: code`
        SELECT id, name, referrer_id
        FROM customers
        WHERE referrer_id <> 1
        ORDER BY id;
      `,
      hint: '孙七和张三自己都没有推荐人，referrer_id 是 NULL。NULL <> 1 的结果是真、假还是未知？',
      fixedCode: code`
        SELECT id, name, referrer_id
        FROM customers
        WHERE referrer_id <> 1 OR referrer_id IS NULL
        ORDER BY id;
      `,
      explanation:
        'NULL 和任何值比较的结果都是“未知”，WHERE 只保留结果为真的行，所以两位没有推荐人的客户被悄悄过滤掉了，只剩李四推荐的赵六。按业务含义，“不是张三推荐的”应该包括没有推荐人的客户，补上 OR referrer_id IS NULL 后得到 3 行。',
    },
    checklist: [
      { id: 'pick-types', text: '能为金额、名称、时间、开关状态选择合适的类型' },
      { id: 'dialect-types', text: '知道三种数据库在自增主键、布尔与时间类型上的差异' },
      { id: 'null-logic', text: '能解释 NULL = NULL 为什么不是真' },
    ],
  },
];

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
    plainIntro: {
      analogy: 'SQLite 像一本随身带走的纸质账本，打开单个 .db 文件就能直接练；PostgreSQL 和 MySQL 像银行金库里的联网服务，多人同时读写、权限严密。初学先用单文件练熟手，工作时再连远程库，绝不在生产库上练手。',
      definition: '通过命令行客户端（sqlite3 / psql / mysql）连接本地练习库、导入建表与示例数据脚本（shop.sql / orders.sql），并用行数核对与元命令确认环境与 UTF-8 字符集正常。',
    },
    keyTerms: ['sql-term-table', 'sql-term-query', 'sql-term-primary-key', 'sql-term-foreign-key'],
    depthGuide: [
      { topic: '使用本页内嵌 SQL 沙盒或本地 sqlite3 跑通示例脚本并核对表行数', depth: 'master', note: '先跑通再往下学，确认每张表都能查出预期行数' },
      { topic: '安全铁律：练手只用本地库，连线上库只申请只读账号', depth: 'master', note: '防止把测试语句误发到生产环境' },
      { topic: 'SQLite、PostgreSQL、MySQL 各自的定位与客户端元命令差异', depth: 'understand', note: '知道 .tables / \\dt / SHOW TABLES 分别对应哪家数据库' },
      { topic: 'Docker 启动 PostgreSQL / MySQL 容器与 utf8mb4 配置参数', depth: 'lookup', note: '搭建团队本地开发环境时直接复制本课命令' },
      { topic: '排查本地数据库连接失败、端口占用或中文导入乱码', depth: 'delegate', note: '把完整错误提示和当前客户端版本发给 AI，核对字符集与连接参数' },
    ],
    connections: {
      buildsOn: [{ lessonId: 'sql-relational-model', relation: '上一课理清了表、主键和外键的关系，本课把包含这四张表的示例库真正跑起来' }],
      usedIn: [
        { scenario: '在已加载的练习库里学习各类数据类型与 NULL 规则', lessonId: 'sql-data-types' },
        { scenario: '使用 orders.sql 与 shop.sql 动手演练每一课的 SELECT 查询', lessonId: 'sql-select-basics' },
        { scenario: '阶段综合实战：在练习库中建起图书借阅系统表并验证约束', caseId: 'sql-case-library-schema' },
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
            lineNotes: [
              { line: 1, why: '给首张表打上字面量标签 \'customers\' 并统计总行数，同时确定整张结果表的列名（table_name, row_count）。', ifRemoved: '后续 UNION ALL 缺少第一段 SELECT，执行直接报语法错误。' },
              {
                line: 2,
                endLine: 4,
                why: '用 UNION ALL 把其余三张表的行数统计纵向拼进同一张结果表，一次运行即可核对全部 4 张表是否导入完整。',
                ifRemoved: '只能看到 customers 一张表的行数，漏检其他三张表是否导入失败。',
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
      specPrompt:
        '请帮我生成在本地快速搭建 SQL 练习环境的命令与验证脚本：1) 优先提供零依赖的 SQLite 或本地 Docker（PostgreSQL 17 / MySQL 8 utf8mb4）启动命令，严禁指向远程生产库；2) 在 SQLite 脚本开头包含 PRAGMA foreign_keys = ON;；3) 附带一条加载后核对所有表行数的验证查询。',
      commonAiTraps: [
        'AI 生成 MySQL 建库语句时常写 DEFAULT CHARSET=utf8（仅 3 字节，存 Emoji 与生僻字直接报错）而非 utf8mb4',
        'AI 常把 PostgreSQL 的 \\dt 或 MySQL 的 SHOW TABLES 混写到 SQLite 脚本里导致语法报错',
      ],
      reviewChecklist: [
        '确认练习连接串只指向本地文件或 localhost 隔离容器，没有接触任何测试/生产库写账号',
        '确认 MySQL 建库和连接参数均显式指定 utf8mb4，避免中文和表情乱码',
        '确认导入示例脚本后执行了行数对账查询并确认与预期完全吻合',
      ],
    },
    debugChallenge: {
      title: '找出这段用于本地 MySQL 初始化练习库的命令里的字符集隐患与导入错漏',
      language: 'bash',
      buggyCode: code`
        # 期望创建支持中文与 Emoji 的本地练习库并导入 shop.sql
        mysql -h prod-db.company.internal -u root -p -e "CREATE DATABASE shop DEFAULT CHARACTER SET utf8"
        mysql -h prod-db.company.internal -u root -p shop < shop.sql
      `,
      hint: '1) -h 指向的机器名是什么？能拿生产主机做练习吗？2) MySQL 里 utf8 和 utf8mb4 有什么区别？',
      fixedCode: code`
        # 仅在本地容器或 localhost 上初始化，且统一使用 4 字节完整 UTF-8（utf8mb4）
        mysql -h 127.0.0.1 -u root -p -e "CREATE DATABASE IF NOT EXISTS shop DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        mysql -h 127.0.0.1 -u root -p --default-character-set=utf8mb4 shop < shop.sql
      `,
      explanation:
        '原脚本犯了两条大忌：1) 直接连公司内网生产主机 prod-db.company.internal 做练习，极易误建误删库；练习环境必须锁死在 127.0.0.1 / 本地 SQLite。2) MySQL 的 utf8 只是最多 3 字节的历史子集，存入 4 字节汉字或 Emoji 会报 Incorrect string value，必须统一改为 utf8mb4。',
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
    plainIntro: {
      analogy: '给列选数据类型像给仓库选包装箱：精密金额必须用十进制保险箱（NUMERIC），用二进制纸箱（FLOAT）会少几厘钱；NULL 不是放着“0 元”的箱子，而是压根没贴标签的“未知包裹”，拿它和任何值比等号答案都只能是“不知道”。',
      definition: '根据业务语义选择整数、定点小数（NUMERIC/DECIMAL）、定/变长文本、布尔与统一 UTC 时间戳类型；理解三种数据库的类型差异，并掌握 NULL 的三值逻辑及 IS NULL / COALESCE 用法。',
    },
    keyTerms: ['sql-term-table', 'sql-term-null', 'sql-term-three-valued', 'sql-term-constraint'],
    depthGuide: [
      { topic: '金额用 NUMERIC/DECIMAL（或整型“分”），禁用 FLOAT/DOUBLE', depth: 'master', note: '杜绝 0.1 + 0.2 != 0.3 导致的财务对账差一分钱' },
      { topic: 'NULL 的三值逻辑：用 IS NULL / IS NOT NULL 与 COALESCE 处理', depth: 'master', note: '永远不写 col = NULL 或 col <> NULL' },
      { topic: '时间统一按 UTC 存储（PostgreSQL 优先 TIMESTAMPTZ）', depth: 'understand', note: '跨时区部署或夏令时切换时不至于把订单算错日期' },
      { topic: 'PostgreSQL、MySQL、SQLite 各自的自增主键与类型亲和性细节', depth: 'lookup', note: '跨库迁移建表语句时对照本课方言对比表查阅' },
      { topic: '将历史业务字段清单映射为严谨的建表列类型方案', depth: 'delegate', note: '让 AI 拟定列类型后，逐项检查金额、时间、布尔与可选列是否允许 NULL' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'sql-relational-model', relation: '每张表由带名称和类型的列组成，本课讲清每一列该选什么类型' },
        { lessonId: 'sql-practice-env', relation: '可在刚搭好的练习环境里直接测试浮点误差与 NULL 三值运算' },
      ],
      usedIn: [
        { scenario: '在单表查询与 WHERE 中正确筛选 IS NULL 并避开 NOT IN 陷阱', lessonId: 'sql-where-operators' },
        { scenario: '在建表 DDL 中把数据类型与 NOT NULL / CHECK 约束结合起来', lessonId: 'sql-create-table' },
        { scenario: '阶段综合实战：为图书借阅系统的每张表挑选精确数据类型', caseId: 'sql-case-library-schema' },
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
            lineNotes: [
              { line: 1, why: '演示 NULL = NULL 的结果仍是 NULL（未知），而不是 TRUE，这就是为什么 WHERE col = NULL 永远查不到行。', ifRemoved: '丢掉 SELECT 关键字导致语句直接语法报错。' },
              { line: 2, why: 'IS NULL 是判断空值的唯一正确运算符，这里返回真（TRUE / 1）。', ifRemoved: '少了正确判空方式的对照。' },
              { line: 3, why: '展示“空值传染性”：任何数与 NULL 相加减乘除，结果全部变成 NULL。', ifRemoved: '看不到算术运算遇到 NULL 时的传染现象。' },
              { line: 4, why: 'COALESCE 返回参数列表中第一个非 NULL 的值，是给空值安全兜底的标准函数。', ifRemoved: '少了最常用的空值兜底解法。' },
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
      specPrompt:
        '请针对 PostgreSQL（并附 SQLite 兼容说明）为电商支付流水表选择精确的列数据类型：1) 所有金额列必须使用 NUMERIC(12, 2) 或以“分”计的 BIGINT，严禁 FLOAT / DOUBLE；2) 时间戳统一使用 TIMESTAMPTZ 按 UTC 存储；3) 明确区分必填列（NOT NULL）与可缺失列（NULL），并对可选列查询统一用 IS NULL / COALESCE 处理。',
      commonAiTraps: [
        'AI 生成商品价格或订单金额列时经常随手写 FLOAT 或 DOUBLE，日积月累造成报表对账差几分钱',
        'AI 常把 VARCHAR(255) 无脑套在所有文本列上，或在判断可空列时写出 WHERE discount <> 0 意外漏掉 discount IS NULL 的行',
      ],
      reviewChecklist: [
        '检查建表脚本中没有任何金额/税率/余额字段使用 FLOAT、REAL 或 DOUBLE',
        '检查所有时间字段约定统一时区（PostgreSQL 用 TIMESTAMPTZ），不混存本地字符串时间',
        '检查对可空列的过滤与运算全部使用了 IS NULL / IS NOT NULL 或 COALESCE',
      ],
    },
    debugChallenge: {
      title: '找出这段“统计未填写备注的订单总优惠金额”建表与查询中的两处类型与 NULL 缺陷',
      language: 'sql',
      buggyCode: code`
        CREATE TABLE invoice_items (
            id       INTEGER PRIMARY KEY,
            amount   DOUBLE PRECISION NOT NULL,
            discount DOUBLE PRECISION,
            note     TEXT
        );

        -- 期望找出没有备注的行，并计算折后实付（无折扣按 0 算）
        SELECT id, amount - discount AS net_amount
        FROM invoice_items
        WHERE note = NULL;
      `,
      hint: '1) 金额列用 DOUBLE PRECISION 会有什么精度问题？2) WHERE note = NULL 能查出几行？3) discount 为 NULL 时，amount - discount 等于多少？',
      fixedCode: code`
        CREATE TABLE invoice_items (
            id       INTEGER PRIMARY KEY,
            amount   NUMERIC(12, 2) NOT NULL,
            discount NUMERIC(12, 2),
            note     TEXT
        );

        SELECT id, amount - COALESCE(discount, 0) AS net_amount
        FROM invoice_items
        WHERE note IS NULL;
      `,
      explanation:
        '原 SQL 踩中三处典型坑：1) 金额列用了二进制浮点 DOUBLE PRECISION，应改为十进制精确类型 NUMERIC(12, 2)；2) WHERE note = NULL 结果恒为 UNKNOWN，永远查不到任何行，必须改为 note IS NULL；3) discount 为 NULL 时 amount - discount 整项被传染成 NULL，必须写成 COALESCE(discount, 0) 兜底。',
    },
    checklist: [
      { id: 'pick-types', text: '能为金额、名称、时间、开关状态选择合适的类型' },
      { id: 'dialect-types', text: '知道三种数据库在自增主键、布尔与时间类型上的差异' },
      { id: 'null-logic', text: '能解释 NULL = NULL 为什么不是真' },
    ],
  },
];

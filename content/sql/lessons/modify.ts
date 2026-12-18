import { code, type ILesson } from '@/types';

const COUPONS_DDL = code`
  CREATE TABLE coupons (
      id          INTEGER PRIMARY KEY,
      code        VARCHAR(20)    NOT NULL UNIQUE,
      discount    NUMERIC(10, 2) NOT NULL CHECK (discount > 0),
      min_amount  NUMERIC(10, 2) NOT NULL DEFAULT 0,
      expires_on  DATE           NOT NULL,
      customer_id INTEGER,
      FOREIGN KEY (customer_id) REFERENCES customers (id)   -- 为空表示所有客户可用
  );
`;

export const modifyLessons: ILesson[] = [
  {
    id: 'sql-create-table',
    slug: 'create-table',
    subjectId: 'sql',
    moduleId: 'sql-mod-modify',
    order: 1,
    title: 'CREATE TABLE 与约束',
    summary: '用 DDL 建表，并通过主键、NOT NULL、UNIQUE、CHECK、DEFAULT 与外键约束，让数据库替你挡住不合法的数据。',
    keyTakeaway: '约束是写在表结构里的业务规则：应用代码会有漏洞、会被绕过，数据库约束却对所有写入一视同仁，是数据质量的最后一道防线。',
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '约束像表格上印好的填写规则：“此栏必填”“编号不能重复”“金额必须大于 0”。不管是谁来填表，填错了都会被当场退回，而不是等到月底对账时才发现。',
      definition: 'CREATE TABLE 定义表结构。每列写成“列名 类型 约束”。表级 FOREIGN KEY 指定引用关系。本站 SQLite 已启用外键检查，其他连接请先检查设置。',
    },
    keyTerms: ['sql-term-ddl', 'sql-term-constraint', 'sql-term-default', 'sql-term-auto-increment'],
    depthGuide: [
      { topic: '为业务表写出主键、非空、唯一、检查与默认值约束', depth: 'master' },
      { topic: '用 PRAGMA foreign_keys 核对 SQLite 连接是否启用了外键检查', depth: 'master' },
      { topic: '建表语句最后一列后面不能有逗号', depth: 'master' },
      { topic: '约束靠索引和逐行检查实现，UNIQUE 允许多个 NULL', depth: 'understand' },
      { topic: '三种数据库自增主键与约束的写法差异', depth: 'lookup', note: '用时查本节对照表' },
      { topic: '根据需求文档起草整套建表语句', depth: 'delegate', note: '让 AI 起草后，逐列检查能否为空、能否重复、取值范围与外键方向' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'sql-relational-model', relation: '主键与外键在建表时声明' },
        { lessonId: 'sql-data-types', relation: '为每一列选择类型' },
      ],
      usedIn: [
        { scenario: '约束在插入数据时生效', lessonId: 'sql-insert' },
        { scenario: '外键阻止删除仍被引用的行', lessonId: 'sql-update-delete' },
        { scenario: '阶段综合实战：用约束挡住重复注册和错误的积分流水', caseId: 'sql-case-member-points' },
        { scenario: '在已有的表上增加列与约束', lessonId: 'sql-alter-table' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['DDL', 'CREATE TABLE', '约束', 'CHECK', 'UNIQUE', 'DEFAULT'],
    prerequisites: ['sql-data-types', 'sql-relational-model'],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-create-table.md',
    codeSnippets: [
      {
        id: 'sql-ddl-coupons',
        title: '优惠券表：常用约束一次用齐',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'coupons.sql',
            kind: 'neutral',
            sqlRun: {
              dataset: 'shop',
              mode: 'runnable',
            },
            lineNotes: [
              { line: 1, why: '新建 coupons 表，括号里逐列定义。', ifRemoved: '下面的列定义失去所属的语句，报语法错误。' },
              {
                line: 2,
                why: '主键：每张券一个不重复的编号。',
                ifRemoved: '表中没有 id 列：带 id 的 INSERT 会报 table coupons has no column named id，其他表也无法用外键引用某一张券。',
              },
              {
                line: 3,
                why: 'NOT NULL UNIQUE：券码必填且不能重复，重复时报 UNIQUE constraint failed: coupons.code。',
                ifRemoved: '表中没有券码列，用户无法凭券码使用优惠券。',
              },
              { line: 4, why: 'CHECK 约束拒绝 0 元或负数的优惠金额。', ifRemoved: '表中没有优惠金额，这张券不知道能抵扣多少钱。' },
              { line: 5, why: 'DEFAULT 0：插入时不提供使用门槛，就按“无门槛”处理。', ifRemoved: '表中没有使用门槛，满减规则无法表达。' },
              { line: 6, why: '过期日期必填。', ifRemoved: '券永远不会过期，无法实现到期失效。' },
              { line: 7, why: '允许客户编号为空，空值表示所有客户都能使用。', ifRemoved: '下一行外键将引用未定义的列。' },
              { line: 8, why: '表级外键保证非空客户编号确实存在，兼容 MySQL 8.0。', ifRemoved: '还需删去前一行尾逗号，之后数据库将不再检查客户编号。' },
            ],
            language: 'sql',
            filename: 'coupons.sql',
            code: COUPONS_DDL,
            explanation:
              'PRIMARY KEY 唯一标识每一行；NOT NULL 禁止缺失；UNIQUE 保证券码不重复；CHECK 校验取值范围；DEFAULT 在插入时未提供值的情况下自动填充；REFERENCES 声明外键。',
          },
        ],
        tags: ['约束'],
      },
      {
        id: 'sql-ddl-check-violation',
        title: '约束如何拦截不合法的数据',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '违反 CHECK 约束（PostgreSQL）',
            kind: 'bad',
            sqlRun: {
              dataset: 'shop',
              mode: 'expected-error',
              expectedError: 'CHECK constraint failed',
              setup: code`
                CREATE TABLE coupons (
                    id          INTEGER PRIMARY KEY,
                    code        VARCHAR(20)    NOT NULL UNIQUE,
                    discount    NUMERIC(10, 2) NOT NULL CHECK (discount > 0),
                    min_amount  NUMERIC(10, 2) NOT NULL DEFAULT 0,
                    expires_on  DATE           NOT NULL,
                    customer_id INTEGER,
                    FOREIGN KEY (customer_id) REFERENCES customers (id)
                );
              `,
            },
            language: 'sql',
            code: code`
              INSERT INTO coupons (id, code, discount, expires_on)
              VALUES (1, 'NEW10', 0, '2026-12-31');
            `,
            explanation: '优惠金额为 0 违反了 CHECK (discount > 0)，整条 INSERT 被拒绝，表中不会留下任何数据。约束名由“表名_列名_check”自动生成。',
            preset: {
              status: 'error',
              stderr: 'ERROR:  new row for relation "coupons" violates check constraint "coupons_discount_check"',
            },
          },
          {
            id: 'good',
            label: '合法数据',
            kind: 'good',
            sqlRun: {
              dataset: 'shop',
              mode: 'runnable',
              setup: code`
                CREATE TABLE coupons (
                    id          INTEGER PRIMARY KEY,
                    code        VARCHAR(20)    NOT NULL UNIQUE,
                    discount    NUMERIC(10, 2) NOT NULL CHECK (discount > 0),
                    min_amount  NUMERIC(10, 2) NOT NULL DEFAULT 0,
                    expires_on  DATE           NOT NULL,
                    customer_id INTEGER,
                    FOREIGN KEY (customer_id) REFERENCES customers (id)
                );
              `,
            },
            language: 'sql',
            code: code`
              INSERT INTO coupons (id, code, discount, expires_on)
              VALUES (1, 'NEW10', 10, '2026-12-31');
            `,
            explanation: '未提供的 min_amount 取默认值 0，customer_id 为 NULL。psql 显示的 INSERT 0 1 表示插入了 1 行（中间的 0 是历史遗留字段）。',
            preset: { status: 'success', stdout: 'INSERT 0 1' },
          },
        ],
        tags: ['CHECK'],
      },
      {
        id: 'sql-ddl-sqlite-fk',
        title: '检查 SQLite 连接的外键设置',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'SQLite',
            kind: 'neutral',
            sqlRun: {
              dataset: 'empty',
              mode: 'runnable',
            },
            language: 'sql',
            code: code`
              PRAGMA foreign_keys = ON;   -- 每次打开连接都要执行一次
              PRAGMA foreign_keys;        -- 返回 1 表示已开启
            `,
            explanation: '本站已开启外键检查。其他 SQLite 连接先执行 PRAGMA foreign_keys 检查，返回 0 时应在事务外启用。MySQL 8.0 使用表级 FOREIGN KEY 声明。',
            preset: { status: 'success', table: { columns: ['foreign_keys'], rows: [[1]] } },
          },
        ],
        tags: ['外键', 'SQLite'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-heima-mysql', focus: '基础篇 DDL 表操作与「约束」章节' }],
    references: [
      { resourceId: 'res-pg-docs', focus: '5.5 节 Constraints' },
      { resourceId: 'res-sqlite-docs', focus: 'SQLite Foreign Key Support' },
      { resourceId: 'res-runoob', focus: 'MySQL 教程 › 创建数据表' },
    ],
    caseIds: ['sql-case-member-points'],
    pitfalls: [
      {
        title: '只在应用层做校验',
        description: '后台脚本、数据修复 SQL 或另一个服务直接写库时会绕过应用层校验，脏数据由此进入数据库。',
        fix: '把关键规则（非空、唯一、取值范围、外键）声明为数据库约束，应用层校验只负责给用户友好的提示。',
      },
      {
        title: 'MySQL 旧版本忽略 CHECK',
        description: 'MySQL 8.0.16 之前会解析 CHECK 约束但不执行，升级前写入的数据可能并不满足约束。',
        fix: '使用 MySQL 8.0.16 及以上版本；对历史数据先用 SELECT 找出违规行并修正，再添加约束。',
      },
    ],
    aiGuidance: {
      specPrompt: '请为“员工”设计建表语句，目标数据库是 PostgreSQL：工号唯一且必填，姓名必填，月薪必须大于 0（NUMERIC(10, 2)），入职日期必填，部门编号引用 departments(id)、默认值 1，离职日期可为空但不能早于入职日期（用命名的表级 CHECK 约束）。请逐列说明约束的理由，并给出一条会违反每个约束的 INSERT 示例。',
      commonAiTraps: [
        'AI 生成的建表语句只有类型、没有约束，或者把所有列都设为 NOT NULL，连真正可能缺失的字段也不例外',
        'AI 在 SQLite 示例中声明了外键，却没有提醒需要 PRAGMA foreign_keys = ON',
      ],
      reviewChecklist: ['每一列都问四个问题：能否为空、能否重复、取值范围、是否引用其他表', '涉及多列的规则是否写成了命名的表级约束', '在 SQLite 中验证外键前，是否开启了外键检查'],
    },
    debugChallenge: {
      title: '为什么库存表里出现了负数库存和重复的商品编号',
      language: 'sql',
      buggyCode: code`
        CREATE TABLE stock (
            id    INTEGER PRIMARY KEY,
            sku   VARCHAR(20),
            name  VARCHAR(50),
            qty   INTEGER
        );

        INSERT INTO stock (id, sku, name, qty) VALUES
            (1, 'K-01', '静音键盘', 5),
            (2, 'K-01', '静音键盘', -3);

        SELECT sku, SUM(qty) AS total_qty FROM stock GROUP BY sku;
      `,
      hint: '“编号不能重复”“库存不能为负”这些规则，写在了表结构的哪里？',
      fixedCode: code`
        CREATE TABLE stock (
            id    INTEGER PRIMARY KEY,
            sku   VARCHAR(20) NOT NULL UNIQUE,
            name  VARCHAR(50) NOT NULL,
            qty   INTEGER     NOT NULL DEFAULT 0 CHECK (qty >= 0)
        );

        INSERT INTO stock (id, sku, name, qty) VALUES
            (1, 'K-01', '静音键盘', 5);

        SELECT sku, SUM(qty) AS total_qty FROM stock GROUP BY sku;
      `,
      explanation:
        '建表时只写了类型，没有任何约束：重复的商品编号、负数库存都被照单全收，汇总出的库存是 2，看起来还像是合理的数字。给 sku 加上 NOT NULL UNIQUE、给 qty 加上 CHECK (qty >= 0) 之后，原来的第二行数据会在插入时就被拒绝。',
    },
    checklist: [
      { id: 'write-ddl', text: '能为一张业务表写出带主键、非空、唯一、检查与默认值约束的建表语句' },
      { id: 'fk-sqlite', text: '知道 SQLite 默认不检查外键以及如何开启' },
    ],
  },
  {
    id: 'sql-insert',
    slug: 'insert',
    subjectId: 'sql',
    moduleId: 'sql-mod-modify',
    order: 2,
    title: 'INSERT：插入数据',
    summary: '单行与多行插入、INSERT … SELECT 从查询结果插入；始终写明列名，让语句不受表结构变化影响。',
    keyTakeaway: 'INSERT 一律写列名列表：省略列名时值按建表顺序对应，一旦列的顺序或数量变化，数据就会悄悄写错列。',
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: 'INSERT 像往登记簿里添一行：先写清楚每个栏目的名字，再一一对应地填值，就算以后登记簿多了一栏，也不会填错格子。从程序里插入数据时，要用参数化查询，就像让客人在固定的格子里填写，而不是让他在你的整张表上随意涂写。',
      definition: 'INSERT INTO 表 (列名列表) VALUES (...) 插入数据，一条语句可以插入多行，并且是一个整体：要么全部写入，要么全部失败。INSERT … SELECT 把查询结果直接写入表。未列出的列取默认值，显式写 NULL 则不会使用默认值。程序中插入数据要用参数占位符，批量插入放在一个事务里。',
    },
    keyTerms: ['sql-term-constraint', 'sql-term-default', 'sql-term-sql-injection'],
    depthGuide: [
      { topic: 'INSERT 一律写列名列表', depth: 'master' },
      { topic: '多行 VALUES 与 INSERT … SELECT', depth: 'master' },
      { topic: '程序里用参数化查询，绝不拼接字符串', depth: 'master' },
      { topic: '批量插入为什么要放在一个事务中', depth: 'understand' },
      { topic: 'RETURNING、LAST_INSERT_ID 与 COPY、LOAD DATA 等批量导入命令', depth: 'lookup' },
      { topic: '编写一次性的数据迁移或批量导入脚本', depth: 'delegate', note: '让 AI 写完后，先在练习库上运行，核对导入前后的行数与金额合计' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'sql-create-table', relation: '插入的数据必须满足建表时声明的约束' },
        { lessonId: 'sql-group-by', relation: 'INSERT … SELECT 可以直接写入分组汇总的结果' },
      ],
      usedIn: [
        { scenario: '修改和删除已插入的数据', lessonId: 'sql-update-delete' },
        { scenario: '阶段综合实战：批量导入会员与积分流水', caseId: 'sql-case-member-points' },
        { scenario: '存在则更新、不存在则插入', lessonId: 'sql-upsert' },
        { scenario: '在 Python 中用参数化查询插入数据', lessonId: 'sql-python-sqlite3' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 25,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['INSERT', 'INSERT SELECT', '批量插入', 'DML'],
    prerequisites: ['sql-create-table'],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-insert.md',
    codeSnippets: [
      {
        id: 'sql-insert-multi',
        title: '一条语句插入多行',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'new_products.sql',
            kind: 'neutral',
            sqlRun: {
              dataset: 'shop',
              mode: 'runnable',
            },
            language: 'sql',
            code: code`
              INSERT INTO products (id, name, category, price) VALUES
                  (5, '机械键盘',   '外设', 399.00),
                  (6, 'USB 集线器', '配件',  89.00);

              SELECT id, name, price FROM products WHERE id >= 5 ORDER BY id;
            `,
            explanation: '多行 VALUES 只需一次网络往返，比循环执行单行 INSERT 快得多；三种数据库都支持这种写法。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'name', 'price'],
                rows: [
                  [5, '机械键盘', '399.00'],
                  [6, 'USB 集线器', '89.00'],
                ],
              },
            },
          },
        ],
        tags: ['多行插入'],
      },
      {
        id: 'sql-insert-select',
        title: 'INSERT … SELECT：归档 10 月订单',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'archive.sql',
            kind: 'neutral',
            sqlRun: {
              dataset: 'shop',
              mode: 'runnable',
            },
            lineNotes: [
              { line: 1, why: '新建归档表。', ifRemoved: '下面的列定义失去所属的语句，报语法错误。' },
              {
                line: 2,
                why: '归档表的主键沿用原订单的编号。',
                ifRemoved: '归档表没有 id 列，第 7 行的 INSERT 报 table order_archive has no column named id。',
              },
              {
                line: 3,
                why: '客户编号。',
                ifRemoved: '第 7 行的 INSERT 报 table order_archive has no column named customer_id。',
              },
              { line: 4, why: '金额。这是最后一列，后面不能有逗号。', ifRemoved: '第 3 行末尾多出一个逗号，紧接着就是右括号，报语法错误。' },
              {
                line: 7,
                why: 'INSERT INTO 后面写明目标列，与下面 SELECT 的列按位置对应。',
                ifRemoved: '下面的 SELECT 只是把 10 月的订单查了出来，并没有写入归档表，最后查询归档表得到 0 行。',
              },
              { line: 8, why: 'SELECT 的三列按位置写入 id、customer_id、amount。', ifRemoved: '语句缺少要写入的数据来源，报语法错误。' },
              { line: 9, why: '数据来自订单表。', ifRemoved: '报 no such column: id：数据库不知道这些列来自哪张表。' },
              {
                line: 10,
                why: '只归档 11 月 1 日之前的订单。',
                ifRemoved: '这一行带着结尾的分号，删掉后 INSERT 和下一条 SELECT 连在一起，报语法错误；如果只删条件、保留分号，全部 10 笔订单都会被写进归档表。',
              },
              { line: 12, why: '查询归档表，确认写入了 3 行。', ifRemoved: '归档照常完成，只是看不到结果。' },
            ],
            language: 'sql',
            code: code`
              CREATE TABLE order_archive (
                  id          INTEGER PRIMARY KEY,
                  customer_id INTEGER        NOT NULL,
                  amount      NUMERIC(10, 2) NOT NULL
              );

              INSERT INTO order_archive (id, customer_id, amount)
              SELECT id, customer_id, amount
              FROM orders
              WHERE order_date < '2026-11-01';

              SELECT id, customer_id, amount FROM order_archive ORDER BY id;
            `,
            explanation: 'SELECT 的结果直接写入目标表，数据不经过客户端，适合归档、生成汇总表等批量操作。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'customer_id', 'amount'],
                rows: [
                  [101, 1, '258.00'],
                  [102, 2, '899.00'],
                  [103, 1, '59.00'],
                ],
              },
            },
          },
        ],
        tags: ['INSERT SELECT', '归档'],
      },
      {
        id: 'sql-insert-columns',
        title: '省略列名的风险',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '省略列名（PostgreSQL）',
            kind: 'bad',
            sqlRun: {
              dataset: 'shop',
              mode: 'other-database',
              databases: ['postgresql'],
            },
            language: 'sql',
            code: code`
              -- 误以为列顺序是 id, name, price, category
              INSERT INTO products VALUES (7, '游戏手柄', 259.00, '外设');
            `,
            explanation: "实际列顺序是 id, name, category, price：259.00 被写进 category，'外设' 被当作价格而报错。SQLite 不做严格类型检查，同样的语句会“成功”写入一行错位的数据。",
            preset: {
              status: 'error',
              stderr: 'ERROR:  invalid input syntax for type numeric: "外设"',
            },
          },
          {
            id: 'good',
            label: '写明列名',
            kind: 'good',
            sqlRun: {
              dataset: 'shop',
              mode: 'runnable',
            },
            language: 'sql',
            code: code`
              INSERT INTO products (id, name, price, category)
              VALUES (7, '游戏手柄', 259.00, '外设');
            `,
            explanation: '值与列名一一对应，不依赖建表时的列顺序；以后表中新增带默认值的列，这条语句也不需要修改。',
            preset: { status: 'success', stdout: 'INSERT 0 1' },
          },
        ],
        tags: ['列名列表'],
      },
    ],
    videos: [
      { resourceId: 'res-sql-video-heima-mysql', focus: '基础篇 DML 添加数据' },
      { resourceId: 'res-sql-video-bro-mysql', focus: 'INSERT 相关章节' },
    ],
    references: [
      { resourceId: 'res-sqlbolt', focus: 'SQL Lesson 13：Inserting rows' },
      { resourceId: 'res-pg-docs', focus: 'SQL Commands › INSERT' },
    ],
    caseIds: ['sql-case-member-points'],
    pitfalls: [
      {
        title: '在循环中逐行插入',
        description: '在程序里循环执行上万次单行 INSERT，每次都要一次网络往返和一次事务提交，速度可能比批量插入慢上百倍。',
        fix: '使用多行 VALUES、驱动的 executemany，并把整批插入放在同一个事务中；超大批量使用 COPY（PostgreSQL）或 LOAD DATA（MySQL）。',
      },
      {
        title: '手动指定自增主键',
        description: '在 PostgreSQL 中手动插入了 id = 100 后，序列并不知道，之后自动生成到 100 时就会主键冲突。',
        fix: '让数据库生成自增主键；迁移数据后需要用 setval 把序列调整到当前最大值之后。',
      },
    ],
    aiGuidance: {
      specPrompt: '请用 Python 自带的 sqlite3 把一个 CSV 文件中的商品（列：sku, name, category, price）批量导入 products 表。要求：1) INSERT 写明列名；2) 用 ? 占位符和 executemany，不用字符串拼接或 f-string；3) 整批插入放在一个事务中，任何一行出错就整体回滚并打印出错行；4) 导入前后各打印一次表的行数。',
      commonAiTraps: ['AI 用 f-string 把值拼进 SQL，带单引号的商品名直接报错，还留下了 SQL 注入漏洞', 'AI 在循环里逐条 INSERT 并逐条提交，数据量一大就慢上百倍'],
      reviewChecklist: ['每条 INSERT 是否都写了列名列表', 'SQL 中是否只有占位符，没有拼接任何外部输入', '批量写入是否在一个事务中，失败时能否整体回滚'],
    },
    debugChallenge: {
      title: '为什么新加的游戏手柄价格显示成了“外设”',
      language: 'sql',
      buggyCode: code`
        -- 误以为列顺序是 id, name, price, category
        INSERT INTO products VALUES (7, '游戏手柄', 259.00, '外设');

        SELECT id, name, category, price FROM products WHERE id = 7;
      `,
      hint: 'products 表建表时的列顺序是什么？省略列名时，值按什么顺序对应到列？',
      fixedCode: code`
        INSERT INTO products (id, name, price, category)
        VALUES (7, '游戏手柄', 259.00, '外设');

        SELECT id, name, category, price FROM products WHERE id = 7;
      `,
      explanation:
        '省略列名时，值按建表时的列顺序 id, name, category, price 依次对应，259.00 被写进了 category，“外设”被写进了 price。PostgreSQL 会因为类型不符报错，SQLite 却照单全收，留下一行错位的数据。写明列名之后，值与列一一对应，不再依赖建表时的顺序。',
    },
    checklist: [
      { id: 'insert-columns', text: '写 INSERT 时总是带上列名列表' },
      { id: 'insert-select', text: '能用 INSERT … SELECT 批量写入查询结果' },
    ],
  },
  {
    id: 'sql-update-delete',
    slug: 'update-delete',
    subjectId: 'sql',
    moduleId: 'sql-mod-modify',
    order: 3,
    title: 'UPDATE 与 DELETE：安全地修改数据',
    summary: '用 UPDATE 修改、DELETE 删除数据。养成“先用相同条件 SELECT、再在事务中修改、核对影响行数后提交”的习惯。',
    keyTakeaway: '执行 UPDATE / DELETE 前，先用同样的 WHERE 条件 SELECT 一遍确认影响范围；没有 WHERE 的修改语句会作用于整张表。',
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '修改数据前先 SELECT，就像剪头发前先在镜子里比划好要剪哪里；事务就像网购的购物车，商品可以随时加减，点“提交订单”才真正生效，中途反悔清空就好。忘了写 WHERE，相当于对整条街的人说“你们的头发都剪短”。',
      definition: 'UPDATE … SET … WHERE 修改满足条件的行，DELETE FROM … WHERE 删除满足条件的行，省略 WHERE 会作用于整张表。安全的做法是：先用相同条件 SELECT 确认范围，再在 BEGIN 与 COMMIT 之间执行修改，核对影响行数后提交，不一致就 ROLLBACK。外键会阻止删除仍被引用的行。',
    },
    keyTerms: ['sql-term-transaction', 'sql-term-foreign-key', 'sql-term-soft-delete'],
    depthGuide: [
      { topic: '先 SELECT、在事务中修改、核对行数后提交', depth: 'master' },
      { topic: 'UPDATE 与 DELETE 的 WHERE 条件', depth: 'master' },
      { topic: '外键阻止删除时，先删子表再删父表', depth: 'master' },
      { topic: '事务的可见性与 MVCC', depth: 'understand' },
      { topic: 'TRUNCATE、ON DELETE CASCADE 与各数据库的安全模式', depth: 'lookup' },
      { topic: '编写一次性的数据修复 SQL', depth: 'delegate', note: '让 AI 给出统计影响行数的 SELECT 和包在事务里的修改，先自己执行 SELECT 核对' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'sql-where-operators', relation: 'WHERE 条件决定了修改哪些行' },
        { lessonId: 'sql-create-table', relation: '外键约束会阻止删除仍被引用的行' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：在事务中撤销错发的积分', caseId: 'sql-case-member-points' },
        { scenario: '事务的隔离级别与锁', lessonId: 'sql-transactions-acid' },
        { scenario: '存在则更新、不存在则插入', lessonId: 'sql-upsert' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 30,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['UPDATE', 'DELETE', 'DML', '事务', '外键'],
    prerequisites: ['sql-insert'],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-update-delete.md',
    codeSnippets: [
      {
        id: 'sql-update-price',
        title: '外设类商品打九折',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'discount.sql',
            kind: 'neutral',
            sqlRun: {
              dataset: 'shop',
              mode: 'runnable',
            },
            language: 'sql',
            code: code`
              UPDATE products
              SET price = price * 0.9
              WHERE category = '外设';

              SELECT id, name, price FROM products ORDER BY id;
            `,
            explanation: 'SET 右侧可以引用当前行的旧值。price 是 NUMERIC(10, 2)，PostgreSQL 与 MySQL 会自动四舍五入到两位小数。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'name', 'price'],
                rows: [
                  [1, '静音键盘', '179.10'],
                  [2, '无线鼠标', '53.10'],
                  [3, '降噪耳机', '899.00'],
                  [4, '显示器支架', '129.00'],
                ],
              },
            },
          },
        ],
        tags: ['UPDATE'],
      },
      {
        id: 'sql-update-safe',
        title: '修改前确认影响范围',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '漏写 WHERE',
            kind: 'bad',
            sqlRun: {
              dataset: 'shop',
              mode: 'runnable',
            },
            language: 'sql',
            code: code`
              -- 本意是取消订单 108
              UPDATE orders SET status = 'cancelled';
            `,
            explanation: '没有 WHERE 的 UPDATE 修改了全部 10 笔订单，且在自动提交模式下立即生效，只能靠备份恢复。',
            preset: { status: 'success', stdout: 'UPDATE 10' },
          },
          {
            id: 'good',
            label: '事务中修改并核对行数',
            kind: 'good',
            sqlRun: {
              dataset: 'shop',
              mode: 'runnable',
            },
            lineNotes: [
              {
                line: 1,
                why: '开启事务：COMMIT 之前，修改只对当前连接可见，还可以用 ROLLBACK 撤销。',
                ifRemoved: 'UPDATE 在自动提交模式下立即生效，没有反悔的机会；第 8 行的 COMMIT 还会报错 cannot commit - no transaction is active。',
              },
              { line: 3, endLine: 4, why: '把订单状态改为已取消。', ifRemoved: '删掉第 3 行或第 4 行，语句缺少要修改的表或要修改的内容，报语法错误。' },
              {
                line: 5,
                why: '只修改 108 号订单。',
                ifRemoved: '整行删掉会连同分号一起删除，语句报语法错误；如果只删掉 WHERE 条件、保留分号，10 笔订单会全部被改成已取消。',
              },
              { line: 8, why: '影响行数与预期的 1 行一致，提交事务，修改正式生效。', ifRemoved: '事务一直没有提交：其他连接看不到这次修改，连接断开时修改会被回滚。' },
            ],
            language: 'sql',
            code: code`
              BEGIN;

              UPDATE orders
              SET status = 'cancelled'
              WHERE id = 108;
              -- 客户端显示 UPDATE 1，与预期一致才提交；不一致就执行 ROLLBACK

              COMMIT;
            `,
            explanation: '在显式事务中执行修改，提交前还有反悔的机会。MySQL 客户端可以开启 --safe-updates，拒绝执行不带键条件的 UPDATE 与 DELETE。',
            preset: { status: 'success', stdout: 'BEGIN\nUPDATE 1\nCOMMIT' },
          },
        ],
        tags: ['WHERE', '事务'],
      },
      {
        id: 'sql-delete-fk',
        title: '外键保护：删除仍被引用的商品',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'PostgreSQL',
            kind: 'neutral',
            sqlRun: {
              dataset: 'shop',
              mode: 'expected-error',
              expectedError: 'FOREIGN KEY constraint failed',
            },
            language: 'sql',
            code: code`
              DELETE FROM products WHERE id = 4;
            `,
            explanation: '订单明细仍引用着显示器支架，外键阻止了删除，避免订单明细指向不存在的商品。实际业务中商品通常用“下架”状态做软删除，而不是物理删除。',
            preset: {
              status: 'error',
              stderr:
                'ERROR:  update or delete on table "products" violates foreign key constraint "order_items_product_id_fkey" on table "order_items"\nDETAIL:  Key (id)=(4) is still referenced from table "order_items".',
            },
          },
        ],
        tags: ['DELETE', '外键'],
      },
    ],
    videos: [
      { resourceId: 'res-sql-video-alex-update-delete', focus: '完整观看' },
      { resourceId: 'res-sql-video-heima-mysql', focus: '基础篇 DML 修改与删除数据' },
    ],
    references: [
      { resourceId: 'res-sqlbolt', focus: 'SQL Lesson 14–15：Updating 与 Deleting rows' },
      { resourceId: 'res-liaoxuefeng', focus: 'SQL 教程 › 修改数据' },
    ],
    caseIds: ['sql-case-member-points'],
    pitfalls: [
      {
        title: 'UPDATE / DELETE 漏写 WHERE',
        description: '一条没有 WHERE 的语句会修改或删除整张表，在自动提交模式下立即生效。',
        fix: '先用相同条件 SELECT 确认行数；在显式事务中执行并核对影响行数；MySQL 客户端开启 --safe-updates。',
      },
      {
        title: '用 DELETE 清空大表',
        description: 'DELETE 逐行删除并记录日志，清空千万行的表可能执行很久、产生大量日志并长时间锁表。',
        fix: '需要清空整张表时使用 TRUNCATE TABLE；只删除部分数据时按主键范围分批 DELETE。',
      },
    ],
    aiGuidance: {
      specPrompt: '请帮我写一段数据修复 SQL：把 2026-12-11 之前创建、状态为 pending 的订单改为 cancelled。要求按三步给出：1) 用完全相同的 WHERE 条件统计影响行数的 SELECT；2) 包在 BEGIN 与 COMMIT 之间的 UPDATE，并注明预期影响行数；3) 行数不一致时的 ROLLBACK。WHERE 中同时出现 AND 与 OR 时必须加括号。',
      commonAiTraps: ['AI 给出的 UPDATE / DELETE 没有包在事务中，也没有先统计影响行数', 'AI 在 WHERE 中混用 AND 与 OR 却不加括号，修改范围比预期大'],
      reviewChecklist: ['修改语句的 WHERE 是否与确认范围的 SELECT 完全相同', '是否在事务中执行，并根据影响行数决定提交或回滚', '混用 AND 与 OR 时是否加了括号'],
    },
    debugChallenge: {
      title: '为什么“归档 11 月 1 日之前的已取消或已退款订单”动到了 11 月的订单',
      language: 'sql',
      buggyCode: code`
        UPDATE orders
        SET status = 'archived'
        WHERE status = 'cancelled' OR status = 'refunded' AND order_date < '2026-11-01';

        SELECT id, order_date, status FROM orders WHERE status = 'archived';
      `,
      hint: 'AND 和 OR 谁的优先级更高？这个条件实际被理解成了什么？',
      fixedCode: code`
        UPDATE orders
        SET status = 'archived'
        WHERE (status = 'cancelled' OR status = 'refunded') AND order_date < '2026-11-01';

        SELECT id, order_date, status FROM orders WHERE status = 'archived';
      `,
      explanation:
        'AND 的优先级高于 OR，原条件被理解为“已取消的订单（不论日期），或者 11 月 1 日之前已退款的订单”，于是 11 月 2 日的 104 号订单被错误归档。加上括号后条件才是本意：11 月 1 日之前确实没有已取消或已退款的订单，正确的修改应该影响 0 行。修改数据前先用相同条件 SELECT 一遍，就能在执行前发现这个问题。',
    },
    checklist: [
      { id: 'select-first', text: '修改数据前会先用相同条件 SELECT 确认影响范围' },
      { id: 'tx-modify', text: '能在事务中执行修改并根据影响行数决定提交或回滚' },
      { id: 'fk-delete', text: '能解释外键为什么会阻止删除' },
    ],
  },
  {
    id: 'sql-alter-table',
    slug: 'alter-table',
    subjectId: 'sql',
    moduleId: 'sql-mod-modify',
    order: 4,
    title: 'ALTER TABLE：修改表结构',
    summary: '新增、重命名、删除列，以及为已有表添加约束；了解三种数据库在表结构变更上的能力差异与线上变更的风险。',
    keyTakeaway: '给已有数据的表新增 NOT NULL 列时必须同时提供 DEFAULT；SQLite 的 ALTER TABLE 能力有限，复杂变更需要“新建表 → 复制数据 → 替换”。',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    priority: 'advanced',
    tags: ['ALTER TABLE', 'DDL', '表结构变更', '迁移'],
    prerequisites: ['sql-create-table'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-alter-add-column',
        title: '新增“是否上架”列',
        layout: 'tabs',
        variants: [
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              ALTER TABLE products ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE;
              UPDATE products SET is_active = FALSE WHERE id = 4;

              SELECT id, name, is_active FROM products ORDER BY id;
            `,
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'name', 'is_active'],
                rows: [
                  [1, '静音键盘', true],
                  [2, '无线鼠标', true],
                  [3, '降噪耳机', true],
                  [4, '显示器支架', false],
                ],
              },
            },
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              ALTER TABLE products ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
              UPDATE products SET is_active = 0 WHERE id = 4;

              SELECT id, name, is_active FROM products ORDER BY id;
            `,
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'name', 'is_active'],
                rows: [
                  [1, '静音键盘', 1],
                  [2, '无线鼠标', 1],
                  [3, '降噪耳机', 1],
                  [4, '显示器支架', 0],
                ],
              },
            },
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              ALTER TABLE products ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;
              UPDATE products SET is_active = 0 WHERE id = 4;

              SELECT id, name, is_active FROM products ORDER BY id;
            `,
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'name', 'is_active'],
                rows: [
                  [1, '静音键盘', 1],
                  [2, '无线鼠标', 1],
                  [3, '降噪耳机', 1],
                  [4, '显示器支架', 0],
                ],
              },
            },
          },
        ],
        tags: ['ADD COLUMN', '方言'],
      },
      {
        id: 'sql-alter-rename-drop',
        title: '重命名与删除列',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'rename_drop.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              ALTER TABLE customers RENAME COLUMN signup_date TO registered_on;
              ALTER TABLE products  DROP COLUMN category;
            `,
            explanation: '这两种写法 PostgreSQL、MySQL 8.0 与 SQLite 3.35 及以上版本都支持。被索引、视图或外键引用的列在删除前需要先处理这些依赖。',
          },
        ],
        tags: ['RENAME COLUMN', 'DROP COLUMN'],
      },
      {
        id: 'sql-alter-add-constraint',
        title: '为已有表添加检查约束',
        layout: 'tabs',
        variants: [
          {
            id: 'pg-mysql',
            label: 'PostgreSQL / MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              -- 先找出违反规则的历史数据并修正，否则添加约束会失败
              SELECT id, price FROM products WHERE price < 0;

              ALTER TABLE products
                  ADD CONSTRAINT products_price_nonnegative CHECK (price >= 0);
            `,
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              -- SQLite 不支持 ADD CONSTRAINT，只能重建表
              PRAGMA foreign_keys = OFF;
              BEGIN;

              CREATE TABLE products_new (
                  id       INTEGER PRIMARY KEY,
                  name     VARCHAR(50)    NOT NULL,
                  category VARCHAR(20)    NOT NULL,
                  price    NUMERIC(10, 2) NOT NULL CHECK (price >= 0)
              );
              INSERT INTO products_new (id, name, category, price)
              SELECT id, name, category, price FROM products;

              DROP TABLE products;
              ALTER TABLE products_new RENAME TO products;

              PRAGMA foreign_key_check;   -- 确认没有破坏外键关系
              COMMIT;
              PRAGMA foreign_keys = ON;
            `,
            explanation: '这是 SQLite 官方文档推荐的通用变更流程。重建期间要关闭外键检查，并在提交前用 foreign_key_check 校验。',
          },
        ],
        tags: ['ADD CONSTRAINT', 'SQLite'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-heima-mysql', focus: '基础篇 DDL 表操作中的修改与删除' }],
    references: [
      { resourceId: 'res-sqlite-docs', focus: 'ALTER TABLE 一页中的“Making Other Kinds Of Table Schema Changes”' },
      { resourceId: 'res-pg-docs', focus: '5.7 节 Modifying Tables' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '在大表上直接执行结构变更',
        description: '部分变更（例如修改列类型）需要重写整张表，期间可能长时间锁表，线上业务被阻塞。',
        fix: '先在副本上评估耗时；MySQL 使用 ALGORITHM=INPLACE 或在线变更工具，PostgreSQL 把大变更拆成“加新列 → 分批回填 → 切换”几个小步骤。',
      },
      {
        title: '手工修改生产库结构',
        description: '直接在生产库上执行 ALTER，开发、测试与生产环境的表结构逐渐不一致，问题难以复现。',
        fix: '用迁移工具（如 Alembic、Flyway）把每次变更写成有版本号的脚本，按相同顺序应用到各个环境。',
      },
    ],
    checklist: [
      { id: 'add-column', text: '能为已有数据的表新增带默认值的 NOT NULL 列' },
      { id: 'sqlite-rebuild', text: '知道 SQLite 中复杂表结构变更的重建流程' },
    ],
  },
  {
    id: 'sql-upsert',
    slug: 'upsert',
    subjectId: 'sql',
    moduleId: 'sql-mod-modify',
    order: 5,
    title: 'UPSERT：存在则更新，不存在则插入',
    summary: '用 ON CONFLICT（PostgreSQL / SQLite）或 ON DUPLICATE KEY UPDATE（MySQL）在一条语句中完成“插入或更新”，实现幂等的数据同步。',
    keyTakeaway: 'UPSERT 依赖唯一约束判断“是否已存在”，由数据库原子地完成；先 SELECT 再决定 INSERT 或 UPDATE 的写法在并发下会出错。',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    priority: 'advanced',
    tags: ['UPSERT', 'ON CONFLICT', 'ON DUPLICATE KEY UPDATE', '幂等'],
    prerequisites: ['sql-insert'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-upsert-inventory',
        title: '入库：已有商品累加库存，新商品插入',
        layout: 'tabs',
        variants: [
          {
            id: 'pg-sqlite',
            label: 'PostgreSQL / SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE TABLE inventory (
                  product_id INTEGER PRIMARY KEY,
                  stock      INTEGER NOT NULL
              );
              INSERT INTO inventory (product_id, stock) VALUES (1, 10), (2, 5);

              INSERT INTO inventory (product_id, stock) VALUES (2, 3), (3, 8)
              ON CONFLICT (product_id)
              DO UPDATE SET stock = inventory.stock + excluded.stock;

              SELECT product_id, stock FROM inventory ORDER BY product_id;
            `,
            explanation: 'excluded 代表“本次想插入却发生冲突的那一行”。商品 2 已存在，库存 5 + 3 = 8；商品 3 不存在，直接插入。SQLite 3.24 起支持该语法。',
            preset: {
              status: 'success',
              table: {
                columns: ['product_id', 'stock'],
                rows: [
                  [1, 10],
                  [2, 8],
                  [3, 8],
                ],
              },
            },
          },
          {
            id: 'mysql',
            label: 'MySQL 8.0.19+',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE TABLE inventory (
                  product_id INT PRIMARY KEY,
                  stock      INT NOT NULL
              );
              INSERT INTO inventory (product_id, stock) VALUES (1, 10), (2, 5);

              INSERT INTO inventory (product_id, stock) VALUES (2, 3), (3, 8) AS new
              ON DUPLICATE KEY UPDATE stock = inventory.stock + new.stock;

              SELECT product_id, stock FROM inventory ORDER BY product_id;
            `,
            explanation: 'AS new 给待插入的行起别名；旧版本使用的 VALUES(stock) 写法已被标记为弃用。',
            preset: {
              status: 'success',
              table: {
                columns: ['product_id', 'stock'],
                rows: [
                  [1, 10],
                  [2, 8],
                  [3, 8],
                ],
              },
            },
          },
        ],
        tags: ['ON CONFLICT', 'ON DUPLICATE KEY UPDATE'],
      },
      {
        id: 'sql-upsert-do-nothing',
        title: '重复导入时跳过已存在的行',
        layout: 'tabs',
        variants: [
          {
            id: 'pg-sqlite',
            label: 'PostgreSQL / SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              INSERT INTO customers (id, name, city, signup_date) VALUES
                  (5, '孙七', '杭州', '2026-11-05'),
                  (6, '周八', '成都', '2026-12-10')
              ON CONFLICT (id) DO NOTHING;

              SELECT COUNT(*) AS customer_count FROM customers;
            `,
            explanation: '孙七已存在被跳过，周八被插入。同一个导入脚本执行多少次结果都一样，这就是“幂等”。',
            preset: { status: 'success', table: { columns: ['customer_count'], rows: [[6]] } },
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              INSERT INTO customers (id, name, city, signup_date) VALUES
                  (5, '孙七', '杭州', '2026-11-05'),
                  (6, '周八', '成都', '2026-12-10')
              ON DUPLICATE KEY UPDATE id = id;   -- 冲突时什么也不改

              SELECT COUNT(*) AS customer_count FROM customers;
            `,
            explanation: 'INSERT IGNORE 也能跳过重复行，但它会把其他错误（如超长字符串被截断）一并降级为警告，不建议使用。',
            preset: { status: 'success', table: { columns: ['customer_count'], rows: [[6]] } },
          },
        ],
        tags: ['DO NOTHING', '幂等'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-fcc-postgresql', focus: 'INSERT 与 ON CONFLICT 相关章节' }],
    references: [
      { resourceId: 'res-pg-docs', focus: 'SQL Commands › INSERT 中的 ON CONFLICT Clause' },
      { resourceId: 'res-sqlite-docs', focus: 'UPSERT 语法说明' },
      { resourceId: 'res-mysql-docs', focus: 'INSERT … ON DUPLICATE KEY UPDATE Statement' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '先查询再决定插入或更新',
        description: '两个请求同时查询到“不存在”，随后都执行 INSERT，一个成功、另一个违反唯一约束报错；没有唯一约束时则会插入重复数据。',
        fix: '为业务键建立唯一约束，并用 UPSERT 让数据库原子地完成判断与写入。',
      },
      {
        title: '用 MySQL 的 REPLACE INTO 实现更新',
        description: 'REPLACE 在冲突时先删除旧行再插入新行：未提供的列被重置为默认值，自增 id 改变，还会触发外键的级联删除。',
        fix: '使用 INSERT … ON DUPLICATE KEY UPDATE，只更新需要变化的列。',
      },
    ],
    checklist: [
      { id: 'upsert-syntax', text: '能在自己常用的数据库中写出 UPSERT 语句' },
      { id: 'upsert-unique', text: '能说明 UPSERT 为什么必须依赖唯一约束' },
    ],
  },
];

import { code, type ILesson } from '@/types';

const COUPONS_DDL = code`
  CREATE TABLE coupons (
      id          INTEGER PRIMARY KEY,
      code        VARCHAR(20)    NOT NULL UNIQUE,
      discount    NUMERIC(10, 2) NOT NULL CHECK (discount > 0),
      min_amount  NUMERIC(10, 2) NOT NULL DEFAULT 0,
      expires_on  DATE           NOT NULL,
      customer_id INTEGER REFERENCES customers (id)   -- 为空表示所有客户可用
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
    plainIntro: {
      analogy: '建表约束像表单打印出来的硬规矩：“身份证号必填且不能重（PRIMARY KEY / UNIQUE）”“金额必须大于 0（CHECK）”“推荐人必须真有其人（REFERENCES）”。哪怕有人绕过网页直接往库里塞数据，数据库也会当场退件。',
      definition: 'CREATE TABLE 定义表结构与列类型，并通过 PRIMARY KEY、NOT NULL、UNIQUE、CHECK、DEFAULT 与 FOREIGN KEY (REFERENCES) 在数据库引擎层强制守住数据完整性。',
    },
    keyTerms: ['sql-term-table', 'sql-term-primary-key', 'sql-term-foreign-key', 'sql-term-constraint'],
    depthGuide: [
      { topic: '常用六类约束（PRIMARY KEY / NOT NULL / UNIQUE / CHECK / DEFAULT / REFERENCES）', depth: 'master', note: '建表时顺手写全，把脏数据挡在入库之前' },
      { topic: 'SQLite 默认关闭外键，每次建连必须执行 PRAGMA foreign_keys = ON;', depth: 'master', note: '避免以为写了 REFERENCES 就高枕无忧' },
      { topic: '联合主键 / 联合唯一约束与外键删除策略（RESTRICT vs CASCADE）', depth: 'understand', note: '多对多关系表必配联合唯一；交易流水慎用 CASCADE' },
      { topic: '命名约束（CONSTRAINT 名称 ...）与生成列（GENERATED ALWAYS AS）', depth: 'lookup', note: '需要让报错信息更清晰或定义派生列时查阅文档' },
      { topic: '把一份需求文档转化为完整的建表 DDL 脚本', depth: 'delegate', note: '让 AI 写完 DDL 后，逐列验收主键、外键、NOT NULL、CHECK 区间与唯一性约束' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'sql-relational-model', relation: '概念层设计好的实体、主键与外键关系，在本课正式写成可执行的 CREATE TABLE 语句' },
        { lessonId: 'sql-data-types', relation: '每一列都必须搭配合适的数据类型与空值约定' },
      ],
      usedIn: [
        { scenario: '下一课向刚建好的表里批量 INSERT 数据并观察约束如何拦截违规行', lessonId: 'sql-insert' },
        { scenario: '阶段综合实战：建起带约束的会员与积分流水两张表', caseId: 'sql-case-member-points' },
        { scenario: '后续线上演进表结构时用 ALTER TABLE 安全加列加约束', lessonId: 'sql-alter-table' },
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
            lineNotes: [
              { line: 1, why: '开始声明新表 coupons 的结构定义。', ifRemoved: '后面的列定义失去 CREATE TABLE 头部，直接报语法错误。' },
              { line: 2, why: '整数代理主键，唯一标识每张优惠券且禁止为 NULL。', ifRemoved: '表失去唯一主键，后续难以安全更新、删除或被其他表外键引用。' },
              { line: 3, why: '券码必填且全局唯一，防止重复发放同一券码。', ifRemoved: '去掉 UNIQUE 会允许重复券码落库；去掉列则无法按券码核销。' },
              { line: 4, why: '用定点小数存面额，并由 CHECK (discount > 0) 在数据库层挡住 0 元或负数脏数据。', ifRemoved: '不写 CHECK 时，0 元或负面额券就能绕过应用校验写进数据库。' },
              { line: 5, why: '使用门槛必填，未传时由 DEFAULT 0 自动补零表示无门槛。', ifRemoved: '插入不带门槛的优惠券时必须每次手填 0，否则违背 NOT NULL。' },
              { line: 6, why: '有效期日期设为必填，避免出现永不失效或忘记过期日期的脏记录。', ifRemoved: '优惠券缺少过期时间，无法判断能否核销。' },
              { line: 7, why: '指向 customers(id) 的可选外键：非空时必须对应真实客户，留 NULL 表示全场通用券。', ifRemoved: '去掉 REFERENCES 后可以写入根本不存在的客户编号，产生孤儿数据。' },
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
        title: 'SQLite 需要手动开启外键检查',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'SQLite',
            kind: 'neutral',
            language: 'sql',
            code: code`
              PRAGMA foreign_keys = ON;   -- 每次打开连接都要执行一次
              PRAGMA foreign_keys;        -- 返回 1 表示已开启
            `,
            explanation: '出于向后兼容，SQLite 默认不检查外键约束，即使建表时写了 REFERENCES 也会接受指向不存在客户的订单。PostgreSQL 与 MySQL（InnoDB）始终检查。',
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
      specPrompt:
        '请编写创建业务表的标准 SQL DDL：1) 显式声明主键、外键（默认限制误删，避免对财务/积分流水加 ON DELETE CASCADE）、NOT NULL、UNIQUE、DEFAULT 与 CHECK 数值/枚举范围约束；2) 金额列使用 NUMERIC(12, 2)，非空业务标识加 UNIQUE；3) 若面向 SQLite 运行，在脚本首行加上 PRAGMA foreign_keys = ON;，并附上 2 条“应被约束拦截的非法 INSERT”自测语句。',
      commonAiTraps: [
        'AI 写的建表语句常只写字段名和类型，完全漏掉 NOT NULL、UNIQUE、CHECK 和 REFERENCES 外键，把所有数据质量防线都丢给应用代码',
        'AI 常给外键习惯性加上 ON DELETE CASCADE，删一条商品或会员记录把所有历史账单流水一锅端',
      ],
      reviewChecklist: [
        '逐列核对哪些字段必须 NOT NULL，避免必填业务列默认允许空值',
        '核对业务唯一键（如券码、手机号、订单号）已加 UNIQUE，状态与数值区间已加 CHECK',
        '核对核心交易/台账表的外键未滥用 ON DELETE CASCADE，且 SQLite 环境下已开启 PRAGMA foreign_keys = ON',
      ],
    },
    debugChallenge: {
      title: '找出这段“会员储值卡表”建表脚本允许负余额、重复卡号与孤儿记录的三处缺失',
      language: 'sql',
      buggyCode: code`
        CREATE TABLE gift_cards (
            id          INTEGER PRIMARY KEY,
            card_no     VARCHAR(32),
            customer_id INTEGER,
            balance     NUMERIC(10, 2) DEFAULT 0,
            status      VARCHAR(16)
        );
      `,
      hint: '1) 两张卡写成同一个 card_no 会报错吗？2) balance 扣成 -50.00 或 status 拼错成 "actve" 会被拦住吗？3) customer_id 填一个不存在的客户编号 9999 呢？',
      fixedCode: code`
        PRAGMA foreign_keys = ON;

        CREATE TABLE gift_cards (
            id          INTEGER PRIMARY KEY,
            card_no     VARCHAR(32)    NOT NULL UNIQUE,
            customer_id INTEGER        NOT NULL REFERENCES customers (id),
            balance     NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
            status      VARCHAR(16)    NOT NULL DEFAULT 'active'
                                       CHECK (status IN ('active', 'frozen', 'closed'))
        );
      `,
      explanation:
        '原表几乎没有任何防御约束：重复卡号、NULL 必填列、负数余额、拼写错误的状态值以及指向不存在客户的孤儿卡号统统能写进去。补齐 NOT NULL、UNIQUE、CHECK 与 REFERENCES（并在 SQLite 开启外键检查）就能在数据库层彻底封堵脏数据。',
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
    plainIntro: {
      analogy: 'INSERT 写清列名就像填快递单时在“收件人”“电话”“地址”格子上逐格对号入座；省略列名只写一串值，一旦表格哪天加了一列或调了列序，你的数据就会默默填进错误的格子里。',
      definition: '用 INSERT INTO 表 (列1, 列2) VALUES (...), (...) 显式按列名插入单行或多行数据，或用 INSERT INTO 目标表 (列) SELECT ... 把查询结果直接批量写入另一张表。',
    },
    keyTerms: ['sql-term-table', 'sql-term-constraint', 'sql-term-primary-key', 'sql-term-query'],
    depthGuide: [
      { topic: '任何 INSERT 语句都显式列出列名列表', depth: 'master', note: '不依赖建表列顺序，新增带默认值的列时老语句零破坏' },
      { topic: '多行 VALUES 批量插入与 INSERT ... SELECT 归档写入', depth: 'master', note: '比循环逐行插入快上百倍，也更易放进同一事务' },
      { topic: '插入遇到约束冲突时的原子回滚与自增主键处理', depth: 'understand', note: '知道不要随手硬塞自增主键导致序列不同步' },
      { topic: '冲突更新 Upsert（ON CONFLICT DO UPDATE / ON DUPLICATE KEY UPDATE）与 RETURNING', depth: 'lookup', note: '各数据库语法不同，需要幂等导入时按目标库查手册' },
      { topic: '生成批量测试初始化脚本或历史数据迁移 INSERT ... SELECT 语句', depth: 'delegate', note: '先单独跑里面的 SELECT 核对行数与列对齐，再套上 INSERT 与事务验证' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'sql-create-table', relation: '上一课建好了带约束的表，本课往表里写入合法数据并受约束保护' },
        { lessonId: 'sql-select-basics', relation: 'INSERT ... SELECT 直接复用 SELECT 查询语句作为批量写入的数据源' },
      ],
      usedIn: [
        { scenario: '下一课学习用 UPDATE 和 DELETE 安全地修改与删除已写入的数据', lessonId: 'sql-update-delete' },
        { scenario: '阶段综合实战：往会员表和积分流水表写入初始数据并验证约束拦截', caseId: 'sql-case-member-points' },
        { scenario: '在 Python 中用参数化 executemany 批量安全写入数据库', lessonId: 'sql-python-sqlite3' },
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
            lineNotes: [
              { line: 1, why: '显式列出目标列名 (id, name, category, price)，保证后续数值严格按列对齐，不依赖建表顺序。', ifRemoved: '下面的 VALUES 元组失去 INSERT 头部，直接报语法错误。' },
              {
                line: 2,
                endLine: 3,
                why: '一条 INSERT 同时写入两条商品记录，比拆成两条独立语句更省网络往返，也天然同属一个原子操作。',
                ifRemoved: 'VALUES 后没有数据行，执行直接报语法错误。',
              },
              { line: 5, why: '写入后立刻用 SELECT 查回刚插入的记录，核对列名、中文与价格无错位。', ifRemoved: '写入成功但看不到回显结果。' },
            ],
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
      specPrompt:
        '请编写批量写入与归档数据的 SQL INSERT 脚本：1) 任何 INSERT 语句都必须显式写明目标列名列表，严禁省略列名；2) 多条静态数据合并为单条多行 VALUES 或包在显式事务中；3) 编写 INSERT ... SELECT 前，先给出独立运行的 SELECT 预览语句核对列顺序与行数；4) 若从程序拼装写入，一律采用参数化占位符严禁字符串拼接。',
      commonAiTraps: [
        'AI 写演示脚本时经常偷懒写 INSERT INTO table VALUES (...) 省略列名，一旦表结构多了一列或顺序不同，在 SQLite 里甚至会悄无声息把错位数据写成功',
        'AI 在 INSERT ... SELECT 里把 SELECT 的两列写反了顺序（如把 customer_id 和 amount 对调），或者忘加幂等保护导致重复执行报错或写重',
      ],
      reviewChecklist: [
        '确认每一条 INSERT 都带了显式列名列表，且与 VALUES / SELECT 中的列按位置和语义逐一对应',
        '确认 INSERT ... SELECT 里的 SELECT 已单独试跑并核对过预计写入行数',
        '确认批量导入包裹在事务中，不会中途报错留下一半已写入、一半未写入的脏状态',
      ],
    },
    debugChallenge: {
      title: '找出这段“向商品表写入新品并归档旧订单”脚本里的两处列错位与重复写入风险',
      language: 'sql',
      buggyCode: code`
        -- products 表列顺序为 (id, name, category, price)
        INSERT INTO products VALUES (10, '降噪麦克风', 299.00, '外设');

        -- 把已支付订单归档到 order_archive(id, customer_id, amount)
        INSERT INTO order_archive
        SELECT id, amount, customer_id
        FROM orders
        WHERE status = 'paid';
      `,
      hint: '1) 第一条省略列名，299.00 和 \'外设\' 分别落进哪一列了？2) 第二条 SELECT 里的 amount 和 customer_id 与目标表列顺序对得上吗？',
      fixedCode: code`
        INSERT INTO products (id, name, price, category)
        VALUES (10, '降噪麦克风', 299.00, '外设');

        INSERT INTO order_archive (id, customer_id, amount)
        SELECT id, customer_id, amount
        FROM orders
        WHERE status = 'paid';
      `,
      explanation:
        '省略列名在 PostgreSQL 里会因类型不匹配报错，但在采用类型亲和性的 SQLite 里居然会“成功”把价格写进 category、把 \'外设\' 写进 price！第二条 INSERT ... SELECT 则把 amount 和 customer_id 写反了位置。永远显式列出列名并逐位核对，才能彻底杜绝错位入库。',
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
    plainIntro: {
      analogy: 'UPDATE 和 DELETE 像没有“撤销键”的粉碎机和涂改液：按下之前必须先用同一张过滤单（SELECT + 同款 WHERE）点清要动哪几行，再套上玻璃罩（BEGIN 事务）动手，核对行数丝毫不差才按确认（COMMIT），不对劲立刻撤回（ROLLBACK）。',
      definition: 'UPDATE 按 WHERE 条件原地修改列值，DELETE 按 WHERE 条件删除行（受外键保护）；安全标准流程是“同条件 SELECT 预检 → BEGIN 事务内执行 → 核对影响行数 → COMMIT 或 ROLLBACK”。',
    },
    keyTerms: ['sql-term-table', 'sql-term-foreign-key', 'sql-term-constraint', 'sql-term-query'],
    depthGuide: [
      { topic: '保命四步曲：先同条件 SELECT → BEGIN → 执行并核对影响行数 → COMMIT / ROLLBACK', depth: 'master', note: '任何线上数据订正都必须走完这四步，绝不裸跑 UPDATE / DELETE' },
      { topic: '外键约束如何拦截误删，以及业务上优先用状态列“软删除”替代物理 DELETE', depth: 'master', note: '保护历史订单与审计流水不被破坏' },
      { topic: 'DELETE、TRUNCATE 与分批按主键删除大表的区别', depth: 'understand', note: '避免大表一次性 DELETE 引发长事务锁表与日志撑爆' },
      { topic: 'UPDATE ... RETURNING、UPDATE FROM 关联更新与 MySQL --safe-updates', depth: 'lookup', note: '做跨表批量订正时按目标数据库查方言写法' },
      { topic: '编写生产环境数据订正脚本（含备份校验、事务包裹与回滚预案）', depth: 'delegate', note: '让 AI 起草订正脚本后，先在本地副本执行并逐字人工审查 WHERE 条件，绝不把生产库写权限交给 AI Agent' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'sql-insert', relation: '上一课往表里写入了数据，本课学习如何安全地修改和删除已有记录' },
        { lessonId: 'sql-where-operators', relation: 'UPDATE / DELETE 的 WHERE 同样受 AND/OR 优先级与 NULL 三值逻辑支配，写错条件后果比查询严重百倍' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：在事务中安全扣减会员积分并验证外键与 CHECK 拦截', caseId: 'sql-case-member-points' },
        { scenario: '深入理解事务的 ACID 特性、并发隔离级别与行锁机制', lessonId: 'sql-transactions-acid' },
        { scenario: '在 Python 中用参数化查询与事务安全执行数据变更', lessonId: 'sql-python-sqlite3' },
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
            lineNotes: [
              { line: 1, why: '显式开启事务，把接下来的修改关进“可后悔的沙箱”，提交前其他连接看不到且随时可撤回。', ifRemoved: '数据库进入自动提交模式，写错条件瞬间生效且无法 ROLLBACK。' },
              { line: 3, why: '指定要修改的目标表 orders。', ifRemoved: '失去 UPDATE 目标，语句报语法错误。' },
              { line: 4, why: '把命中行的 status 字段改为 \'cancelled\'。', ifRemoved: '缺少 SET 子句，语句报语法错误。' },
              { line: 5, why: '按主键精确锁死单条订单 id = 108，绝不让修改波及整张表。', ifRemoved: '整张 orders 表的全部历史订单都会被瞬间改成已取消！' },
              { line: 8, why: '核对客户端返回的影响行数恰好为 1 后才正式提交；若行数不对则改执行 ROLLBACK 撤销。', ifRemoved: '事务一直悬空未提交，持续占用锁且修改不会真正落盘。' },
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
      specPrompt:
        '请帮我起草一条用于订正历史数据的 SQL UPDATE / DELETE 脚本模板：1) 第一步必须给出带完全相同 WHERE 条件的 SELECT 预检语句确认命中行与总数；2) 修改语句必须包裹在 BEGIN ... COMMIT 事务中，并在注释标明预期影响行数及异常时的 ROLLBACK 指令；3) 优先考虑软删除状态列替代物理 DELETE，且明确提醒严禁让 AI 工具直接执行生产库写操作。',
      commonAiTraps: [
        'AI 生成修复 SQL 时常直接吐出裸 UPDATE / DELETE，既不带前置 SELECT 预检也不包事务，用户顺手一粘贴就可能改废整表',
        'AI 在带 OR 条件的 DELETE 中忘记加括号（如 WHERE status = \'cancelled\' OR status = \'refunded\' AND order_date < \'2025-01-01\'），误删今年所有已取消订单',
      ],
      reviewChecklist: [
        '确认每一条 UPDATE / DELETE 都带了明确且括号清晰的 WHERE 条件，并已先用同条件 SELECT 核对过条数',
        '确认已包裹在 BEGIN 事务内执行，核对受影响行数与预期完全一致再 COMMIT',
        '确认所有写操作都在本地/测试环境验过，且 AI 助手绝不持有生产库写权限',
      ],
    },
    debugChallenge: {
      title: '找出这段“清理 2025 年前已取消或已退款旧订单”删除脚本里的毁灭性删库 Bug',
      language: 'sql',
      buggyCode: code`
        -- 期望只删除 2025-01-01 之前、状态为 cancelled 或 refunded 的历史订单
        DELETE FROM orders
        WHERE status = 'cancelled' OR status = 'refunded'
          AND order_date < '2025-01-01';
      `,
      hint: '1) AND 的优先级高于 OR：所有 2026 年的 cancelled 订单会被删掉吗？2) 没有前置 SELECT 也没有 BEGIN 事务保护，执行错了一瞬间能反悔吗？',
      fixedCode: code`
        -- 1. 先用完全相同的 WHERE 条件预检确认影响范围与行数
        SELECT id, status, order_date
        FROM orders
        WHERE status IN ('cancelled', 'refunded')
          AND order_date < '2025-01-01';

        -- 2. 在事务中执行，核对影响行数无误后再 COMMIT（异常立刻 ROLLBACK）
        BEGIN;
        DELETE FROM orders
        WHERE status IN ('cancelled', 'refunded')
          AND order_date < '2025-01-01';
        COMMIT;
      `,
      explanation:
        '因为 AND 优先级高于 OR，原条件等价于 status = \'cancelled\' OR (status = \'refunded\' AND order_date < \'2025-01-01\')，会直接把 2025、2026 年所有已取消订单全删光！同时没有先 SELECT 预检也没包事务，一旦执行就无法挽回。用 IN 替换 OR 并严守“先 SELECT、再 BEGIN 事务”才能保命。',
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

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
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    tags: ['DDL', 'CREATE TABLE', '约束', 'CHECK', 'UNIQUE', 'DEFAULT'],
    prerequisites: ['sql-data-types', 'sql-relational-model'],
    contentStatus: 'planned',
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
    caseIds: [],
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
    difficulty: 'beginner',
    estimatedMinutes: 25,
    priority: 'core',
    tags: ['INSERT', 'INSERT SELECT', '批量插入', 'DML'],
    prerequisites: ['sql-create-table'],
    contentStatus: 'planned',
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
    caseIds: [],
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
    difficulty: 'beginner',
    estimatedMinutes: 30,
    priority: 'core',
    tags: ['UPDATE', 'DELETE', 'DML', '事务', '外键'],
    prerequisites: ['sql-insert'],
    contentStatus: 'planned',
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
    caseIds: [],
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

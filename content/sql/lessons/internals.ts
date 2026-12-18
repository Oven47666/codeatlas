import { code, type ILesson } from '@/types';

const ACCOUNTS_SETUP = code`
  CREATE TABLE accounts (
      id      INTEGER PRIMARY KEY,
      owner   VARCHAR(20)    NOT NULL,
      balance NUMERIC(12, 2) NOT NULL CHECK (balance >= 0)
  );
  INSERT INTO accounts (id, owner, balance) VALUES (1, '张三', 500.00), (2, '李四', 100.00);
`;

const PAGE_3_RESULT = {
  status: 'success' as const,
  table: {
    columns: ['id', 'order_date', 'amount'],
    rows: [
      [107, '2026-11-25', '129.00'],
      [108, '2026-12-01', '118.00'],
      [109, '2026-12-03', '899.00'],
    ],
  },
};

export const internalsLessons: ILesson[] = [
  {
    id: 'sql-transactions-acid',
    slug: 'transactions-acid',
    subjectId: 'sql',
    moduleId: 'sql-mod-internals',
    order: 1,
    title: '事务与 ACID',
    summary: '事务把多条语句打包成“要么全部成功、要么全部失败”的整体。理解原子性、一致性、隔离性、持久性，以及 COMMIT、ROLLBACK 与 SAVEPOINT。',
    keyTakeaway: '凡是“多条修改必须同时成功”的业务（转账、下单扣库存）都要放进一个事务；任何一步出错就整体回滚，数据库不会停在中间状态。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'advanced',
    tags: ['事务', 'ACID', 'COMMIT', 'ROLLBACK', 'SAVEPOINT'],
    prerequisites: ['sql-update-delete'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-tx-transfer',
        title: '转账：两条 UPDATE 放在同一个事务中',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'transfer.sql',
            kind: 'neutral',
            language: 'sql',
            code: `${ACCOUNTS_SETUP}\n\n${code`
              BEGIN;
              UPDATE accounts SET balance = balance - 200 WHERE id = 1;
              UPDATE accounts SET balance = balance + 200 WHERE id = 2;
              COMMIT;

              SELECT id, owner, balance FROM accounts ORDER BY id;
            `}`,
            explanation: '如果在两条 UPDATE 之间数据库崩溃，重启后第一条修改也会被撤销（原子性）；COMMIT 返回成功后，即使随后断电数据也不会丢失（持久性）。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'owner', 'balance'],
                rows: [
                  [1, '张三', '300.00'],
                  [2, '李四', '300.00'],
                ],
              },
            },
          },
        ],
        tags: ['BEGIN', 'COMMIT'],
      },
      {
        id: 'sql-tx-abort',
        title: '出错后整个事务回滚（PostgreSQL）',
        description: '独立的 PostgreSQL 错误演示。在空库先建表，余额为 500 和 100。本站仅展示预期错误。',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'overdraft.sql',
            kind: 'neutral',
            language: 'sql',
            sqlRun: { mode: 'other-database', dataset: 'empty', databases: ['postgresql'] },
            code: code`
              ${ACCOUNTS_SETUP}
              BEGIN;
              UPDATE accounts SET balance = balance - 800 WHERE id = 1;   -- 余额不足，违反 CHECK 约束
              UPDATE accounts SET balance = balance + 800 WHERE id = 2;
              COMMIT;
            `,
            explanation: 'PostgreSQL 中事务内任何一条语句出错，整个事务进入“已中止”状态，后续语句都被拒绝；最后的 COMMIT 实际执行的是回滚，客户端显示 ROLLBACK。两个账户的余额都保持不变。',
            preset: {
              status: 'error',
              stdout: 'BEGIN\nROLLBACK',
              stderr:
                'ERROR:  new row for relation "accounts" violates check constraint "accounts_balance_check"\nERROR:  current transaction is aborted, commands ignored until end of transaction block',
            },
          },
        ],
        tags: ['ROLLBACK', '约束'],
      },
      {
        id: 'sql-tx-savepoint',
        title: 'SAVEPOINT：只回滚事务中的一部分',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'savepoint.sql',
            kind: 'neutral',
            language: 'sql',
            sqlRun: { dataset: 'shop', mode: 'runnable' },
            code: code`
              BEGIN;
              INSERT INTO orders (id, customer_id, order_date, status, amount)
              VALUES (111, 5, '2026-12-14', 'paid', 59.00);

              SAVEPOINT before_items;
              INSERT INTO order_items (order_id, product_id, quantity, unit_price)
              VALUES (111, 2, 2, 59.00);  -- 合法但数量填多了，撤销后改成 1
              ROLLBACK TO SAVEPOINT before_items;              -- 只撤销保存点之后的操作

              INSERT INTO order_items (order_id, product_id, quantity, unit_price)
              VALUES (111, 2, 1, 59.00);
              COMMIT;

              SELECT o.id, o.amount, oi.quantity
              FROM orders AS o
              JOIN order_items AS oi ON oi.order_id = o.id
              WHERE o.id = 111;
            `,
            explanation: '回滚到保存点后，事务恢复为可用状态，之前插入的订单仍然有效，修正后的明细与订单一起提交。',
            preset: {
              status: 'success',
              table: { columns: ['id', 'amount', 'quantity'], rows: [[111, '59.00', 1]] },
            },
          },
        ],
        tags: ['SAVEPOINT'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-heima-mysql', focus: '基础篇「事务」章节：事务操作与四大特性' }],
    references: [
      { resourceId: 'res-pg-docs', focus: 'Tutorial 3.4 节 Transactions' },
      { resourceId: 'res-sqlite-docs', focus: 'Transaction 一页' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '在事务中等待外部操作',
        description: '开启事务后调用第三方接口或等待用户输入，事务长时间不提交，持有的锁阻塞了其他请求。',
        fix: '先完成外部调用与计算，再开启事务、执行修改并立即提交，让事务尽可能短。',
      },
      {
        title: '误以为客户端默认处于事务中',
        description: '多数客户端与驱动默认自动提交，每条语句单独成为一个事务，“出错回滚”并不会撤销前面已经执行的语句。',
        fix: '需要原子性时显式 BEGIN … COMMIT；在 Python 中使用连接或会话提供的事务上下文。',
      },
    ],
    checklist: [
      { id: 'acid', text: '能用转账的例子解释 ACID 四个特性' },
      { id: 'rollback', text: '能在出错时回滚事务，并会使用保存点' },
    ],
  },
  {
    id: 'sql-isolation-locks',
    slug: 'isolation-locks',
    subjectId: 'sql',
    moduleId: 'sql-mod-internals',
    order: 2,
    title: '隔离级别与锁',
    summary: '并发事务可能出现脏读、不可重复读、幻读与丢失更新。了解四种隔离级别、MySQL 与 PostgreSQL 的默认级别，以及行锁的正确用法。',
    keyTakeaway: '隔离级别越高越安全、并发越低；常见业务用默认级别，再对“读了再改”的关键数据用原子 UPDATE 或 SELECT … FOR UPDATE 加锁。',
    difficulty: 'advanced',
    estimatedMinutes: 45,
    priority: 'advanced',
    tags: ['隔离级别', 'MVCC', '行锁', 'FOR UPDATE', '死锁', '丢失更新'],
    prerequisites: ['sql-transactions-acid'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-isolation-levels',
        title: '查看与设置隔离级别',
        layout: 'tabs',
        variants: [
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            sqlRun: { mode: 'other-database', dataset: 'empty', databases: ['postgresql'] },
            code: code`
              ${ACCOUNTS_SETUP}
              SHOW default_transaction_isolation;

              BEGIN ISOLATION LEVEL REPEATABLE READ;
              SELECT SUM(balance) FROM accounts;     -- 本事务内多次读取结果一致
              COMMIT;
            `,
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            sqlRun: { mode: 'other-database', dataset: 'empty', databases: ['mysql'] },
            code: code`
              ${ACCOUNTS_SETUP}
              SELECT @@transaction_isolation;

              SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;
              START TRANSACTION;
              SELECT SUM(balance) FROM accounts;
              COMMIT;
            `,
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            sqlRun: { mode: 'runnable', dataset: 'empty', setup: ACCOUNTS_SETUP },
            code: code`
              -- SQLite 的事务总是可串行化的，并发写入由数据库级的锁控制
              BEGIN IMMEDIATE;   -- 立即获取写锁，避免稍后升级锁时出现 database is locked
              UPDATE accounts SET balance = balance - 50 WHERE id = 1;
              ROLLBACK;
              SELECT * FROM accounts;
            `,
          },
        ],
        tags: ['隔离级别', '方言'],
      },
      {
        id: 'sql-lost-update',
        title: '丢失更新：两个请求同时扣减库存',
        description: 'A、B 表示两个连接的执行次序。本站只有一个连接，试跑只能验证算术结果，并未模拟并发锁。',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '先读后写',
            kind: 'bad',
            language: 'sql',
            sqlRun: { mode: 'runnable', dataset: 'empty', setup: 'CREATE TABLE inventory(product_id INTEGER PRIMARY KEY, stock INTEGER NOT NULL); INSERT INTO inventory VALUES (1,10);' },
            code: code`
              -- 会话 A                                 -- 会话 B
              SELECT stock FROM inventory WHERE product_id = 1;   -- A 读到 10
                                                        SELECT stock FROM inventory WHERE product_id = 1;   -- B 也读到 10
              UPDATE inventory SET stock = 9 WHERE product_id = 1;   -- A 在程序中算出 10 - 1
                                                        UPDATE inventory SET stock = 9 WHERE product_id = 1;   -- B 同样写入 9
              SELECT stock FROM inventory WHERE product_id = 1; -- 两次覆盖都写 9
            `,
            explanation: '两个会话都基于过期的读取结果计算新值，后写入的覆盖了先写入的。在默认的读已提交级别下，这种情况不会报任何错。',
          },
          {
            id: 'good',
            label: '原子更新',
            kind: 'good',
            language: 'sql',
            sqlRun: { mode: 'runnable', dataset: 'empty', setup: 'CREATE TABLE inventory(product_id INTEGER PRIMARY KEY, stock INTEGER NOT NULL); INSERT INTO inventory VALUES (1,10);' },
            code: code`
              UPDATE inventory
              SET stock = stock - 1
              WHERE product_id = 1
                AND stock >= 1;
              -- 第二次销售仍在数据库内扣减。结果应为 8。
              UPDATE inventory SET stock = stock - 1 WHERE product_id = 1 AND stock >= 1;
              SELECT stock FROM inventory WHERE product_id = 1;
            `,
            explanation: '计算在数据库中完成，UPDATE 会对该行加锁，第二个会话要等第一个提交后再基于最新值扣减。stock >= 1 同时防止超卖。',
          },
        ],
        tags: ['丢失更新', '原子操作'],
      },
      {
        id: 'sql-for-update-skip-locked',
        title: '任务队列：FOR UPDATE SKIP LOCKED',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'PostgreSQL / MySQL 8.0',
            kind: 'neutral',
            language: 'sql',
            sqlRun: { mode: 'other-database', dataset: 'empty', databases: ['postgresql', 'mysql'] },
            code: code`
              CREATE TABLE jobs(id INTEGER PRIMARY KEY, payload TEXT, status VARCHAR(16));
              INSERT INTO jobs VALUES (42, 'report', 'pending');
              BEGIN;

              -- 取一条待处理任务并锁住它；已被其他工作进程锁住的行直接跳过
              SELECT id, payload
              FROM jobs
              WHERE status = 'pending'
              ORDER BY id
              LIMIT 1
              FOR UPDATE SKIP LOCKED;

              -- 程序拿到 id 后更新状态（这里假设取到的是 42）
              UPDATE jobs SET status = 'running' WHERE id = 42;

              COMMIT;
            `,
            explanation: '多个工作进程同时取任务时，彼此不会拿到同一条，也不会互相等待。不加 SKIP LOCKED 时，后来的进程会阻塞，直到前一个事务结束。',
          },
        ],
        tags: ['FOR UPDATE', 'SKIP LOCKED'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-heima-mysql', focus: '进阶篇「锁」与「InnoDB 引擎」章节中的 MVCC 部分' }],
    references: [
      { resourceId: 'res-pg-docs', focus: '第 13 章 Concurrency Control' },
      { resourceId: 'res-mysql-docs', focus: 'InnoDB Locking and Transaction Model' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '死锁',
        description: '事务 A 先锁行 1 再锁行 2，事务 B 先锁行 2 再锁行 1，两者互相等待，数据库检测到后会回滚其中一个。',
        fix: '所有事务按相同顺序（例如按主键升序）访问资源；保持事务短小；在应用中对死锁错误进行有限次数的重试。',
      },
      {
        title: '以为提高隔离级别就万事大吉',
        description: '把全局隔离级别改为 SERIALIZABLE，并发事务大量因序列化冲突失败，吞吐量明显下降，应用却没有重试逻辑。',
        fix: '保持默认隔离级别，只对确实需要的事务提高级别，并为序列化失败编写重试逻辑。',
      },
    ],
    checklist: [
      { id: 'anomalies', text: '能举例说明脏读、不可重复读、幻读与丢失更新' },
      { id: 'defaults', text: '知道 MySQL InnoDB 与 PostgreSQL 的默认隔离级别' },
      { id: 'lock-pattern', text: '能用原子 UPDATE 或 SELECT … FOR UPDATE 避免丢失更新' },
    ],
  },
  {
    id: 'sql-btree-index',
    slug: 'btree-index',
    subjectId: 'sql',
    moduleId: 'sql-mod-internals',
    order: 3,
    title: 'B+Tree 索引：原理、联合索引与覆盖索引',
    summary: 'B+Tree 让数据库无需扫描全表就能定位数据。理解联合索引的最左前缀原则、覆盖索引，以及索引带来的写入代价。',
    keyTakeaway: '联合索引 (a, b) 先按 a 排序，再按 b 排序，优先匹配最左前缀。首列重复度高且统计信息充分时可能发生跳跃扫描，是否利用索引应以执行计划为准。',
    difficulty: 'advanced',
    estimatedMinutes: 45,
    priority: 'advanced',
    tags: ['索引', 'B+Tree', '联合索引', '最左前缀', '覆盖索引'],
    prerequisites: ['sql-where-operators', 'sql-create-table'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-index-before-after',
        title: '建索引前后的执行计划（SQLite）',
        layout: 'tabs',
        variants: [
          {
            id: 'no-index',
            label: '没有索引',
            kind: 'neutral',
            language: 'sql',
            code: code`
              EXPLAIN QUERY PLAN
              SELECT id, amount FROM orders WHERE customer_id = 2;
            `,
            explanation: 'SCAN 表示逐行扫描整张表；数据量翻倍，耗时也大致翻倍。',
            preset: { status: 'success', table: { columns: ['detail'], rows: [['SCAN orders']] } },
          },
          {
            id: 'with-index',
            label: '建立索引后',
            kind: 'neutral',
            language: 'sql',
            code: code`
              CREATE INDEX idx_orders_customer ON orders (customer_id);

              EXPLAIN QUERY PLAN
              SELECT id, amount FROM orders WHERE customer_id = 2;
            `,
            explanation: 'SEARCH 表示通过索引定位：在 B+Tree 中从根节点向下查找，只需读取少量页面，耗时随数据量呈对数增长。',
            preset: {
              status: 'success',
              table: { columns: ['detail'], rows: [['SEARCH orders USING INDEX idx_orders_customer (customer_id=?)']] },
            },
          },
        ],
        tags: ['CREATE INDEX', 'EXPLAIN QUERY PLAN'],
      },
      {
        id: 'sql-index-leftmost',
        title: '联合索引的最左前缀原则（SQLite）',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '跳过了最左列',
            kind: 'bad',
            language: 'sql',
            code: code`
              CREATE INDEX idx_orders_customer_date ON orders (customer_id, order_date);

              EXPLAIN QUERY PLAN
              SELECT id, amount FROM orders WHERE order_date >= '2026-12-01';
            `,
            explanation: '本例只按日期筛选，通常需要扫描。首列有大量重复值且具备统计信息时，优化器也可能选择跳跃扫描。',
            preset: { status: 'success', table: { columns: ['detail'], rows: [['SCAN orders']] } },
          },
          {
            id: 'good',
            label: '从最左列开始使用',
            kind: 'good',
            language: 'sql',
            code: code`
              CREATE INDEX idx_orders_customer_date ON orders (customer_id, order_date);

              EXPLAIN QUERY PLAN
              SELECT id, amount FROM orders WHERE customer_id = 2 AND order_date >= '2026-11-01';
            `,
            explanation: '等值条件用在最左列、范围条件用在其后的列，两个条件都能利用索引。',
            preset: {
              status: 'success',
              table: {
                columns: ['detail'],
                rows: [['SEARCH orders USING INDEX idx_orders_customer_date (customer_id=? AND order_date>?)']],
              },
            },
          },
        ],
        tags: ['联合索引', '最左前缀'],
      },
      {
        id: 'sql-index-covering',
        title: '覆盖索引：不再回表（SQLite）',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'covering.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              CREATE INDEX idx_orders_customer_date ON orders (customer_id, order_date);

              EXPLAIN QUERY PLAN
              SELECT order_date FROM orders WHERE customer_id = 2;
            `,
            explanation: 'order_date 就在索引里，查到索引条目即可返回结果，不必再回到表中读取整行（COVERING INDEX）。PostgreSQL 中对应的计划节点叫 Index Only Scan。',
            preset: {
              status: 'success',
              table: {
                columns: ['detail'],
                rows: [['SEARCH orders USING COVERING INDEX idx_orders_customer_date (customer_id=?)']],
              },
            },
          },
        ],
        tags: ['覆盖索引'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-heima-mysql', focus: '进阶篇「索引」章节：B+Tree 结构、联合索引与最左前缀法则' }],
    references: [
      { resourceId: 'res-use-the-index-luke', focus: '第 1 章 Anatomy of an Index 与第 2 章 The Where Clause' },
      { resourceId: 'res-sqlite-docs', focus: 'Query Planning 一页' },
    ],
    caseIds: ['sql-case-schema-tuning'],
    pitfalls: [
      {
        title: '给每一列都建索引',
        description: '每个索引都要在 INSERT、UPDATE、DELETE 时同步维护，索引越多写入越慢、占用空间越大，优化器选择计划的成本也更高。',
        fix: '根据实际的查询条件、排序与连接字段设计少量联合索引，并定期清理从未使用的索引。',
      },
      {
        title: '在区分度很低的列上单独建索引',
        description: 'status 只有三四种取值，通过索引找到一半的行再逐行回表，往往比直接全表扫描还慢，优化器也常常不会使用它。',
        fix: '低区分度的列放在联合索引的靠后位置，或者使用 PostgreSQL 的部分索引（WHERE status = \'pending\'）。',
      },
    ],
    checklist: [
      { id: 'btree', text: '能解释 B+Tree 索引为什么能加速等值与范围查询' },
      { id: 'leftmost', text: '能判断一个查询能否用上给定的联合索引' },
      { id: 'covering', text: '能说出覆盖索引为什么更快' },
    ],
  },
  {
    id: 'sql-explain',
    slug: 'explain',
    subjectId: 'sql',
    moduleId: 'sql-mod-internals',
    order: 4,
    title: 'EXPLAIN：读懂执行计划',
    summary: '用 EXPLAIN 查看数据库打算如何执行一条 SQL：访问哪些表、用不用索引、连接顺序如何、是否需要额外排序。',
    keyTakeaway: '读执行计划先找三件事：大表是否被全表扫描、连接字段是否走了索引、是否出现了临时排序。PostgreSQL 与 MySQL 的 EXPLAIN ANALYZE 会真的执行语句，修改类语句要放进事务后回滚。',
    difficulty: 'advanced',
    estimatedMinutes: 40,
    priority: 'advanced',
    tags: ['EXPLAIN', '执行计划', 'EXPLAIN ANALYZE', '查询优化器'],
    prerequisites: ['sql-btree-index'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-explain-dialects',
        title: '三种数据库的 EXPLAIN 写法',
        layout: 'tabs',
        variants: [
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              EXPLAIN (ANALYZE, BUFFERS)
              SELECT c.name, o.id, o.amount
              FROM customers AS c
              JOIN orders    AS o ON o.customer_id = c.id
              WHERE c.city = '上海';
            `,
            explanation: '每个节点显示预估的 cost 与 rows，以及实际的 actual time 与 rows；预估行数与实际行数相差悬殊时，往往是统计信息过期，可以先执行 ANALYZE 表名。',
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              EXPLAIN FORMAT=TREE
              SELECT c.name, o.id, o.amount
              FROM customers AS c
              JOIN orders    AS o ON o.customer_id = c.id
              WHERE c.city = '上海';

              -- MySQL 8.0.18+：EXPLAIN ANALYZE 会真正执行并给出实际耗时
            `,
            explanation: '传统表格格式中重点看 type 列（ALL 表示全表扫描，ref / range / const 表示用到了索引）、key 列（实际使用的索引）与 Extra 列（Using filesort、Using temporary 意味着额外排序或临时表）。',
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              EXPLAIN QUERY PLAN
              SELECT c.name, o.id, o.amount
              FROM customers AS c
              JOIN orders    AS o ON o.customer_id = c.id
              WHERE c.city = '上海';
            `,
            explanation: '外层循环扫描 orders，内层通过主键查找客户。orders.customer_id 没有索引，客户越少、订单越多，这个计划就越浪费。',
            preset: {
              status: 'success',
              table: {
                columns: ['detail'],
                rows: [['SCAN o'], ['SEARCH c USING INTEGER PRIMARY KEY (rowid=?)']],
              },
            },
          },
        ],
        tags: ['EXPLAIN', '方言'],
      },
      {
        id: 'sql-explain-join-index',
        title: '为连接与筛选字段建索引后（SQLite）',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'join_index.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              CREATE INDEX idx_customers_city  ON customers (city);
              CREATE INDEX idx_orders_customer ON orders (customer_id);

              EXPLAIN QUERY PLAN
              SELECT c.name, o.id, o.amount
              FROM customers AS c
              JOIN orders    AS o ON o.customer_id = c.id
              WHERE c.city = '上海';
            `,
            explanation: '现在先用城市索引找到上海的客户，再用 customer_id 索引逐个找到他们的订单，两张表都不再全表扫描。',
            preset: {
              status: 'success',
              table: {
                columns: ['detail'],
                rows: [
                  ['SEARCH c USING INDEX idx_customers_city (city=?)'],
                  ['SEARCH o USING INDEX idx_orders_customer (customer_id=?)'],
                ],
              },
            },
          },
        ],
        tags: ['连接', '索引'],
      },
      {
        id: 'sql-explain-temp-btree',
        title: '识别额外的排序（SQLite）',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'temp_btree.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              EXPLAIN QUERY PLAN
              SELECT customer_id, SUM(amount) AS total
              FROM orders
              GROUP BY customer_id
              ORDER BY total DESC;
            `,
            explanation: 'USE TEMP B-TREE 表示需要构建临时结构来分组和排序，对应 MySQL 的 Using temporary / Using filesort、PostgreSQL 的 Sort 与 HashAggregate 节点。按聚合结果排序无法靠索引避免，但分组可以：为 customer_id 建索引后，第一条临时排序会消失。',
            preset: {
              status: 'success',
              table: {
                columns: ['detail'],
                rows: [['SCAN orders'], ['USE TEMP B-TREE FOR GROUP BY'], ['USE TEMP B-TREE FOR ORDER BY']],
              },
            },
          },
        ],
        tags: ['排序', '临时表'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-heima-mysql', focus: '进阶篇「SQL 性能分析」中的 explain 执行计划部分' }],
    references: [
      { resourceId: 'res-pg-docs', focus: '14.1 节 Using EXPLAIN' },
      { resourceId: 'res-use-the-index-luke', focus: '附录 Execution Plans（分别讲解各数据库的计划格式）' },
      { resourceId: 'res-sqlite-docs', focus: 'EXPLAIN QUERY PLAN 一页' },
    ],
    caseIds: ['sql-case-schema-tuning'],
    pitfalls: [
      {
        title: '对修改语句执行 EXPLAIN ANALYZE',
        description: 'EXPLAIN ANALYZE 会真正执行语句，对 UPDATE / DELETE 使用时数据真的会被修改。',
        fix: '放在事务中执行，看完计划后 ROLLBACK：BEGIN; EXPLAIN ANALYZE UPDATE …; ROLLBACK;',
      },
      {
        title: '在小数据量上得出结论',
        description: '开发库只有几百行时，全表扫描比走索引还快，优化器会选择 SCAN；到了生产环境的千万行数据，计划完全不同。',
        fix: '在数据量与分布接近生产的环境中分析执行计划，并确保统计信息是最新的。',
      },
    ],
    checklist: [
      { id: 'run-explain', text: '能在自己常用的数据库中查看一条查询的执行计划' },
      { id: 'read-plan', text: '能从计划中识别全表扫描、索引查找与额外排序' },
    ],
  },
  {
    id: 'sql-slow-query-tuning',
    slug: 'slow-query-tuning',
    subjectId: 'sql',
    moduleId: 'sql-mod-internals',
    order: 5,
    title: '慢查询定位与调优',
    summary: '先用慢查询日志或统计视图找到最耗时的 SQL，再对照常见反模式改写：对索引列使用函数、隐式类型转换、深分页等。',
    keyTakeaway: '调优先测量后动手：按“总耗时 = 单次耗时 × 调用次数”排序找出最值得优化的 SQL；改写后再用执行计划和实际耗时验证效果。',
    difficulty: 'advanced',
    estimatedMinutes: 45,
    priority: 'advanced',
    tags: ['慢查询', '性能调优', '索引失效', '深分页', '隐式转换'],
    prerequisites: ['sql-explain'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-slow-find',
        title: '找出最耗时的 SQL',
        layout: 'tabs',
        variants: [
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              -- 开启慢查询日志：记录执行超过 1 秒的语句
              SET GLOBAL slow_query_log = 'ON';
              SET GLOBAL long_query_time = 1;
              SHOW VARIABLES LIKE 'slow_query_log_file';   -- 日志文件位置

              -- 之后可用 mysqldumpslow 命令按总耗时汇总日志
            `,
          },
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              -- 需要先在 postgresql.conf 中设置 shared_preload_libraries = 'pg_stat_statements' 并重启
              CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

              SELECT query,
                     calls,
                     round(total_exec_time::numeric, 1) AS total_ms,
                     round(mean_exec_time::numeric, 2)  AS mean_ms
              FROM pg_stat_statements
              ORDER BY total_exec_time DESC
              LIMIT 10;
            `,
            explanation: 'pg_stat_statements 把参数不同的同类语句归为一条，适合找出“单次不慢、但调用极其频繁”的 SQL。',
          },
        ],
        tags: ['慢查询日志', 'pg_stat_statements'],
      },
      {
        id: 'sql-slow-function-on-column',
        title: '查询 11 月的订单（SQLite）',
        description: '已执行 CREATE INDEX idx_orders_date ON orders (order_date);',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '对索引列使用函数',
            kind: 'bad',
            language: 'sql',
            code: code`
              CREATE INDEX idx_orders_date ON orders (order_date);

              EXPLAIN QUERY PLAN
              SELECT id, amount FROM orders
              WHERE strftime('%Y-%m', order_date) = '2026-11';
            `,
            explanation: '索引中存的是 order_date 的原始值，而不是函数计算后的结果，数据库只能对每一行计算函数后再比较。PostgreSQL 的 to_char、MySQL 的 DATE_FORMAT 与 YEAR() 同理。',
            preset: { status: 'success', table: { columns: ['detail'], rows: [['SCAN orders']] } },
          },
          {
            id: 'good',
            label: '改写为范围条件',
            kind: 'good',
            language: 'sql',
            code: code`
              CREATE INDEX idx_orders_date ON orders (order_date);

              EXPLAIN QUERY PLAN
              SELECT id, amount FROM orders
              WHERE order_date >= '2026-11-01' AND order_date < '2026-12-01';
            `,
            explanation: '把函数从列上移走，改为对列本身做范围比较，索引立即生效。',
            preset: {
              status: 'success',
              table: {
                columns: ['detail'],
                rows: [['SEARCH orders USING INDEX idx_orders_date (order_date>? AND order_date<?)']],
              },
            },
          },
        ],
        tags: ['索引失效', '函数'],
      },
      {
        id: 'sql-slow-deep-paging',
        title: '深分页：取第 3 页（每页 3 条）',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: 'OFFSET 分页',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT id, order_date, amount
              FROM orders
              ORDER BY id
              LIMIT 3 OFFSET 6;
            `,
            explanation: 'OFFSET 6 需要先读出并丢弃前 6 行；翻到第 10 万页时，要丢弃的就是 30 万行，越往后越慢。',
            preset: PAGE_3_RESULT,
          },
          {
            id: 'good',
            label: '键集分页',
            kind: 'good',
            language: 'sql',
            code: code`
              -- 106 是上一页最后一行的 id，由客户端在翻页时传回
              SELECT id, order_date, amount
              FROM orders
              WHERE id > 106
              ORDER BY id
              LIMIT 3;
            `,
            explanation: '借助主键索引直接定位到起点，无论翻到第几页耗时都基本不变；代价是只能“下一页”式地翻页，不能直接跳到任意页码。',
            preset: PAGE_3_RESULT,
          },
        ],
        tags: ['深分页', '键集分页'],
      },
      {
        id: 'sql-slow-implicit-cast',
        title: '隐式类型转换导致索引失效（MySQL）',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '用数字比较字符串列',
            kind: 'bad',
            language: 'sql',
            code: code`
              -- users.phone 是 VARCHAR(20)，并且建有索引
              SELECT id, name FROM users WHERE phone = 13800000000;
            `,
            explanation: '字符串列与数字比较时，MySQL 会把每一行的 phone 转换为数字后再比较，相当于对索引列使用了函数，只能全表扫描；EXPLAIN 中 type 显示为 ALL。',
          },
          {
            id: 'good',
            label: '类型与列一致',
            kind: 'good',
            language: 'sql',
            code: code`
              SELECT id, name FROM users WHERE phone = '13800000000';
            `,
            explanation: '参数类型与列类型一致，可以直接在索引中查找。在程序中使用参数化查询时，也要注意传入参数的类型。',
          },
        ],
        tags: ['隐式转换'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-heima-mysql', focus: '进阶篇「SQL 优化」章节' }],
    references: [
      { resourceId: 'res-use-the-index-luke', focus: '第 2 章中的 Functions 与第 7 章 Partial Results（分页）' },
      { resourceId: 'res-mysql-docs', focus: 'Optimization 一章中的 The Slow Query Log' },
      { resourceId: 'res-pg-docs', focus: 'F 附录 pg_stat_statements' },
    ],
    caseIds: ['sql-case-schema-tuning'],
    pitfalls: [
      {
        title: '凭感觉加索引',
        description: '没有分析执行计划就给“看起来会用到”的列加索引，慢查询依旧，写入却变慢了。',
        fix: '每次优化都遵循“定位 → EXPLAIN → 改写或加索引 → 再次 EXPLAIN 并测量耗时”的流程。',
      },
      {
        title: '只优化单次最慢的语句',
        description: '一条每天只跑一次、耗时 10 秒的报表 SQL，对系统的影响远小于一条每秒调用上千次、耗时 20 毫秒的查询。',
        fix: '按总耗时（单次耗时 × 调用次数）排序确定优化优先级。',
      },
    ],
    checklist: [
      { id: 'find-slow', text: '能开启慢查询日志或使用 pg_stat_statements 找出耗时 SQL' },
      { id: 'anti-patterns', text: '能识别对索引列使用函数、隐式转换与深分页三种反模式并改写' },
    ],
  },
];

import { code, type ICaseStudy } from '@/types';
import { SHOP_SAMPLE_SQL } from './datasets';

const SHOP_SETUP = { language: 'sql' as const, filename: 'shop.sql', code: SHOP_SAMPLE_SQL };

const LIBRARY_SCHEMA = code`
  CREATE TABLE books (
      id     INTEGER PRIMARY KEY,
      title  VARCHAR(100) NOT NULL,
      author VARCHAR(50)  NOT NULL,
      shelf  VARCHAR(10)  NOT NULL      -- 书架位置，例如 A-01
  );

  CREATE TABLE members (
      id        INTEGER PRIMARY KEY,
      name      VARCHAR(20) NOT NULL,
      building  VARCHAR(20) NOT NULL,   -- 所住楼栋，方便上门提醒还书
      joined_on DATE        NOT NULL
  );

  CREATE TABLE loans (
      id          INTEGER PRIMARY KEY,
      book_id     INTEGER NOT NULL REFERENCES books (id),
      member_id   INTEGER NOT NULL REFERENCES members (id),
      borrowed_on DATE    NOT NULL,
      due_on      DATE    NOT NULL,
      returned_on DATE                  -- 还没还时为 NULL
  );
`;

const LIBRARY_ROWS = code`
  -- 示例数据（不要修改）
  INSERT INTO books (id, title, author, shelf) VALUES
      (1, '小王子',   '圣埃克苏佩里', 'A-01'),
      (2, '活着',     '余华',         'A-02'),
      (3, '时间简史', '霍金',         'B-01');

  INSERT INTO members (id, name, building, joined_on) VALUES
      (1, '林小雨', '3 栋', '2026-11-01'),
      (2, '周大海', '5 栋', '2026-11-20');

  INSERT INTO loans (id, book_id, member_id, borrowed_on, due_on, returned_on) VALUES
      (1, 1, 1, '2026-12-01', '2026-12-15', '2026-12-10'),
      (2, 3, 1, '2026-12-05', '2026-12-19', NULL),
      (3, 2, 2, '2026-12-08', '2026-12-22', NULL);

  -- 查看借阅表的结构
  PRAGMA table_info(loans);
`;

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

const POINTS_SETUP = code`
  PRAGMA foreign_keys = ON;
`;

const POINTS_SCHEMA = code`
  CREATE TABLE members (
      id        INTEGER PRIMARY KEY,
      phone     VARCHAR(20) NOT NULL UNIQUE,
      name      VARCHAR(20) NOT NULL,
      level     VARCHAR(10) NOT NULL DEFAULT '普通' CHECK (level IN ('普通', '银卡', '金卡')),
      joined_on DATE        NOT NULL
  );

  CREATE TABLE point_logs (
      id         INTEGER PRIMARY KEY,
      member_id  INTEGER     NOT NULL REFERENCES members (id),
      points     INTEGER     NOT NULL CHECK (points <> 0),
      reason     VARCHAR(20) NOT NULL,
      created_on DATE        NOT NULL
  );
`;

const POINTS_ROWS = code`
  INSERT INTO members (id, phone, name, joined_on) VALUES
      (1, '138****0001', '林小雨', '2026-10-02'),
      (2, '138****0002', '周大海', '2026-11-15'),
      (3, '138****0003', '陈晓',   '2026-12-01');

  INSERT INTO point_logs (id, member_id, points, reason, created_on) VALUES
      (1, 1, 300, '消费',         '2026-11-20'),
      (2, 1, 300, '双倍积分活动', '2026-12-11'),
      (3, 2, 120, '消费',         '2026-12-03'),
      (4, 2, 120, '双倍积分活动', '2026-12-11'),
      (5, 1, 260, '消费',         '2026-12-12'),
      (6, 2, -50, '兑换',         '2026-12-13');
`;

const POINTS_FIX = code`
  -- ① 预检：用与删除完全相同的条件查一遍，确认正好是这 2 条
  SELECT id, member_id, points, reason, created_on
  FROM point_logs
  WHERE reason = '双倍积分活动' AND created_on = '2026-12-11';

  -- ② 演练：在事务中删除，看一眼删除后的流水条数，再撤销，确认撤销后数据完好
  BEGIN;
  DELETE FROM point_logs
  WHERE reason = '双倍积分活动' AND created_on = '2026-12-11';
  SELECT COUNT(*) AS logs_after_delete FROM point_logs;
  ROLLBACK;
  SELECT COUNT(*) AS logs_after_rollback FROM point_logs;

  -- ③ 确认无误后正式执行并提交
  BEGIN;
  DELETE FROM point_logs
  WHERE reason = '双倍积分活动' AND created_on = '2026-12-11';
  COMMIT;

  -- 累计积分达到 500 的会员升级为银卡
  UPDATE members
  SET level = '银卡'
  WHERE id IN (
      SELECT member_id
      FROM point_logs
      GROUP BY member_id
      HAVING SUM(points) >= 500
  );

  SELECT m.name, m.level, COALESCE(SUM(p.points), 0) AS total_points
  FROM members AS m
  LEFT JOIN point_logs AS p ON p.member_id = m.id
  GROUP BY m.id, m.name, m.level
  ORDER BY total_points DESC;
`;

const POINTS_STARTER_HEAD = code`
  -- TODO: 写出 members 与 point_logs 两张表的 CREATE TABLE 语句（含约束），让下面的数据全部导入成功
`;

const POINTS_STARTER_TAIL = code`
  -- TODO: 先用 SELECT 确认 12 月 11 日“双倍积分活动”的流水只有 2 条，再在事务中删除它们
  -- TODO: 把累计积分不低于 500 的会员升级为银卡
  -- TODO: 按累计积分从高到低列出每位会员的姓名、等级与累计积分，没有流水的会员显示 0
`;

export const cases: ICaseStudy[] = [
  {
    id: 'sql-case-library-schema',
    subjectId: 'sql',
    title: '社区图书角借阅库：把需求拆成三张表',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 35,
    businessContext:
      '小区物业在活动室开了一个图书角，目前用纸质本子登记谁借了哪本书：字迹看不清、同一个人被登记成两个名字、想找出谁逾期未还要翻好几页。物业想把登记搬进数据库，第一步只做表结构：能记录图书、借书的居民和每一次借还，并让数据库自动拦住明显的错误登记。',
    requirements: [
      '拆成三张表：books（图书）、members（居民）、loans（借阅记录），每张表都有主键 id',
      'loans 用外键分别引用 books 和 members，记录“这次借的是哪本书、借书的是谁”',
      '为每一列选择合适的类型：编号用 INTEGER，文字用 VARCHAR，日期用 DATE',
      '书名、作者、借出日期、应还日期等必填列加 NOT NULL；归还日期允许为空，表示还没还',
      '让题目给出的示例数据全部插入成功，最后用 PRAGMA table_info(loans) 查看借阅表的结构',
    ],
    hints: [
      '先回答“一行代表什么”：books 一行是一本书，members 一行是一位居民，loans 一行是一次借阅',
      '一位居民会借很多次，一本书也会被借很多次，所以两个外键都放在 loans 表中',
      'INSERT 语句里列出的列名，就是你的 CREATE TABLE 必须提供的列',
      '练习环境已经执行了 PRAGMA foreign_keys = ON，指向不存在的图书或居民的借阅记录会被拒绝',
    ],
    relatedLessonIds: ['sql-relational-model', 'sql-data-types'],
    techStack: ['SQL 建表（PostgreSQL / MySQL / SQLite 通用写法）', 'SQLite PRAGMA'],
    setupCode: {
      language: 'sql',
      filename: 'setup.sql',
      code: code`
        -- SQLite 默认不检查外键，每次连接后都要开启
        PRAGMA foreign_keys = ON;
      `,
    },
    starterCode: {
      language: 'sql',
      filename: 'library.sql',
      code: `${code`
        -- TODO: 在这里写出 books、members、loans 三张表的 CREATE TABLE 语句，
        --       让下面的示例数据全部插入成功
      `}\n\n${LIBRARY_ROWS}`,
    },
    solutionCode: {
      language: 'sql',
      filename: 'library.sql',
      code: `${LIBRARY_SCHEMA}\n\n${LIBRARY_ROWS}`,
    },
    expectedOutput: {
      status: 'success',
      table: {
        columns: ['cid', 'name', 'type', 'notnull', 'dflt_value', 'pk'],
        rows: [
          [0, 'id', 'INTEGER', 0, null, 1],
          [1, 'book_id', 'INTEGER', 1, null, 0],
          [2, 'member_id', 'INTEGER', 1, null, 0],
          [3, 'borrowed_on', 'DATE', 1, null, 0],
          [4, 'due_on', 'DATE', 1, null, 0],
          [5, 'returned_on', 'DATE', 0, null, 0],
        ],
      },
    },
    dirtyDataScenarios: [
      {
        name: '借阅记录指向不存在的图书',
        description: '登记时把书号 3 误写成 99：INSERT INTO loans 中 book_id 为 99。',
        expectedBehavior: '外键拦下这次登记，SQLite 报 FOREIGN KEY constraint failed，错误数据不会进入借阅表。',
      },
      {
        name: '漏填借出日期',
        description: '登记时只填了应还日期，没有填 borrowed_on。',
        expectedBehavior: 'NOT NULL 约束拒绝插入，SQLite 报 NOT NULL constraint failed: loans.borrowed_on。',
      },
      {
        name: '书还没有归还',
        description: '借阅记录的 returned_on 为 NULL。',
        expectedBehavior: '可以正常插入；以后用 WHERE returned_on IS NULL 就能查出所有还没还的书。',
      },
    ],
    evaluationMetrics: [
      {
        metric: '错误登记的发现时机',
        baseline: '纸质登记本：写错书号、漏填日期，要等到对账时才发现',
        target: '外键与 NOT NULL 在写入时当场拒绝',
      },
      {
        metric: '重复信息',
        baseline: '每借一次书，都重抄一遍居民姓名和楼栋',
        target: '居民信息只在 members 中存一份，借阅表只记编号',
      },
    ],
    reviewNotes: [
      '借阅是“图书”和“居民”之间的多对多关系：一本书会被很多人借，一个人会借很多本书。单独拆出 loans 表并放两个外键，是处理多对多关系的标准做法。',
      'returned_on 不加 NOT NULL，用 NULL 表示“还没还”，比约定一个假日期（例如 1900-01-01）更清楚，查询时用 IS NULL 判断。',
      'PRAGMA table_info 是 SQLite 查看表结构的命令；MySQL 用 DESCRIBE loans，PostgreSQL 可以在 psql 中用 \\d loans。',
      'SQLite 默认不检查外键，所以练习环境先执行了 PRAGMA foreign_keys = ON；MySQL 的 InnoDB 引擎与 PostgreSQL 默认就会检查外键。',
    ],
    tags: ['建表', '主键与外键', '数据建模'],
  },
  {
    id: 'sql-case-restock-list',
    subjectId: 'sql',
    title: '便利店补货清单：筛选、分级与排序',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 35,
    businessContext:
      '一家社区便利店每天傍晚向食品供应商下第二天的补货单。店长希望系统直接给出清单：只列在售的饮料和零食中库存已经不高于安全库存的商品，标出紧急程度和建议补货量，最急的排在最前面。供应商每次最多接 5 个品种，排不进去的明天再补。',
    requirements: [
      '只看在售商品（status 为 on_sale），已停售的商品不补货',
      '只看饮料和零食两个品类，并且库存不高于安全库存',
      '输出可售天数 days_left：库存除以日均销量，保留 1 位小数',
      '用 CASE 标注紧急程度：库存为 0 是“缺货”，撑不过 2 天（库存小于日均销量的 2 倍）是“紧急”，其余是“偏低”',
      '建议补货量 = 安全库存 × 2 − 当前库存',
      '按缺货、紧急、偏低的顺序排列，同一档内可售天数少的在前，最多列出 5 个品种',
    ],
    hints: [
      '三个筛选条件之间都是“并且”；品类用 IN 比写两个 OR 更不容易出错',
      '整数除以整数在 SQLite 和 PostgreSQL 中会舍去小数部分，先乘以 1.0 再除',
      '“缺货、紧急、偏低”按文字排序得不到想要的顺序，可以在 ORDER BY 中再写一个 CASE，把档位映射成 1、2、3',
      'LIMIT 最后执行，所以要先排好序，再截取前 5 条',
    ],
    relatedLessonIds: ['sql-select-basics', 'sql-where-operators', 'sql-case-when'],
    techStack: ['SQL（PostgreSQL / MySQL / SQLite 通用写法）'],
    setupCode: {
      language: 'sql',
      filename: 'setup.sql',
      code: code`
        CREATE TABLE inventory (
            id           INTEGER PRIMARY KEY,
            name         VARCHAR(50) NOT NULL,
            category     VARCHAR(20) NOT NULL,
            stock        INTEGER     NOT NULL,   -- 当前库存
            safety_stock INTEGER     NOT NULL,   -- 安全库存：不高于它就该补货
            daily_sales INTEGER NOT NULL CHECK (daily_sales >= 0), -- 零销量时可售天数未知，同级排最后
            status       VARCHAR(20) NOT NULL    -- on_sale 在售，discontinued 已停售
        );

        INSERT INTO inventory (id, name, category, stock, safety_stock, daily_sales, status) VALUES
            (1,  '矿泉水 550ml', '饮料',  0, 48, 20, 'on_sale'),
            (2,  '无糖可乐',     '饮料', 30, 36, 12, 'on_sale'),
            (3,  '燕麦牛奶',     '饮料', 18, 24, 10, 'on_sale'),
            (4,  '原味薯片',     '零食', 50, 20,  6, 'on_sale'),
            (5,  '海苔脆',       '零食',  8, 15,  5, 'on_sale'),
            (6,  '辣条',         '零食',  0, 30,  9, 'discontinued'),
            (7,  '洗洁精',       '日用',  3, 10,  2, 'on_sale'),
            (8,  '抽纸',         '日用', 12, 12,  4, 'on_sale'),
            (9,  '冰红茶',       '饮料', 40, 36, 15, 'on_sale'),
            (10, '牛肉干',       '零食', 10, 12,  2, 'on_sale'),
            (11, '苏打饼干',     '零食', 14, 16,  3, 'on_sale');
      `,
    },
    starterCode: {
      language: 'sql',
      filename: 'restock.sql',
      code: code`
        -- TODO: 按需求筛选出要补货的商品，计算可售天数、紧急程度与建议补货量，
        --       按紧急程度排序后最多保留 5 条
        SELECT id, name, stock
        FROM inventory;
      `,
    },
    solutionCode: {
      language: 'sql',
      filename: 'restock.sql',
      code: code`
        SELECT id,
               name,
               stock,
               ROUND(stock * 1.0 / NULLIF(daily_sales, 0), 1) AS days_left,
               CASE
                   WHEN stock = 0               THEN '缺货'
                   WHEN stock < daily_sales * 2 THEN '紧急'
                   ELSE '偏低'
               END                                 AS urgency,
               safety_stock * 2 - stock            AS suggested_qty
        FROM inventory
        WHERE status = 'on_sale'
          AND category IN ('饮料', '零食')
          AND stock <= safety_stock
        ORDER BY CASE
                     WHEN stock = 0               THEN 1
                     WHEN stock < daily_sales * 2 THEN 2
                     ELSE 3
                 END,
                 CASE WHEN daily_sales = 0 THEN 1 ELSE 0 END, days_left, id
        LIMIT 5;
      `,
    },
    expectedOutput: {
      status: 'success',
      table: {
        columns: ['id', 'name', 'stock', 'days_left', 'urgency', 'suggested_qty'],
        rows: [
          [1, '矿泉水 550ml', 0, '0.0', '缺货', 96],
          [5, '海苔脆', 8, '1.6', '紧急', 22],
          [3, '燕麦牛奶', 18, '1.8', '紧急', 30],
          [2, '无糖可乐', 30, '2.5', '偏低', 42],
          [11, '苏打饼干', 14, '4.7', '偏低', 18],
        ],
      },
    },
    dirtyDataScenarios: [
      {
        name: '已停售商品的库存为 0',
        description: '辣条已经停售，库存为 0，低于安全库存。',
        expectedBehavior: '状态条件把它排除在外，不会因为“缺货”被排到清单第一位。',
      },
      {
        name: '日用品库存不足',
        description: '洗洁精只剩 3 瓶，抽纸正好等于安全库存，但它们由另一家供应商配送。',
        expectedBehavior: 'IN 条件只保留饮料和零食，日用品不会出现在这张食品补货单里。',
      },
      {
        name: '符合条件的商品超过 5 个',
        description: '牛肉干库存 10、安全库存 12，同样需要补货。',
        expectedBehavior: '它还能卖 5 天，是 6 个候选商品中最不急的一个，被 LIMIT 5 留到明天再补。',
      },
    ],
    evaluationMetrics: [
      {
        metric: '清单准确性',
        baseline: '店员巡店，凭印象记下缺什么',
        target: '5 个品种全部来自库存数据，不漏补、不误补',
      },
      {
        metric: '优先级',
        baseline: '按商品编号排序，最急的商品可能被 LIMIT 截掉',
        target: '缺货、紧急的商品优先，被截掉的是可售天数最长的商品',
      },
    ],
    reviewNotes: [
      'WHERE 的三个条件缺一不可：少了状态条件会补停售商品，少了品类条件会把日用品混进食品订单，少了库存条件会补根本不缺的货。',
      'CASE 的条件从严到宽排列：stock = 0 必须写在第一行，否则库存为 0 的商品也满足 stock < daily_sales * 2，会被标成“紧急”。',
      'ORDER BY 中可以直接使用 SELECT 里定义的别名 days_left，因为 ORDER BY 在 SELECT 之后执行；WHERE 里则不能使用这个别名。',
      '整数除法：SQLite 与 PostgreSQL 中 18 / 10 的结果是 1，MySQL 中是 1.8000；先乘以 1.0 再除，三个数据库的结果才一致。',
    ],
    tags: ['条件筛选', 'CASE', '排序', '库存'],
  },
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
      '客单价用 ROUND(AVG(amount), 2)，避免整数除法截断小数',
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
    dirtyDataScenarios: [
      {
        name: '高额退款单与取消单干扰城市达标线',
        description: '深圳有一笔 150.00 元的 refunded 订单，上海有一笔 60.00 元的 cancelled 订单（若误计入上海总额会达到 180 元越过 150 门槛）。',
        expectedBehavior: 'WHERE status = \'paid\' 在分组前率先剔除异常单：上海真实已支付仅 120.00 元被 HAVING 淘汰，深圳仅计入 230.00 元那一单。',
      },
      {
        name: '跨数据库严格分组语法兼容性',
        description: '同一条日报 SQL 既要在本地 SQLite 沙盒试跑，又要部署到线上 PostgreSQL 数据库执行。',
        expectedBehavior: 'HAVING 子句完整书写 HAVING SUM(amount) >= 150 而非引用 SELECT 别名，在 PostgreSQL、MySQL、SQLite 三端零报错且结果一致。',
      },
    ],
    evaluationMetrics: [
      {
        metric: '口径纯净度（剔除退款与取消单）',
        baseline: '漏写 WHERE 导致上海（180 元）被误列入重点城市、深圳虚高至 380 元',
        target: '仅北京（284.50）与深圳（230.00）精准入选',
      },
      {
        metric: '三方言可执行率',
        baseline: '依赖方言非标扩展导致迁库报错',
        target: 'PostgreSQL / MySQL 8 / SQLite 100% 原样通过',
      },
    ],
    reviewNotes: [
      '先用 WHERE 排除已取消、已退款的订单再分组，统计口径才正确。',
      'HAVING 中重复写 SUM(amount) 而不是引用别名 total_amount，是为了兼容 PostgreSQL；MySQL 与 SQLite 允许在 HAVING 中使用别名。',
      'SQLite 的 NUMERIC 不保证精确存储小数。精确对账可以整数分记录金额，展示时再换算成元。',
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
    dirtyDataScenarios: [
      {
        name: '注册后从未下单的纯新客（孙七，id=5）',
        description: 'customers 表中的孙七在 orders 表没有任何关联记录。',
        expectedBehavior: '保留在结果第 5 行，paid_orders 显示 0（不能因 COUNT(*) 误算成 1），paid_amount 经 COALESCE 显示 0，状态判定为“未转化”。',
      },
      {
        name: '近期有退款单但无近期已支付单的老客（赵六，id=4）',
        description: '赵六在 2026-12-03 有一笔 899 元 refunded 退款单，上一次真正 paid 停留在 2026-11-11。',
        expectedBehavior: 'ON 条件提前排除非 paid 订单，last_paid_date 保持 2026-11-11，状态准确识别为“沉睡”而非被退款单误判成“活跃”。',
      },
    ],
    evaluationMetrics: [
      {
        metric: '客户主表粒度对齐率',
        baseline: '误写 INNER JOIN 或 WHERE o.status=\'paid\' 导致丢失孙七（只剩 4 人）',
        target: '输出行数严格等于 customers 总人数 5 行，且各行 paid_amount 之和等于全库已支付 GMV 3088.00',
      },
      {
        metric: '分层标签准确率',
        baseline: 'COUNT(*) 把 0 单新客误标为沉睡，或近期退款单误标为活跃',
        target: '活跃 3 人、沉睡 1 人（赵六）、未转化 1 人（孙七）100% 吻合',
      },
    ],
    reviewNotes: [
      '赵六在 12 月 3 日有一笔订单，但已经退款，不计入已支付口径，所以被归为“沉睡”，这正是要把状态条件写进 ON 的原因。',
      '孙七没有任何订单，MAX(o.order_date) 为 NULL，与日期比较的结果是 UNKNOWN，CASE 会继续检查后续分支，最终落入 ELSE。',
      'GROUP BY 中同时写了 c.id：两位客户重名时也不会被错误地合并。',
      '实际项目中“今天”的日期应取自 CURRENT_DATE 等函数或由程序传入参数，这里写成常量是为了让结果可复现。',
    ],
    tags: ['客户分层', 'LEFT JOIN', 'CASE'],
  },
  {
    id: 'sql-case-member-points',
    subjectId: 'sql',
    title: '会员积分库：建表、导入与安全修正',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 45,
    businessContext:
      '一家社区超市准备上线会员积分：会员按手机号注册，每次消费、兑换都记一条积分流水。上线第一周就出了事故：12 月 11 日的“双倍积分活动”临时取消，系统却照常给会员多发了积分。请设计会员表和积分流水表，导入第一周的数据，安全地撤销错发的积分，再把累计积分达到 500 的会员升级为银卡。',
    requirements: [
      'members 表：手机号必填且不能重复，姓名必填，等级默认为“普通”且只能是普通、银卡、金卡之一，注册日期必填',
      'point_logs 表：每条流水必须属于一位存在的会员，积分变动不能为 0（兑换记为负数），原因与日期必填',
      '让题目给出的 3 位会员与 6 条积分流水全部导入成功',
      '先用相同条件 SELECT 确认 12 月 11 日“双倍积分活动”的流水只有 2 条，再在事务中删除它们',
      '把累计积分不低于 500 的会员升级为银卡，最后按累计积分从高到低列出每位会员的姓名、等级与积分，没有流水的会员显示 0',
    ],
    hints: [
      '等级的取值范围用 CHECK (level IN (...))，默认值用 DEFAULT',
      '流水表的外键写成 member_id INTEGER NOT NULL REFERENCES members (id)；练习环境已经开启了外键检查',
      '升级条件可以写成 WHERE id IN (SELECT member_id FROM point_logs GROUP BY member_id HAVING SUM(points) >= 500)',
      '列出全部会员要用 LEFT JOIN；没有流水的会员 SUM 的结果是 NULL，用 COALESCE 换成 0',
    ],
    relatedLessonIds: ['sql-create-table', 'sql-insert', 'sql-update-delete'],
    techStack: ['SQL（PostgreSQL / MySQL / SQLite 通用写法）'],
    setupCode: { language: 'sql', filename: 'setup.sql', code: POINTS_SETUP },
    starterCode: { language: 'sql', filename: 'member_points.sql', code: `${POINTS_STARTER_HEAD}\n\n${POINTS_ROWS}\n\n${POINTS_STARTER_TAIL}` },
    solutionCode: { language: 'sql', filename: 'member_points.sql', code: `${POINTS_SCHEMA}\n\n${POINTS_ROWS}\n\n${POINTS_FIX}` },
    expectedOutput: {
      status: 'success',
      table: {
        columns: ['name', 'level', 'total_points'],
        rows: [
          ['林小雨', '银卡', 560],
          ['周大海', '普通', 70],
          ['陈晓', '普通', 0],
        ],
      },
    },
    dirtyDataScenarios: [
      {
        name: '流水指向不存在的会员',
        description: '录入时把会员号 1 误写成 9。',
        expectedBehavior: '外键拒绝写入，SQLite 报 FOREIGN KEY constraint failed。',
      },
      {
        name: '积分变动为 0',
        description: '一条“消费”流水的积分写成了 0。',
        expectedBehavior: 'CHECK 约束拒绝写入，报 CHECK constraint failed: points <> 0。',
      },
      {
        name: '等级写成了不存在的值',
        description: '有人把等级改成“VIP”。',
        expectedBehavior: 'CHECK 约束拒绝修改，等级只能是普通、银卡、金卡之一。',
      },
      {
        name: '同一手机号重复注册',
        description: '林小雨用同一个手机号又注册了一次。',
        expectedBehavior: 'UNIQUE 约束拒绝写入，报 UNIQUE constraint failed: members.phone。',
      },
    ],
    evaluationMetrics: [
      {
        metric: '错发积分的处理方式',
        baseline: '直接手改会员的积分余额，改了多少、为什么改都无从查起',
        target: '只删除精确圈定的 2 条流水，积分余额由流水重新汇总得出',
      },
      {
        metric: '数据规则的执行',
        baseline: '等级写错字、重复注册、0 积分流水全靠程序自觉检查',
        target: '由 UNIQUE、CHECK 与外键约束在写入时直接拒绝',
      },
    ],
    reviewNotes: [
      '积分余额不单独存一列，而是由流水汇总得出：流水是事实，余额是计算结果。撤销错发的积分，只需处理对应的流水。',
      '删除前先用完全相同的 WHERE 条件 SELECT 一遍，确认正好是那 2 条；再在事务中演练一次：删除后流水从 6 条变成 4 条，ROLLBACK 后又回到 6 条，说明撤销有效，最后才正式提交。运行参考答案时，页面会按顺序列出每一步的结果。',
      '真实系统里更常见的做法是追加一条负数的“冲正”流水，而不是删除原记录，这样能保留完整的审计记录。',
      'level IN (...) 的 CHECK 约束挡住了“VIP”这类不存在的等级，手机号上的 UNIQUE 约束挡住了重复注册。',
      '积分列没有命名为 change：CHANGE 是 MySQL 的保留字，用作列名会在 MySQL 中报语法错误。',
    ],
    tags: ['建表', '约束', 'INSERT', 'UPDATE', 'DELETE', '事务'],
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
      '给出同一品类上一个自然月的销售额：上个月没有销售时为空，不能拿更早月份的数据顶替；上个月有记录但销售额为 0 时显示 0',
      '按月份升序、当月排名升序排列',
    ],
    hints: [
      '先用 CTE 把明细汇总到“月份 × 品类”粒度，再在外层计算窗口指标',
      '当月占比：SUM(revenue) OVER (PARTITION BY 月份)',
      '允许并列的排名用 RANK()',
      '上月销售额不要直接用 LAG：LAG 取的是“上一条记录”，中间缺一个月时会拿到更早月份的数。把汇总结果按“品类相同、月份等于本月减一个月”自连接（LEFT JOIN）一次',
      'SQLite 中“本月减一个月”可以写成 strftime(\'%Y-%m\', 月份 || \'-01\', \'-1 month\')',
    ],
    relatedLessonIds: ['sql-cte', 'sql-window-functions', 'sql-window-ranking', 'sql-window-lag-lead'],
    techStack: ['SQLite（本页沙盒可直接运行）；PostgreSQL 中月份写成 to_char(日期, \'YYYY-MM\')，MySQL 中写成 DATE_FORMAT(日期, \'%Y-%m\')'],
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
            SELECT strftime('%Y-%m', o.order_date)  AS order_month,
                   p.category,
                   SUM(oi.quantity * oi.unit_price) AS revenue
            FROM orders AS o
            JOIN order_items AS oi ON oi.order_id = o.id
            JOIN products    AS p  ON p.id = oi.product_id
            WHERE o.status = 'paid'
            GROUP BY strftime('%Y-%m', o.order_date), p.category
        )
        SELECT cur.order_month,
               cur.category,
               cur.revenue,
               ROUND(cur.revenue * 100.0 / SUM(cur.revenue) OVER (PARTITION BY cur.order_month), 1) AS month_share_pct,
               RANK() OVER (PARTITION BY cur.order_month ORDER BY cur.revenue DESC)                 AS rank_in_month,
               prev.revenue                                                                         AS prev_month_revenue
        FROM monthly_category AS cur
        -- 按自然月对齐：只取“本月减一个月”那一行，上个月没有销售时为空
        LEFT JOIN monthly_category AS prev
               ON prev.category = cur.category
              AND prev.order_month = strftime('%Y-%m', cur.order_month || '-01', '-1 month')
        ORDER BY cur.order_month, rank_in_month;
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
      '占比与排名都按月份分区（PARTITION BY order_month），一条查询里同时回答了两个问题。',
      '上月对比没有用 LAG：LAG 取的是同一品类的“上一条记录”。如果音频 11 月卖了 899 元、12 月没有已付订单、次年 1 月卖了 700 元，LAG 会把 11 月的 899 当成 1 月的“上月”，环比就错了。按“月份等于本月减一个月”自连接，上个月没有记录时得到空值，才符合“上一个自然月”的定义。',
      'PostgreSQL 中可以把月份保留为日期类型：date_trunc(\'month\', order_date) 与 date_trunc(\'month\', order_date) - INTERVAL \'1 month\' 对齐；MySQL 中用 DATE_FORMAT 与 DATE_SUB。',
      '配件 10 月没有销售，11 月的上月销售额为空而不是 0；如果报表要求显示 0，需要先用“月份 × 品类”的完整组合 LEFT JOIN 汇总结果。',
      '音频 12 月没有销售，结果中也就没有这一行。要发现“销量归零”的品类，同样需要补全组合后再比较。',
    ],
    dirtyDataScenarios: [
      {
        name: '中间缺了一个月',
        description: '音频 11 月卖出 899 元，12 月没有已付订单，次年 1 月卖出 700 元。',
        expectedBehavior: '1 月的上月销售额为空，而不是把 11 月的 899 元当成上月；用 LAG 的写法会在这里出错。',
      },
      {
        name: '上个月有记录但销售额为 0',
        description: '12 月有一笔音频订单的成交价为 0 元（例如赠品），次年 1 月卖出 700 元。',
        expectedBehavior: '1 月的上月销售额显示 0，而不是空值：上个月“有记录、金额为 0”与“没有记录”是两回事。',
      },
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
      '另外单独计算“11 月支付过的客户中，12 月再次支付的比例”，写明分母是 11 月支付客户数，并给出数据截止日期',
    ],
    hints: [
      '先用 LEFT JOIN 按客户统计订单数与已支付订单数，没下过单的客户也要保留',
      '“已支付订单数”可以用 COUNT(CASE WHEN status = \'paid\' THEN 1 END)',
      '次月留存可以用 INTERSECT 求两个月已支付客户的交集',
      '用 UNION ALL 把各步骤拼成一张表，再用 FIRST_VALUE 与 LAG 计算转化率',
      '漏斗的“次月留存”除以注册人数、除以复购人数，都不是“11 月客户的次月再支付率”；后者的分母是 11 月支付过的客户',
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
        -- 补充指标：11 月支付过的客户中，12 月再次支付的比例（分母是 11 月支付客户数）
        WITH nov_paid AS (
            SELECT DISTINCT customer_id FROM orders
            WHERE status = 'paid' AND order_date >= '2026-11-01' AND order_date < '2026-12-01'
        ),
        dec_paid AS (
            SELECT DISTINCT customer_id FROM orders
            WHERE status = 'paid' AND order_date >= '2026-12-01' AND order_date < '2027-01-01'
        )
        SELECT (SELECT COUNT(*) FROM nov_paid)                                                  AS nov_paid_customers,
               (SELECT COUNT(*) FROM nov_paid WHERE customer_id IN (SELECT customer_id FROM dec_paid)) AS paid_again_in_dec,
               ROUND((SELECT COUNT(*) FROM nov_paid WHERE customer_id IN (SELECT customer_id FROM dec_paid)) * 100.0
                     / (SELECT COUNT(*) FROM nov_paid), 1)                                      AS repeat_pct,
               (SELECT MAX(order_date) FROM orders)                                             AS data_through;

        -- 转化漏斗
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
      '漏斗中“次月留存”的 20.0%（1/5）是相对注册人数，50.0%（1/2）是相对复购人数，两个数都没错；但“11 月客户的次月再支付率”要以 11 月支付过的 3 位客户为分母：只有李四在 12 月再次支付，约 33.3%（1/3）。同一个“1 人”，分母不同含义就不同，报告里要写清分母。',
      '示例数据的最后一笔订单是 12 月 8 日，12 月还没有结束，33.3% 只是“截至 12 月 8 日”的观察值，不能当成整月留存率。',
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
      '只能评价这笔订单里真实买过的商品，评价人必须是这笔订单的买家：两条规则都由数据库约束保证，而不是靠应用程序自觉',
      '评分只能是 1～5 的整数，评价内容与状态不能为空。外键核验明细和买家，取消单能否评价需另行约定，本题不校验订单状态',
      '同一笔订单中的同一件商品只能评价一次',
      '为“某商品最近 3 条已审核评价”的查询设计索引',
      '用执行计划证明查询走了索引，并且不再出现 USE TEMP B-TREE FOR ORDER BY',
    ],
    hints: [
      '“只能评价一次”用 UNIQUE (order_id, product_id) 表达；它只能防重复，挡不住“评价没买过的商品”',
      '“买过这件商品”可以用复合外键 FOREIGN KEY (order_id, product_id) REFERENCES order_items (order_id, product_id) 表达',
      '“评价人是买家”可以先给 orders 建唯一索引 (id, customer_id)，再用 FOREIGN KEY (order_id, customer_id) 引用它',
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
        -- TODO 1：补全约束（外键、评分范围、非空、同一订单中的同一商品只能评价一次、
        --         只能评价这笔订单里买过的商品、评价人必须是订单的买家）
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
        -- 让“订单号 + 买家”成为可以被外键引用的组合，用来校验评价人就是买家
        CREATE UNIQUE INDEX ux_orders_id_customer ON orders (id, customer_id);

        CREATE TABLE reviews (
            id          INTEGER PRIMARY KEY,
            order_id    INTEGER     NOT NULL REFERENCES orders (id),
            product_id  INTEGER     NOT NULL REFERENCES products (id),
            customer_id INTEGER     NOT NULL REFERENCES customers (id),
            rating      INTEGER     NOT NULL CHECK (rating IN (1, 2, 3, 4, 5)),
            content     TEXT        NOT NULL,
            status      VARCHAR(20) NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'approved', 'rejected')),
            created_at  TIMESTAMP   NOT NULL,
            UNIQUE (order_id, product_id),
            -- 评价的必须是这笔订单里真实买过的商品
            FOREIGN KEY (order_id, product_id) REFERENCES order_items (order_id, product_id),
            -- 写评价的必须是这笔订单的买家
            FOREIGN KEY (order_id, customer_id) REFERENCES orders (id, customer_id)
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
    dirtyDataScenarios: [
      {
        name: '恶意刷评：同一订单同一商品重复提交评价或越界打分',
        description: '接口重试或异常请求试图对 (order_id=101, product_id=1) 插入第二条评价，或传入 rating=0 / rating=6。',
        expectedBehavior: '数据库底层 UNIQUE (order_id, product_id) 与 CHECK (rating BETWEEN 1 AND 5) 约束直接拒绝脏写入。',
      },
      {
        name: '评价没买过的商品、替别人的订单写评价',
        description: '订单 102 只买了降噪耳机（商品 3），却提交了对静音键盘（商品 1）的评价；或者客户 1 为客户 2 的订单 102 写评价。',
        expectedBehavior: '复合外键 (order_id, product_id) → order_items 与 (order_id, customer_id) → orders 拒绝写入，SQLite 报 FOREIGN KEY constraint failed。',
      },
      {
        name: '未审核评价混入详情页与高并发排序慢查询',
        description: '订单 105 的评价处于 pending 待审核状态；同时详情页每秒上千次请求最新 3 条 approved 评价。',
        expectedBehavior: '复合索引 (product_id, status, created_at) 一步过滤 pending 并利用索引有序性倒序取 3 条，零全表扫描、零临时排序树。',
      },
    ],
    evaluationMetrics: [
      {
        metric: '查询执行计划复杂度',
        baseline: 'SCAN reviews 全表扫描 + USE TEMP B-TREE FOR ORDER BY 临时文件排序',
        target: 'SEARCH reviews USING INDEX 单次索引范围定位 + 反向有序读取 LIMIT 3',
      },
      {
        metric: '脏数据落库拦截率',
        baseline: '无约束裸表允许孤儿外键、重复刷评与非法星级落库',
        target: '3 个外键 + 评分/状态 CHECK + 订单商品联合唯一约束 100% 数据库级兜底',
      },
    ],
    reviewNotes: [
      '执行计划中只剩一行 SEARCH：通过索引定位到“商品 1 + approved”的连续区间，并按 created_at 倒序读取前 3 条，不需要排序。去掉 EXPLAIN QUERY PLAN 执行查询，返回 id 为 7、6、1 的三条评价。',
      '把 status 放在 product_id 之后、created_at 之前：两个等值条件都能用上索引，排序列紧随其后，顺序才对得上。若写成 (product_id, created_at, status)，status 只能在扫描时逐行过滤。',
      'UNIQUE (order_id, product_id) 本身也会创建一个索引，可以加速“查询某订单的评价”，但它只防重复：订单 102 只买了商品 3，只有唯一约束时，照样能写入一条对商品 1 的评价。真正保证“评价的是买过的商品”的，是引用订单明细表的复合外键 (order_id, product_id)。',
      '没有把商品名称、客户姓名冗余进评价表，展示时通过 JOIN 获取，符合第三范式；如果详情页压力很大，再考虑缓存或冗余字段。',
      'customer_id 可以由 order_id 推导出来，严格来说存在冗余；保留它是为了高效地查询“我的评价”。冗余字段必须由约束保证一致：先给 orders 建唯一索引 (id, customer_id)，再让评价用复合外键 (order_id, customer_id) 引用它，写错买家就会被拒绝。PostgreSQL 与 MySQL 同样支持这种写法。',
    ],
    tags: ['表设计', '索引', '执行计划'],
  },
];

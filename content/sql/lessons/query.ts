import { code, type ILesson } from '@/types';

/** 本模块所有示例共用的 orders 示例数据见 sql-select-basics 正文“示例数据”一节。 */
export const queryLessons: ILesson[] = [
  {
    id: 'sql-select-basics',
    slug: 'select-basics',
    subjectId: 'sql',
    moduleId: 'sql-mod-query',
    order: 1,
    title: 'SELECT 基础：筛选、排序与分页',
    summary: '用 SELECT 选择列、WHERE 过滤行、ORDER BY 排序、LIMIT / OFFSET 分页，并理解它们的执行顺序。',
    keyTakeaway: 'SQL 按 FROM → WHERE → SELECT → ORDER BY → LIMIT 的逻辑顺序执行，所以 WHERE 里不能使用 SELECT 中定义的别名。',
    difficulty: 'beginner',
    estimatedMinutes: 30,
    priority: 'core',
    tags: ['SELECT', 'WHERE', 'ORDER BY', 'LIMIT', '执行顺序', 'NULL'],
    prerequisites: ['sql-practice-env'],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-select-basics.md',
    codeSnippets: [
      {
        id: 'sql-select-filter',
        title: '金额最高的 3 笔已支付订单',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'top_orders.sql',
            kind: 'neutral',
            language: 'sql',
            filename: 'top_orders.sql',
            code: code`
              SELECT id, city, amount
              FROM orders
              WHERE status = 'paid'
                AND amount >= 100
              ORDER BY amount DESC
              LIMIT 3;
            `,
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'city', 'amount'],
                rows: [
                  [4, '深圳', '230.00'],
                  [5, '北京', '199.00'],
                  [1, '上海', '120.00'],
                ],
              },
            },
          },
        ],
        tags: ['WHERE', 'ORDER BY', 'LIMIT'],
      },
      {
        id: 'sql-where-alias',
        title: '在 WHERE 中使用列别名',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '引用别名（PostgreSQL）',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT id, amount * 0.9 AS discounted
              FROM orders
              WHERE discounted > 100;
            `,
            explanation: 'WHERE 在 SELECT 之前执行，此时别名 discounted 还不存在。MySQL 同样报错（Unknown column），只有 SQLite 作为扩展允许这种写法。',
            preset: {
              status: 'error',
              stderr: 'ERROR:  column "discounted" does not exist\nLINE 3: WHERE discounted > 100;\n              ^',
            },
          },
          {
            id: 'good',
            label: '重复表达式',
            kind: 'good',
            language: 'sql',
            code: code`
              SELECT id, amount * 0.9 AS discounted
              FROM orders
              WHERE amount * 0.9 > 100
              ORDER BY id;
            `,
            explanation: '在 WHERE 中重复写表达式；表达式很长时，可以先在子查询或 CTE 中算出来，再在外层筛选。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'discounted'],
                rows: [
                  [1, '108.000'],
                  [4, '207.000'],
                  [5, '179.100'],
                  [7, '135.000'],
                ],
              },
            },
          },
        ],
        tags: ['别名', '执行顺序'],
      },
      {
        id: 'sql-paging-dialect',
        title: '分页写法',
        description: '分页必须配合 ORDER BY，否则翻页结果可能重复或遗漏。',
        layout: 'tabs',
        variants: [
          {
            id: 'limit-offset',
            label: 'MySQL / PostgreSQL / SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              -- 每页 10 行，取第 3 页（跳过前 20 行）
              SELECT id, amount
              FROM orders
              ORDER BY id
              LIMIT 10 OFFSET 20;
            `,
          },
          {
            id: 'offset-fetch',
            label: 'SQL 标准 / SQL Server',
            kind: 'dialect',
            language: 'sql',
            code: code`
              -- SQL:2008 标准写法，PostgreSQL 也支持
              SELECT id, amount
              FROM orders
              ORDER BY id
              OFFSET 20 ROWS
              FETCH NEXT 10 ROWS ONLY;
            `,
          },
        ],
        tags: ['分页', '方言'],
      },
    ],
    videos: [
      { resourceId: 'res-sql-video-alex-basics', focus: 'SELECT 与 WHERE 两集' },
      { resourceId: 'res-sql-video-heima-mysql', focus: '基础篇 DQL 基础查询、条件查询与排序分页' },
    ],
    references: [
      { resourceId: 'res-sqlbolt', focus: 'SQL Lesson 1–4：SELECT、条件筛选与排序' },
      { resourceId: 'res-sql-yupi-sqlmother', focus: '基础查询相关关卡，学完本节后闯关巩固' },
      { resourceId: 'res-pg-docs', focus: 'Tutorial 2.5 节 Querying a Table' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '在 WHERE 中使用 SELECT 别名',
        description: 'WHERE 在 SELECT 之前执行，MySQL 与 PostgreSQL 都会报列不存在；SQLite 作为扩展允许，换数据库后就会出错。',
        fix: '在 WHERE 中重复表达式，或者把计算放进子查询 / CTE 后再筛选。',
      },
      {
        title: '用 = NULL 判断空值',
        description: 'NULL 与任何值比较的结果都是 UNKNOWN（包括 NULL = NULL），WHERE phone = NULL 永远查不到数据。',
        fix: '使用 IS NULL 与 IS NOT NULL。',
      },
      {
        title: '分页查询没有 ORDER BY',
        description: '不写 ORDER BY 时返回顺序由执行计划决定，翻页时可能出现重复或遗漏的行。',
        fix: '分页查询总是按唯一列（例如主键）排序，或在排序列后追加主键作为第二排序键。',
      },
    ],
    checklist: [
      { id: 'exec-order', text: '能写出 FROM、WHERE、SELECT、ORDER BY、LIMIT 的逻辑执行顺序' },
      { id: 'null-compare', text: '能正确筛选出某列为 NULL 的行' },
      { id: 'stable-paging', text: '能写出结果稳定的分页查询' },
    ],
  },
  {
    id: 'sql-where-operators',
    slug: 'where-operators',
    subjectId: 'sql',
    moduleId: 'sql-mod-query',
    order: 2,
    title: 'WHERE 条件进阶：IN、BETWEEN、LIKE 与逻辑运算',
    summary: '组合多个筛选条件：IN 匹配列表、BETWEEN 匹配区间、LIKE 做模式匹配，并掌握 AND / OR 的优先级。',
    keyTakeaway: 'AND 的优先级高于 OR：同时出现时一律用括号写明意图；NOT IN 的列表里只要混入 NULL，整个条件就查不到任何行。',
    difficulty: 'beginner',
    estimatedMinutes: 25,
    priority: 'core',
    tags: ['WHERE', 'IN', 'BETWEEN', 'LIKE', 'AND', 'OR'],
    prerequisites: ['sql-select-basics'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-where-in-between',
        title: '北京、深圳两地 100～200 元的订单',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'in_between.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT id, city, amount
              FROM orders
              WHERE city IN ('北京', '深圳')
                AND amount BETWEEN 100 AND 200
              ORDER BY id;
            `,
            explanation: 'IN 相当于多个 = 用 OR 连接；BETWEEN a AND b 是闭区间，包含 100 与 200 两个端点。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'city', 'amount'],
                rows: [
                  [5, '北京', '199.00'],
                  [7, '深圳', '150.00'],
                ],
              },
            },
          },
        ],
        tags: ['IN', 'BETWEEN'],
      },
      {
        id: 'sql-where-precedence',
        title: '上海或深圳的已支付订单',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '省略括号',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT id, city, status
              FROM orders
              WHERE city = '上海' OR city = '深圳' AND status = 'paid'
              ORDER BY id;
            `,
            explanation: "AND 先结合，条件实际是 city = '上海' OR (city = '深圳' AND status = 'paid')，上海那笔已取消的订单也被查了出来。",
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'city', 'status'],
                rows: [
                  [1, '上海', 'paid'],
                  [3, '上海', 'cancelled'],
                  [4, '深圳', 'paid'],
                ],
              },
            },
          },
          {
            id: 'good',
            label: '用括号写明意图',
            kind: 'good',
            language: 'sql',
            code: code`
              SELECT id, city, status
              FROM orders
              WHERE (city = '上海' OR city = '深圳')
                AND status = 'paid'
              ORDER BY id;
            `,
            explanation: "也可以写成 city IN ('上海', '深圳') AND status = 'paid'，同样避免了优先级问题。",
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'city', 'status'],
                rows: [
                  [1, '上海', 'paid'],
                  [4, '深圳', 'paid'],
                ],
              },
            },
          },
        ],
        tags: ['AND', 'OR', '优先级'],
      },
      {
        id: 'sql-where-like',
        title: 'LIKE 模式匹配',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'like.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              -- % 匹配任意个字符，_ 恰好匹配一个字符
              SELECT id, status
              FROM orders
              WHERE status LIKE '%ed'
              ORDER BY id;
            `,
            explanation:
              '找出状态以 ed 结尾的订单（cancelled、refunded）。大小写规则因数据库而异：PostgreSQL 的 LIKE 区分大小写（不区分用 ILIKE），MySQL 默认排序规则下不区分，SQLite 对 ASCII 字母不区分。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'status'],
                rows: [
                  [3, 'cancelled'],
                  [7, 'refunded'],
                ],
              },
            },
          },
        ],
        tags: ['LIKE', '通配符'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-basics', focus: 'WHERE 子句一集中的 LIKE 与逻辑运算符部分' }],
    references: [
      { resourceId: 'res-sqlbolt', focus: 'SQL Lesson 2–3：带条件的查询' },
      { resourceId: 'res-liaoxuefeng', focus: 'SQL 教程 › 条件查询' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: 'NOT IN 的列表中含有 NULL',
        description:
          "x NOT IN (1, NULL) 等价于 x <> 1 AND x <> NULL，后者永远是 UNKNOWN，所以整个条件查不到任何行；子查询返回的列只要有一个 NULL 就会触发。",
        fix: '子查询中加上 WHERE 列 IS NOT NULL，或者改用 NOT EXISTS。',
      },
      {
        title: 'LIKE 以 % 开头导致无法使用索引',
        description: "WHERE name LIKE '%键盘' 无法利用 B+Tree 索引的有序性，只能逐行扫描，数据量大时非常慢。",
        fix: "尽量写成前缀匹配（LIKE '键盘%'）；确实需要包含匹配时，使用全文索引或 PostgreSQL 的 pg_trgm 扩展。",
      },
      {
        title: '用 BETWEEN 筛选带时间的日期',
        description: "created_at BETWEEN '2026-12-01' AND '2026-12-31' 只包含 12 月 31 日 00:00:00 这一刻，当天其余时间的数据都被漏掉。",
        fix: "时间范围使用左闭右开：created_at >= '2026-12-01' AND created_at < '2027-01-01'。",
      },
    ],
    checklist: [
      { id: 'in-between', text: '能用 IN 与 BETWEEN 简化多个条件' },
      { id: 'and-or', text: '能判断 AND 与 OR 混用时的实际含义，并用括号写明意图' },
      { id: 'not-in-null', text: '知道 NOT IN 遇到 NULL 时为什么查不到数据' },
    ],
  },
  {
    id: 'sql-case-when',
    slug: 'case-when',
    subjectId: 'sql',
    moduleId: 'sql-mod-query',
    order: 3,
    title: 'CASE WHEN：在查询中写条件分支',
    summary: 'CASE 表达式按条件返回不同的值，可用于分档、状态翻译和自定义排序，是 SQL 中的 if / else。',
    keyTakeaway: 'CASE 从上到下依次判断，命中第一个为真的 WHEN 就返回；没有命中且没写 ELSE 时结果是 NULL，所以分档时总要写 ELSE。',
    difficulty: 'beginner',
    estimatedMinutes: 25,
    priority: 'core',
    tags: ['CASE', '条件表达式', '分档', '自定义排序'],
    prerequisites: ['sql-where-operators'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-case-level',
        title: '按金额给订单分档',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'amount_level.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT id,
                     amount,
                     CASE
                         WHEN amount >= 200 THEN '大额'
                         WHEN amount >= 100 THEN '中额'
                         ELSE '小额'
                     END AS amount_level
              FROM orders
              ORDER BY id;
            `,
            explanation: '199.00 先检查 amount >= 200 不成立，再检查 amount >= 100 成立，于是归为“中额”，不会再继续判断后面的分支。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'amount', 'amount_level'],
                rows: [
                  [1, '120.00', '中额'],
                  [2, '85.50', '小额'],
                  [3, '60.00', '小额'],
                  [4, '230.00', '大额'],
                  [5, '199.00', '中额'],
                  [6, '99.90', '小额'],
                  [7, '150.00', '中额'],
                ],
              },
            },
          },
        ],
        tags: ['搜索型 CASE'],
      },
      {
        id: 'sql-case-simple',
        title: '把状态码翻译成中文',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'status_cn.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT id,
                     status,
                     CASE status
                         WHEN 'paid'      THEN '已支付'
                         WHEN 'cancelled' THEN '已取消'
                     END AS status_cn
              FROM orders
              WHERE id IN (1, 3, 7)
              ORDER BY id;
            `,
            explanation: '简单 CASE 把一个表达式依次与各个 WHEN 的值比较。refunded 没有对应分支，又没有 ELSE，结果为 NULL，报表里就会出现空白。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'status', 'status_cn'],
                rows: [
                  [1, 'paid', '已支付'],
                  [3, 'cancelled', '已取消'],
                  [7, 'refunded', null],
                ],
              },
            },
          },
        ],
        tags: ['简单 CASE', 'NULL'],
      },
      {
        id: 'sql-case-order-by',
        title: '自定义排序：异常订单排在最前',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'custom_sort.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT id, city, status
              FROM orders
              ORDER BY CASE status
                           WHEN 'refunded'  THEN 1
                           WHEN 'cancelled' THEN 2
                           ELSE 3
                       END,
                       id;
            `,
            explanation: '字母顺序无法表达业务优先级，用 CASE 把状态映射成数字后再排序；第二排序键 id 保证结果稳定。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'city', 'status'],
                rows: [
                  [7, '深圳', 'refunded'],
                  [3, '上海', 'cancelled'],
                  [1, '上海', 'paid'],
                  [2, '北京', 'paid'],
                  [4, '深圳', 'paid'],
                  [5, '北京', 'paid'],
                  [6, '杭州', 'paid'],
                ],
              },
            },
          },
        ],
        tags: ['ORDER BY', '自定义排序'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-case', focus: '完整观看' }],
    references: [
      { resourceId: 'res-pg-docs', focus: '9.18 节 Conditional Expressions › CASE' },
      { resourceId: 'res-mode-sql', focus: 'SQL CASE 一课' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: 'WHEN 的顺序写反',
        description: '先写 WHEN amount >= 100 再写 WHEN amount >= 200 时，所有 100 以上的订单都会命中第一个分支，“大额”永远不会出现。',
        fix: '区间分档从最严格的条件写起，或者把每个分支写成完整的区间（amount >= 100 AND amount < 200）。',
      },
      {
        title: '各分支返回的类型不一致',
        description: "THEN 1 与 ELSE '未知' 混用时，PostgreSQL 会因为无法统一类型而报错，其他数据库则可能做隐式转换，结果难以预料。",
        fix: '让所有分支返回同一类型，需要时显式使用 CAST。',
      },
    ],
    checklist: [
      { id: 'searched-case', text: '能用搜索型 CASE 实现区间分档' },
      { id: 'case-else', text: '知道没有 ELSE 时未命中的行会得到 NULL' },
      { id: 'case-sort', text: '能用 CASE 实现自定义排序' },
    ],
  },
  {
    id: 'sql-builtin-functions',
    slug: 'builtin-functions',
    subjectId: 'sql',
    moduleId: 'sql-mod-query',
    order: 4,
    title: '常用内置函数：字符串、数值、日期与空值处理',
    summary: '字符串拼接与截取、四舍五入、日期计算，以及 COALESCE / NULLIF 处理空值；同时标出三种数据库的写法差异。',
    keyTakeaway: '数值函数与 COALESCE、NULLIF 基本通用，字符串拼接与日期函数的方言差异最大：写跨库 SQL 时先查清目标数据库的写法。',
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    tags: ['字符串函数', 'ROUND', '日期函数', 'COALESCE', 'NULLIF', '方言'],
    prerequisites: ['sql-case-when', 'sql-data-types'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-func-string-number',
        title: '字符串与数值函数',
        layout: 'tabs',
        variants: [
          {
            id: 'pg-sqlite',
            label: 'PostgreSQL / SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT id,
                     UPPER(status)           AS status_upper,
                     LENGTH(status)          AS status_len,
                     ROUND(amount * 0.88, 1) AS member_price,
                     city || '-' || id       AS order_code
              FROM orders
              WHERE id <= 3
              ORDER BY id;
            `,
            explanation: '|| 是 SQL 标准的字符串拼接运算符；任何一侧为 NULL 时，拼接结果也是 NULL。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'status_upper', 'status_len', 'member_price', 'order_code'],
                rows: [
                  [1, 'PAID', 4, '105.6', '上海-1'],
                  [2, 'PAID', 4, '75.2', '北京-2'],
                  [3, 'CANCELLED', 9, '52.8', '上海-3'],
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
              SELECT id,
                     UPPER(status)              AS status_upper,
                     CHAR_LENGTH(status)        AS status_len,
                     ROUND(amount * 0.88, 1)    AS member_price,
                     CONCAT(city, '-', id)      AS order_code
              FROM orders
              WHERE id <= 3
              ORDER BY id;
            `,
            explanation: 'MySQL 默认把 || 当作逻辑或，拼接要用 CONCAT；LENGTH 返回字节数（一个汉字占 3 字节），字符数要用 CHAR_LENGTH。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'status_upper', 'status_len', 'member_price', 'order_code'],
                rows: [
                  [1, 'PAID', 4, '105.6', '上海-1'],
                  [2, 'PAID', 4, '75.2', '北京-2'],
                  [3, 'CANCELLED', 9, '52.8', '上海-3'],
                ],
              },
            },
          },
        ],
        tags: ['字符串', 'ROUND', '方言'],
      },
      {
        id: 'sql-func-dates',
        title: '日期计算：今天、7 天后、月初与相差天数',
        layout: 'tabs',
        variants: [
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT CURRENT_DATE                                 AS today,
                     DATE '2026-12-14' + 7                        AS next_week,
                     DATE_TRUNC('month', DATE '2026-12-14')::date AS month_start,
                     DATE '2026-12-31' - DATE '2026-12-14'        AS days_left;
            `,
            explanation: '日期加整数得到新日期，两个日期相减得到相差天数；DATE_TRUNC 把时间截断到月、周等粒度。',
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT CURDATE()                              AS today,
                     DATE_ADD('2026-12-14', INTERVAL 7 DAY) AS next_week,
                     DATE_FORMAT('2026-12-14', '%Y-%m-01')  AS month_start,
                     DATEDIFF('2026-12-31', '2026-12-14')   AS days_left;
            `,
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT DATE('now')                                       AS today,
                     DATE('2026-12-14', '+7 days')                     AS next_week,
                     DATE('2026-12-14', 'start of month')              AS month_start,
                     JULIANDAY('2026-12-31') - JULIANDAY('2026-12-14') AS days_left;
            `,
            explanation: "SQLite 没有专门的日期类型，日期函数直接处理 'YYYY-MM-DD' 格式的文本；DATE('now') 返回的是 UTC 日期。",
          },
        ],
        tags: ['日期函数', '方言'],
      },
      {
        id: 'sql-func-null',
        title: 'COALESCE 与 NULLIF',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'null_functions.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT id,
                     NULLIF(status, 'paid')                   AS abnormal_status,
                     COALESCE(NULLIF(status, 'paid'), '正常') AS status_label
              FROM orders
              WHERE id IN (2, 3, 7)
              ORDER BY id;
            `,
            explanation: 'NULLIF(a, b) 在 a = b 时返回 NULL，否则返回 a；COALESCE 返回第一个非 NULL 的参数。两者三种数据库通用，常用于给空值兜底、避免除以零（x / NULLIF(y, 0)）。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'abnormal_status', 'status_label'],
                rows: [
                  [2, null, '正常'],
                  [3, 'cancelled', 'cancelled'],
                  [7, 'refunded', 'refunded'],
                ],
              },
            },
          },
        ],
        tags: ['COALESCE', 'NULLIF'],
      },
    ],
    videos: [
      { resourceId: 'res-sql-video-alex-string-functions', focus: '完整观看' },
      { resourceId: 'res-sql-video-heima-mysql', focus: '基础篇「函数」章节：字符串、数值、日期与流程函数' },
    ],
    references: [
      { resourceId: 'res-pg-docs', focus: '第 9 章 Functions and Operators' },
      { resourceId: 'res-mysql-docs', focus: 'Functions and Operators 一章' },
      { resourceId: 'res-sqlite-docs', focus: 'Built-In Scalar SQL Functions 与 Date And Time Functions' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '在 MySQL 中用 || 拼接字符串',
        description: "MySQL 默认把 || 解释为逻辑或，'a' || 'b' 的结果是 0 而不是 'ab'，而且不会报错。",
        fix: '在 MySQL 中使用 CONCAT 或 CONCAT_WS；需要跨库时把拼接放到应用代码中完成。',
      },
      {
        title: '整数相除结果被截断',
        description: 'PostgreSQL 与 SQLite 中 5 / 7 的结果是 0（整数除法），MySQL 中却是 0.7143，同一条 SQL 在不同数据库得到不同结果。',
        fix: '需要小数结果时先把其中一个操作数转为小数：5 * 1.0 / 7，或 CAST(5 AS NUMERIC) / 7。',
      },
    ],
    checklist: [
      { id: 'concat-dialect', text: '能在三种数据库中写出字符串拼接' },
      { id: 'date-math', text: '能在自己常用的数据库中完成日期加减与相差天数计算' },
      { id: 'null-functions', text: '能用 COALESCE 给空值兜底，用 NULLIF 避免除以零' },
    ],
  },
];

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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '写 SELECT 就像向图书管理员提要求：“从订单柜里（FROM）找出已经付款的（WHERE），只要编号、城市和金额（SELECT），按金额从高到低排（ORDER BY），给我前 3 条（LIMIT）。”管理员干活的顺序和你说话的顺序并不一样。',
      definition: 'SELECT 语句从表中读取数据：FROM 指定表，WHERE 过滤行，SELECT 选择列，ORDER BY 排序，LIMIT 限制行数。逻辑执行顺序是 FROM → WHERE → SELECT → ORDER BY → LIMIT。',
    },
    keyTerms: ['sql-term-query', 'sql-term-execution-order', 'sql-term-null', 'sql-term-alias'],
    depthGuide: [
      { topic: 'SELECT、FROM、WHERE、ORDER BY、LIMIT 的写法', depth: 'master' },
      { topic: '逻辑执行顺序', depth: 'master', note: '能用它解释“WHERE 里为什么不能用别名”' },
      { topic: '用 IS NULL 判断空值', depth: 'master' },
      { topic: 'AND 与 OR 的优先级', depth: 'understand', note: '下一课会专门展开' },
      { topic: '各数据库的分页写法差异', depth: 'lookup', note: 'LIMIT / OFFSET 与 FETCH FIRST，用时查本课的对照表' },
      { topic: '把口头需求翻译成第一版查询', depth: 'delegate', note: '让 AI 写完后，先数一数结果行数、抽两行人工核对，再交给别人' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'sql-relational-model', relation: '查询的对象是表；先知道表里一行代表什么，才知道结果的每一行是什么意思' },
        { lessonId: 'sql-practice-env', relation: '在练习环境里加载好示例数据，才能运行本课的查询' },
      ],
      usedIn: [
        { scenario: 'WHERE 中更多的筛选写法：IN、BETWEEN、LIKE', lessonId: 'sql-where-operators' },
        { scenario: '分组统计之前，先用 WHERE 过滤掉不该参与统计的行', lessonId: 'sql-group-by' },
        { scenario: '阶段综合实战：筛选并排序出需要补货的商品清单', caseId: 'sql-case-restock-list' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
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
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
            lineNotes: [
              { line: 1, why: '只取需要的三列，结果更清楚，传输的数据也更少。', ifRemoved: '语句没有了 SELECT 关键字，执行时报语法错误。' },
              {
                line: 2,
                why: '指明数据来自 orders 表。逻辑上它最先执行，后面的每一步都在这张表的行上进行。',
                ifRemoved: 'SQLite 报 no such column: id：数据库不知道这些列来自哪张表。',
              },
              {
                line: 3,
                endLine: 4,
                why: '两个条件用 AND 连接，“已支付”与“金额不低于 100”同时满足的行才保留；字符串值用单引号括起来。',
                ifRemoved: '7 号订单（深圳 150 元，已退款）也会进入前 3 名，结果变成 4、5、7 号订单。',
              },
              {
                line: 5,
                why: '按金额从高到低排序；DESC 表示降序，省略时默认升序。',
                ifRemoved: '还是这 3 行，但不再按金额排列（SQLite 这里按 1、4、5 号返回）；数据一多，LIMIT 取到的就不一定是金额最高的几笔。',
              },
              {
                line: 6,
                why: '排好序之后只取前 3 行。LIMIT 是最后执行的一步。',
                ifRemoved: '示例数据里恰好只有 3 笔订单符合条件，结果看不出变化；在真实的大表里会返回全部符合条件的订单。',
              },
            ],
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
            sqlRun: {
              dataset: 'orders',
              mode: 'other-database',
              databases: ['postgresql'],
            },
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
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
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
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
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
            sqlRun: {
              dataset: 'orders',
              mode: 'other-database',
              databases: ['sqlserver', 'postgresql'],
            },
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
    caseIds: ['sql-case-restock-list'],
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
    aiGuidance: {
      specPrompt:
        '请基于 orders 表（列：id 主键, city, amount, status）编写单表查询 SQL：1) 显式列出所需字段，禁止 SELECT *；2) 空值判断统一使用 IS NULL / IS NOT NULL；3) 分页查询必须在 ORDER BY 末尾追加唯一主键 id 作为平局决胜排序键，保证翻页无重复无漏行。',
      commonAiTraps: [
        'AI 常在 WHERE 子句里直接引用 SELECT 中刚定义的列别名，在 PostgreSQL 与 MySQL 中当场报错',
        'AI 常写出 ORDER BY created_at DESC LIMIT 10 OFFSET 20 却不加主键兜底，同一秒内有多笔订单时翻页会随机漏单或重单',
      ],
      reviewChecklist: [
        '确认没有无脑 SELECT *，只取下游真正消费的列',
        '确认 WHERE 中不存在 column = NULL 或 != NULL，且未引用 SELECT 别名',
        '确认带 LIMIT / OFFSET 的查询包含唯一键（如 id）作为最终排序兜底',
      ],
    },
    debugChallenge: {
      title: '找出这条分页取数 SQL 在同金额订单翻页时漏单与空值失效的两处暗坑',
      language: 'sql',
      buggyCode: code`
        SELECT id, city, amount
        FROM orders
        WHERE status != NULL
        ORDER BY amount DESC
        LIMIT 2 OFFSET 2;
      `,
      hint: '1) status != NULL 的求值结果永远是什么？2) 当多笔订单金额相等时，仅按 amount 排序第 1 页和第 2 页的边界顺序确定吗？',
      fixedCode: code`
        SELECT id, city, amount
        FROM orders
        WHERE status IS NOT NULL
        ORDER BY amount DESC, id ASC
        LIMIT 2 OFFSET 2;
      `,
      explanation:
        '第一处：在 SQL 三值逻辑中 status != NULL 永远求值为 UNKNOWN，导致整条查询返回 0 行，必须写成 status IS NOT NULL；第二处：amount 并非唯一列，不追加唯一主键 id ASC 作为次级排序键时，翻页顺序未定义，极易出现第一页看过的行在第二页再次出现。',
    },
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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: 'WHERE 条件像网购的筛选面板：“城市”勾选北京和深圳（IN），“价格”拖到 100 到 200（BETWEEN），“名称”里搜“键盘”（LIKE）。面板上的条件默认要同时满足；想表达“这个或那个”时，就得自己加括号说清楚。',
      definition: 'IN 判断值是否在列表中，BETWEEN 判断是否落在闭区间内，LIKE 做模式匹配。逻辑运算的优先级是 NOT 高于 AND 高于 OR；涉及 NULL 的比较结果为 UNKNOWN，WHERE 只保留结果为 TRUE 的行。',
    },
    keyTerms: ['sql-term-precedence', 'sql-term-three-valued', 'sql-term-wildcard'],
    depthGuide: [
      { topic: 'AND 与 OR 混用时一律加括号', depth: 'master' },
      { topic: 'IN、BETWEEN 的写法与边界', depth: 'master', note: 'BETWEEN 包含两端的值' },
      { topic: '时间范围写成“>= 开始 AND < 结束”', depth: 'master' },
      { topic: 'NOT IN 遇到 NULL 时查不到任何行的原因', depth: 'understand' },
      { topic: 'LIKE 的转义写法与各数据库的大小写规则', depth: 'lookup' },
      { topic: '把很长的筛选条件改写整齐', depth: 'delegate', note: '让 AI 改写后，对比改写前后的结果行数是否一致' },
    ],
    connections: {
      buildsOn: [{ lessonId: 'sql-select-basics', relation: '本课扩展的是上一课 WHERE 子句里能写的条件' }],
      usedIn: [
        { scenario: 'CASE WHEN 后面的条件与 WHERE 条件写法完全一样', lessonId: 'sql-case-when' },
        { scenario: 'LEFT JOIN 时，对右表的条件写在 ON 还是 WHERE 会得到不同的结果', lessonId: 'sql-left-join' },
        { scenario: '阶段综合实战：按品类和库存条件筛选出要补货的商品', caseId: 'sql-case-restock-list' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['WHERE', 'IN', 'BETWEEN', 'LIKE', 'AND', 'OR'],
    prerequisites: ['sql-select-basics'],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-where-operators.md',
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
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
            lineNotes: [
              {
                line: 1,
                endLine: 2,
                why: '从 orders 表中取出编号、城市和金额三列。',
                ifRemoved: '语句只剩 WHERE 和 ORDER BY，执行时报语法错误。',
              },
              {
                line: 3,
                why: 'IN 判断城市是否在列表中，等价于 city = \'北京\' OR city = \'深圳\'，但不用担心 OR 的优先级问题。',
                ifRemoved: '第 4 行的 AND 前面没有了 WHERE，执行时报语法错误；如果把 AND 改成 WHERE，上海 120 元的订单也会出现在结果里。',
              },
              {
                line: 4,
                why: 'BETWEEN 包含两端，等价于 amount >= 100 AND amount <= 200。',
                ifRemoved: '北京 85.50 元和深圳 230 元的订单也会被查出来，结果从 2 行变成 4 行。',
              },
              { line: 5, why: '按编号排序，让结果顺序固定，方便核对。', ifRemoved: '结果的行顺序不再有保证，每次运行都可能不同。' },
            ],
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
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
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
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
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
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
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
    caseIds: ['sql-case-restock-list'],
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
    aiGuidance: {
      specPrompt:
        '请编写多条件筛选的 SQL WHERE 子句：1) 凡是 AND 与 OR 同时出现，必须显式使用圆括号括清结合顺序（同列多值匹配优先合并为 IN）；2) 时间戳与日期时间区间过滤一律使用左闭右开 [start, next_period_start)，禁止对时间戳列使用 BETWEEN；3) 排除子查询结果集合时统一使用 NOT EXISTS，禁止对可能含 NULL 的列使用 NOT IN。',
      commonAiTraps: [
        'AI 常生成 WHERE col NOT IN (SELECT nullable_col FROM ...) 导致子查询中一旦出现单条 NULL 就全表返回 0 行',
        'AI 极常对 DATETIME / TIMESTAMPTZ 列生成 BETWEEN \'2026-12-01\' AND \'2026-12-31\'，漏掉月末最后一天全天 24 小时的业务数据',
      ],
      reviewChecklist: [
        '检查所有 AND / OR 混用处是否已加显式圆括号',
        '检查所有时间区间过滤是否采用 >= 起点 AND < 下周期起点的左闭右开写法',
        '检查是否存在 NOT IN (子查询)，如有则确认已改为 NOT EXISTS 或显式剔除了 NULL',
      ],
    },
    debugChallenge: {
      title: '找出这条“排除已绑定推荐人的老客、筛选 11 月上海或北京订单”查询的三处条件暗坑',
      language: 'sql',
      buggyCode: code`
        -- shop 库中 customers.referrer_id 存在 NULL；order_date 假设升级为带时分秒时间戳
        SELECT o.id, c.city, o.order_date
        FROM orders AS o
        JOIN customers AS c ON c.id = o.customer_id
        WHERE c.city = '上海' OR c.city = '北京'
          AND o.order_date BETWEEN '2026-11-01' AND '2026-11-30'
          AND c.id NOT IN (SELECT referrer_id FROM customers);
      `,
      hint: '1) NOT IN 子查询里的 referrer_id 有 NULL，结果会剩几行？2) OR 前面的上海客户受后面日期条件约束吗？3) BETWEEN 能覆盖 11 月 30 日白天吗？',
      fixedCode: code`
        SELECT o.id, c.city, o.order_date
        FROM orders AS o
        JOIN customers AS c ON c.id = o.customer_id
        WHERE c.city IN ('上海', '北京')
          AND o.order_date >= '2026-11-01'
          AND o.order_date <  '2026-12-01'
          AND NOT EXISTS (
              SELECT 1 FROM customers AS sub WHERE sub.referrer_id = c.id
          )
        ORDER BY o.id;
      `,
      explanation:
        '原查询踩中了 WHERE 子句三大经典地雷：1) customers.referrer_id 含 NULL，导致 NOT IN 子查询恒为 UNKNOWN 直接返回 0 行（改用 NOT EXISTS 彻底免疫 NULL）；2) c.city = \'上海\' OR ... 未加括号导致上海所有月份、所有人的订单全部越过后续 AND 条件；3) 时间范围改用左闭右开 [\'2026-11-01\', \'2026-12-01\') 才不会漏掉 11 月最后一天的数据。',
    },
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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: 'CASE WHEN 像快递分拣口：包裹从上往下经过一排检查点，“是大件吗？”“是易碎品吗？”，在第一个答“是”的口子分出去；所有检查点都不符合的，走最后的默认口。',
      definition: 'CASE 表达式按条件返回不同的值：从上到下判断 WHEN，返回第一个为真的 THEN；都不满足时返回 ELSE，没有写 ELSE 则返回 NULL。它可以写在 SELECT、ORDER BY 和聚合函数里。',
    },
    keyTerms: ['sql-term-case', 'sql-term-alias', 'sql-term-null'],
    depthGuide: [
      { topic: '搜索型 CASE WHEN 的写法', depth: 'master' },
      { topic: '分档时条件从严到宽排列，并且写上 ELSE', depth: 'master' },
      { topic: '简单型 CASE 与搜索型的区别', depth: 'understand' },
      { topic: '在 ORDER BY 中用 CASE 自定义排序', depth: 'understand' },
      { topic: '各数据库的 IF()、IIF() 等简写函数', depth: 'lookup', note: '跨数据库时统一用 CASE 最稳妥' },
      { topic: '把一长串业务规则翻译成 CASE 分支', depth: 'delegate', note: '让 AI 翻译后，为每个分支各造一条边界数据，检查分档结果' },
    ],
    connections: {
      buildsOn: [{ lessonId: 'sql-where-operators', relation: 'WHEN 后面的条件和 WHERE 条件写法相同，也遵守 AND / OR 的优先级' }],
      usedIn: [
        { scenario: '把 CASE 放进 SUM、COUNT 里，一条查询同时算出多个口径', lessonId: 'sql-conditional-aggregation' },
        { scenario: '按分档结果分组，统计大额、中额、小额订单各有多少', lessonId: 'sql-group-by' },
        { scenario: '阶段综合实战：给商品标上“缺货 / 紧急 / 偏低”的补货紧急程度', caseId: 'sql-case-restock-list' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 25,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['CASE', '条件表达式', '分档', '自定义排序'],
    prerequisites: ['sql-where-operators'],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-case-when.md',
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
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
            lineNotes: [
              { line: 1, why: 'SELECT 开始列出要输出的列，先取订单编号。', ifRemoved: '语句没有了 SELECT 关键字，执行时报语法错误。' },
              { line: 2, why: '同时输出原始金额，方便核对分档是否正确。', ifRemoved: '结果只剩编号和档位，无法核对分档对不对。' },
              {
                line: 3,
                why: 'CASE 开始一个条件表达式，整个 CASE … END 计算出一个值，作为结果中的一列。',
                ifRemoved: 'WHEN 失去所属的 CASE，执行时报语法错误。',
              },
              { line: 4, why: '从上往下判断，最严格的条件放在最前面：先判断是否达到 200。', ifRemoved: '230 元的订单会命中下一行，被归为“中额”。' },
              {
                line: 5,
                why: '走到这里说明金额已经小于 200，所以只需要写 >= 100。',
                ifRemoved: '120、199、150 元的订单都落到 ELSE，被归为“小额”。',
              },
              { line: 6, why: '兜底分档：前面的条件都不满足时返回“小额”。', ifRemoved: '2、3、6 号订单的档位变成 NULL。' },
              {
                line: 7,
                why: 'END 结束 CASE；AS 给这一列起名 amount_level，显示在结果的表头。',
                ifRemoved: 'CASE 没有结束，执行时报语法错误。',
              },
              { line: 8, why: '数据来自 orders 表。', ifRemoved: 'SQLite 报 no such column: id：数据库不知道这些列来自哪张表。' },
              { line: 9, why: '按编号排序，让结果顺序固定。', ifRemoved: '结果的行顺序不再有保证。' },
            ],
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
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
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
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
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
      {
        id: 'sql-case-order-trap',
        title: '分档顺序写反导致大额单消失',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '先写宽泛阈值 >= 100',
            kind: 'bad',
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
            language: 'sql',
            code: code`
              SELECT id,
                     amount,
                     CASE
                         WHEN amount >= 100 THEN '中额'
                         WHEN amount >= 200 THEN '大额'
                         ELSE '小额'
                     END AS tier
              FROM orders
              WHERE id IN (1, 4)
              ORDER BY id;
            `,
            explanation: '230.00 的 4 号订单在第一条 WHEN amount >= 100 就已经为真并提前返回了“中额”，第二条 >= 200 永远不会被执行。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'amount', 'tier'],
                rows: [
                  [1, '120.00', '中额'],
                  [4, '230.00', '中额'],
                ],
              },
            },
          },
          {
            id: 'good',
            label: '按阈值从严到宽排列',
            kind: 'good',
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
            language: 'sql',
            code: code`
              SELECT id,
                     amount,
                     CASE
                         WHEN amount >= 200 THEN '大额'
                         WHEN amount >= 100 THEN '中额'
                         ELSE '小额'
                     END AS tier
              FROM orders
              WHERE id IN (1, 4)
              ORDER BY id;
            `,
            explanation: '先把 >= 200 的大额单筛出，落到第二条分支的天然满足 100 <= amount < 200，逻辑严密且无死分支。',
            preset: {
              status: 'success',
              table: {
                columns: ['id', 'amount', 'tier'],
                rows: [
                  [1, '120.00', '中额'],
                  [4, '230.00', '大额'],
                ],
              },
            },
          },
        ],
        tags: ['CASE', '短路求值'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-case', focus: '完整观看' }],
    references: [
      { resourceId: 'res-pg-docs', focus: '9.18 节 Conditional Expressions › CASE' },
      { resourceId: 'res-mode-sql', focus: 'SQL CASE 一课' },
    ],
    caseIds: ['sql-case-restock-list'],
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
    aiGuidance: {
      specPrompt:
        '请使用标准 SQL 搜索型 CASE WHEN ... END 编写分档或条件标签查询：1) 禁止使用 MySQL 专属的 IF() 或 Oracle DECODE()，确保 PostgreSQL / MySQL / SQLite 三端通用；2) 阶梯区间阈值必须从最严格到最宽松单调排列，并显式写出 ELSE 兜底分支；3) 空值分支必须写 WHEN col IS NULL 而非简单型 CASE col WHEN NULL；4) 同一 CASE 所有分支返回相同数据类型。',
      commonAiTraps: [
        'AI 常在未声明数据库方言时随手写出 IF(amount >= 100, \'达标\', \'未达标\')，放到 PostgreSQL 上直接报 function if(...) does not exist',
        'AI 常写 COUNT(CASE WHEN status = \'paid\' THEN 1 ELSE 0 END) 误以为能统计已支付单数，实际上 COUNT 也会把 ELSE 0 算作非空值，结果等于全表总行数！',
      ],
      reviewChecklist: [
        '核对区间阶梯 WHEN 的上下顺序不会提前截胡更严格的条件',
        '核对每个分档 CASE 都有显式 ELSE，且各分支返回类型一致',
        '核对若在 COUNT 内嵌 CASE 做条件计数，绝不能写 ELSE 0（应省略 ELSE 或改用 SUM）',
      ],
    },
    debugChallenge: {
      title: '找出这条用 CASE 统计已支付订单数并识别无推荐人客户的 SQL 里的两处经典暗坑',
      language: 'sql',
      buggyCode: code`
        SELECT c.name,
               CASE c.referrer_id
                   WHEN NULL THEN '自然注册'
                   ELSE '老客推荐'
               END AS channel,
               COUNT(CASE WHEN o.status = 'paid' THEN 1 ELSE 0 END) AS paid_cnt
        FROM customers AS c
        LEFT JOIN orders AS o ON o.customer_id = c.id
        GROUP BY c.id, c.name
        ORDER BY c.id;
      `,
      hint: '1) 简单型 CASE c.referrer_id WHEN NULL 会命中 referrer_id 为空的张三和孙七吗？2) COUNT(0) 算不算 1 个非空值？',
      fixedCode: code`
        SELECT c.name,
               CASE
                   WHEN c.referrer_id IS NULL THEN '自然注册'
                   ELSE '老客推荐'
               END AS channel,
               COUNT(CASE WHEN o.status = 'paid' THEN 1 END) AS paid_cnt
        FROM customers AS c
        LEFT JOIN orders AS o ON o.customer_id = c.id
        GROUP BY c.id, c.name
        ORDER BY c.id;
      `,
      explanation:
        '第一处：简单型 CASE c.referrer_id WHEN NULL 等价于 c.referrer_id = NULL（恒为 UNKNOWN），导致自然注册的张三和孙七也全被误判进 ELSE 成了“老客推荐”，必须改用搜索型 WHEN c.referrer_id IS NULL；第二处：COUNT 统计一切非 NULL 值，0 也是非 NULL，写 ELSE 0 会把取消单、退款单甚至孙七左连接补出的空行全部算成 1 单！去掉 ELSE 0（让未命中分支默认返回 NULL）或外层换用 SUM 才正确。',
    },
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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '内置函数像流水线上的加工机器：每个零件从左边进去，加工好从右边出来，一进一出。不同数据库的机器大同小异，但个别型号（日期、拼接）的按钮位置完全不同，换一家工厂要先看说明书。',
      definition: '内置函数逐行加工数据：字符串函数（UPPER、LENGTH、SUBSTR、REPLACE、拼接）、数值函数（ROUND、CEIL、FLOOR、ABS）、日期函数、空值函数（COALESCE、NULLIF）与类型转换 CAST。数值与空值函数基本通用，字符串拼接与日期函数的方言差异最大。',
    },
    keyTerms: ['sql-term-function', 'sql-term-coalesce', 'sql-term-dialect', 'sql-term-cast'],
    depthGuide: [
      { topic: 'COALESCE 兜底、NULLIF 避免除以零', depth: 'master' },
      { topic: 'ROUND 放在计算的最后一步，整数相除先乘以 1.0', depth: 'master' },
      { topic: '写日期 SQL 前先确认目标数据库', depth: 'master' },
      { topic: '在 WHERE 中对列使用函数会让索引失效', depth: 'understand' },
      { topic: '各数据库的日期、字符串函数清单', depth: 'lookup', note: '用时查本节对照表与官方文档' },
      { topic: '把日期计算翻译成另一种数据库的写法', depth: 'delegate', note: '让 AI 翻译后，用跨月、跨年的日期手算验证' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'sql-case-when', relation: '函数和 CASE 一样，都是在 SELECT 中逐行加工' },
        { lessonId: 'sql-data-types', relation: '整数除法、日期文本等问题都源于类型' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：用 ROUND 与小数除法计算可售天数', caseId: 'sql-case-restock-list' },
        { scenario: '聚合函数把多行汇总成一个值', lessonId: 'sql-aggregate-functions' },
        { scenario: '按函数加工后的值（如月份）分组统计', lessonId: 'sql-group-by' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['字符串函数', 'ROUND', '日期函数', 'COALESCE', 'NULLIF', '方言'],
    prerequisites: ['sql-case-when', 'sql-data-types'],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-builtin-functions.md',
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
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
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
            sqlRun: {
              dataset: 'orders',
              mode: 'other-database',
              databases: ['mysql'],
            },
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
            sqlRun: {
              dataset: 'empty',
              mode: 'other-database',
              databases: ['postgresql'],
            },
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
            sqlRun: {
              dataset: 'empty',
              mode: 'other-database',
              databases: ['mysql'],
            },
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
            sqlRun: {
              dataset: 'empty',
              mode: 'runnable',
            },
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
            sqlRun: {
              dataset: 'orders',
              mode: 'runnable',
            },
            lineNotes: [
              { line: 1, why: '输出订单编号。', ifRemoved: '语句失去 SELECT 关键字，报语法错误。' },
              {
                line: 2,
                why: 'NULLIF：状态等于 paid 时返回 NULL，否则原样返回，于是只有异常状态留了下来。',
                ifRemoved: '结果少了 abnormal_status 列，其余不变。',
              },
              {
                line: 3,
                why: '在 NULLIF 外面套一层 COALESCE，把 NULL 换成“正常”，得到一个人能直接读懂的标签。',
                ifRemoved: '第 2 行末尾多出一个逗号，紧接着就是 FROM，报语法错误。',
              },
              { line: 4, why: '数据来自 orders 表。', ifRemoved: 'SQLite 报 no such column: id：数据库不知道这些列来自哪张表。' },
              { line: 5, why: '只看 2、3、7 三笔订单：一笔正常、一笔已取消、一笔已退款。', ifRemoved: '7 笔订单全部输出，其中 5 笔的标签是“正常”。' },
              { line: 6, why: '按编号排序，让结果顺序固定。', ifRemoved: '结果的行顺序不再有保证。' },
            ],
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
    aiGuidance: {
      specPrompt: '目标数据库是 PostgreSQL 17。请写一条查询：输出每笔订单的编号、城市、会员价（金额乘以 0.88 后保留一位小数）、订单编码（城市 || \'-\' || 编号），以及订单日期所在月份的第一天。要求：只用 PostgreSQL 支持的函数；比率计算若出现除法，分母用 NULLIF(分母, 0) 保护；最后说明这条 SQL 换到 MySQL 8 需要修改哪几处。',
      commonAiTraps: [
        'AI 在 MySQL 中用 || 拼接字符串，结果变成 0 且不报错；或在 PostgreSQL 中写出 MySQL 的 DATE_FORMAT',
        'AI 计算比率时直接整数相除，PostgreSQL 与 SQLite 中得到 0',
      ],
      reviewChecklist: ['确认每个日期、字符串函数都属于目标数据库', '检查除法是否会遇到整数除法和分母为 0', 'WHERE 中是否对列套了函数，能否改写成对常量计算'],
    },
    debugChallenge: {
      title: '为什么算出来的“已支付订单占比”是 0',
      language: 'sql',
      buggyCode: code`
        SELECT (SELECT COUNT(*) FROM orders WHERE status = 'paid')
               / (SELECT COUNT(*) FROM orders) AS paid_rate;
      `,
      hint: '两个 COUNT(*) 的结果都是整数。在 SQLite 和 PostgreSQL 中，5 / 7 等于多少？',
      fixedCode: code`
        SELECT ROUND((SELECT COUNT(*) FROM orders WHERE status = 'paid') * 1.0
                     / (SELECT COUNT(*) FROM orders), 2) AS paid_rate;
      `,
      explanation:
        '两个整数相除，SQLite 和 PostgreSQL 执行的是整数除法，5 / 7 的小数部分被直接丢掉，结果是 0；MySQL 中却是 0.7143，同一条 SQL 在不同数据库得到不同结果。先乘以 1.0 把其中一个数变成小数，再用 ROUND 保留两位，结果是 0.71。',
    },
    checklist: [
      { id: 'concat-dialect', text: '能在三种数据库中写出字符串拼接' },
      { id: 'date-math', text: '能在自己常用的数据库中完成日期加减与相差天数计算' },
      { id: 'null-functions', text: '能用 COALESCE 给空值兜底，用 NULLIF 避免除以零' },
    ],
  },
];

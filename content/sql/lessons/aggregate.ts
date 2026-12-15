import { code, type ILesson } from '@/types';

/** 本模块与单表查询模块共用 orders 示例数据（见 datasets.ts 的 ORDERS_SAMPLE_SQL）。 */
export const aggregateLessons: ILesson[] = [
  {
    id: 'sql-aggregate-functions',
    slug: 'aggregate-functions',
    subjectId: 'sql',
    moduleId: 'sql-mod-aggregate',
    order: 1,
    title: '聚合函数：COUNT、SUM、AVG、MIN、MAX',
    summary: '聚合函数把多行数据汇总为一个值。重点掌握 COUNT 的三种写法，以及聚合函数遇到 NULL 和空结果集时的行为。',
    keyTakeaway: '除 COUNT(*) 外，聚合函数都会忽略 NULL；对空结果集求 SUM 得到的是 NULL 而不是 0，需要用 COALESCE 兜底。',
    plainIntro: {
      analogy: '聚合函数像店长打烊后盘账：不用把几百张小票一张张念出来，直接报出“今天一共几单（COUNT）、总营收多少（SUM）、均价多少（AVG）、最高最低各多少（MAX/MIN）”。但要留心：没填评分的小票不会被算进平均分的分母里。',
      definition: '把多行数据压缩为单个汇总值的五类标准函数：COUNT(*)、COUNT(列)、COUNT(DISTINCT 列)、SUM、AVG、MIN、MAX。除 COUNT(*) 外均自动忽略 NULL，且空结果集上 SUM/AVG 返回 NULL。',
    },
    keyTerms: ['sql-term-aggregate', 'sql-term-null', 'sql-term-grain', 'sql-term-alias'],
    depthGuide: [
      { topic: 'COUNT(*)、COUNT(列) 与 COUNT(DISTINCT 列) 的本质区别', depth: 'master', note: '分别统计总行数、非空行数、去重非空值个数' },
      { topic: 'AVG 跳过 NULL 与空结果集 SUM 返回 NULL（需 COALESCE(..., 0) 兜底）', depth: 'master', note: '业务口径里“未评分算跳过还是算 0 分”决定公式完全不同' },
      { topic: '单表整体聚合与表粒度（一行代表什么）的关系', depth: 'understand', note: '先确认订单表是一行一单还是一行一商品，再下笔写 COUNT/SUM' },
      { topic: 'STRING_AGG / GROUP_CONCAT 与统计类聚合函数（STDDEV、PERCENTILE）', depth: 'lookup', note: '做文本拼接汇总或分位数统计时按目标数据库查阅' },
      { topic: '把一段多指标 KPI 需求翻译成单次扫描汇总查询', depth: 'delegate', note: '让 AI 写出聚合 SQL 后，专门造一组含 NULL 与 0 行命中的样例核对边界结果' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'sql-select-basics', relation: '聚合依然先执行 FROM 和 WHERE 过滤，再把留下的行汇总成结果' },
        { lessonId: 'sql-builtin-functions', relation: '常配合 COALESCE 给空聚合兜底、ROUND 保留两位小数' },
      ],
      usedIn: [
        { scenario: '下一课配合 GROUP BY 按城市、品类分别汇总，再用 HAVING 筛选组', lessonId: 'sql-group-by' },
        { scenario: '配合 CASE WHEN 写出一条查询同时输出多个业务口径的条件聚合', lessonId: 'sql-conditional-aggregation' },
        { scenario: '阶段综合实战：汇总每个城市的订单数、总营收与客单价', caseId: 'sql-case-city-sales' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 25,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['聚合函数', 'COUNT', 'SUM', 'AVG', 'NULL'],
    prerequisites: ['sql-select-basics'],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-aggregate-functions.md',
    codeSnippets: [
      {
        id: 'sql-agg-overview',
        title: '已支付订单的整体指标',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'paid_overview.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT COUNT(*)              AS order_count,
                     COUNT(DISTINCT city)  AS city_count,
                     SUM(amount)           AS total_amount,
                     ROUND(AVG(amount), 2) AS avg_amount,
                     MIN(amount)           AS min_amount,
                     MAX(amount)           AS max_amount
              FROM orders
              WHERE status = 'paid';
            `,
            explanation: '没有 GROUP BY 时，整个结果集就是一组，聚合后只返回一行。5 笔已支付订单分布在 4 个城市（北京有 2 笔）。',
            preset: {
              status: 'success',
              table: {
                columns: ['order_count', 'city_count', 'total_amount', 'avg_amount', 'min_amount', 'max_amount'],
                rows: [[5, 4, '734.40', '146.88', '85.50', '230.00']],
              },
            },
          },
        ],
        tags: ['COUNT DISTINCT', 'AVG'],
      },
      {
        id: 'sql-agg-null',
        title: '聚合函数如何对待 NULL',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'survey.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              CREATE TABLE survey (user_id INTEGER, score INTEGER);
              INSERT INTO survey (user_id, score) VALUES (1, 5), (2, NULL), (3, 3), (4, NULL);

              SELECT COUNT(*)                               AS all_rows,
                     COUNT(score)                           AS answered,
                     ROUND(AVG(score), 2)                   AS avg_answered,
                     ROUND(SUM(score) * 1.0 / COUNT(*), 2)  AS avg_all_users
              FROM survey;
            `,
            explanation: 'COUNT(score) 与 AVG(score) 都跳过了两个未作答的 NULL，所以平均分是 (5 + 3) / 2 = 4；如果业务上要把未作答视为 0 分，就得自己用总分除以总人数。',
            preset: {
              status: 'success',
              table: {
                columns: ['all_rows', 'answered', 'avg_answered', 'avg_all_users'],
                rows: [[4, 2, '4.00', '2.00']],
              },
            },
          },
        ],
        tags: ['NULL', 'COUNT'],
      },
      {
        id: 'sql-agg-empty',
        title: '空结果集上的聚合',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'empty_set.sql',
            kind: 'neutral',
            lineNotes: [
              { line: 1, why: 'COUNT(*) 对空结果集返回整数 0，不会返回 NULL。', ifRemoved: '失去 SELECT 关键字导致语句直接报语法错误。' },
              { line: 2, why: '没有一行满足条件时，SUM(amount) 返回 NULL 而不是 0，直接拿去算加减会把整条公式传染成 NULL。', ifRemoved: '看不到未兜底时 SUM 返回 NULL 的真实表现。' },
              { line: 3, why: '用 COALESCE(SUM(amount), 0) 把空结果集的 NULL 稳定转换成 0，报表和下游程序才能放心运算。', ifRemoved: '缺少空结果集的标准兜底写法。' },
              { line: 4, why: '指定统计的数据来源为 orders 表。', ifRemoved: '数据库找不到 amount 与 city 列，执行报错。' },
              { line: 5, why: '示例表中没有广州订单，用来故意构造 0 行命中的空结果集场景。', ifRemoved: '会汇总全部 7 笔订单，演示不出空结果集与 NULL 的区别。' },
            ],
            language: 'sql',
            code: code`
              SELECT COUNT(*)                 AS order_count,
                     SUM(amount)              AS total_amount,
                     COALESCE(SUM(amount), 0) AS total_or_zero
              FROM orders
              WHERE city = '广州';
            `,
            explanation: '没有任何行满足条件时，COUNT 返回 0，SUM 却返回 NULL。报表和程序里直接拿 NULL 做加法会把结果也变成 NULL，所以要用 COALESCE 转为 0。',
            preset: {
              status: 'success',
              table: { columns: ['order_count', 'total_amount', 'total_or_zero'], rows: [[0, null, 0]] },
            },
          },
        ],
        tags: ['SUM', 'COALESCE'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-heima-mysql', focus: '基础篇 DQL 聚合函数' }],
    references: [
      { resourceId: 'res-sqlbolt', focus: 'SQL Lesson 10：Queries with aggregates (Pt. 1)' },
      { resourceId: 'res-pg-docs', focus: '9.21 节 Aggregate Functions' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '把 SUM 的 NULL 结果直接参与计算',
        description: '某天没有订单时 SUM(amount) 返回 NULL，“本日销售额 + 昨日销售额”的结果也随之变成 NULL。',
        fix: '对可能为空的聚合结果使用 COALESCE(SUM(amount), 0)。',
      },
      {
        title: '用 AVG 计算包含缺失值的平均数',
        description: 'AVG 会跳过 NULL，算出的是“有值的行”的平均数；如果缺失值在业务上应视为 0，结果就偏高。',
        fix: '先明确统计口径：需要把缺失视为 0 时写 AVG(COALESCE(score, 0))，或用 SUM / COUNT(*) 计算。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请编写统计订单核心 KPI（订单数、去重城市数、总金额、平均客单价、最大最小金额）的 SQL 聚合查询：1) 显式区分 COUNT(*)、COUNT(列) 与 COUNT(DISTINCT 列)；2) 所有 SUM / AVG 均考虑无匹配行返回 NULL 的场景，必要时用 COALESCE(..., 0) 兜底；3) 若字段存在 NULL，明确注释平均值是“仅统计非空行”还是“缺失按 0 计入分母”。',
      commonAiTraps: [
        'AI 写当日销售额汇总时直接写 SUM(amount) 而不加 COALESCE，导致零成交日期返回 NULL 并在下游计算同比/环比时整个报表变空',
        'AI 常忽略 AVG(col) 自动跳过 NULL 的特性，把“未评分用户的 0 分”排除出分母导致平均分虚高',
      ],
      reviewChecklist: [
        '确认涉及求和的指标在可能返回 0 行时已包上 COALESCE(SUM(...), 0)',
        '确认 AVG(col) 与业务口径一致：明确缺失值该忽略还是用 COALESCE(col, 0) 计入分母',
        '确认 COUNT(*) 与 COUNT(DISTINCT pk) 口径清晰，尤其在关联表后没有重复计数',
      ],
    },
    debugChallenge: {
      title: '找出这条“统计全体受访者平均满意度与广州总营收”查询里的两处 NULL 口径错误',
      language: 'sql',
      buggyCode: code`
        -- 业务口径：广州无订单时总营收应显示 0.00，且与 100 元保底补贴相加；
        -- 退款订单 amount 保留原值，我们只想统计广州已支付单的应收合计
        SELECT COUNT(amount)         AS paid_cnt,
               SUM(amount) + 100     AS revenue_with_subsidy
        FROM orders
        WHERE city = '广州' AND status = 'paid';
      `,
      hint: '广州在 orders 表中没有任何订单：SUM(amount) 返回什么？NULL + 100 等于 100 还是 NULL？',
      fixedCode: code`
        SELECT COUNT(*)                         AS paid_cnt,
               COALESCE(SUM(amount), 0) + 100   AS revenue_with_subsidy
        FROM orders
        WHERE city = '广州' AND status = 'paid';
      `,
      explanation:
        'WHERE 过滤后结果为 0 行时，SUM(amount) 返回 NULL 而不是 0；NULL + 100 根据空值传染规则依然得到 NULL，连 100 元保底补贴一起消失！必须先用 COALESCE(SUM(amount), 0) 转为 0 再相加，且统计订单笔数用 COUNT(*) 更直接表达“按行计数”。',
    },
    checklist: [
      { id: 'count-forms', text: '能说清 COUNT(*)、COUNT(列) 与 COUNT(DISTINCT 列) 的区别' },
      { id: 'agg-null', text: '知道聚合函数会忽略 NULL，以及空结果集上 SUM 返回 NULL' },
    ],
  },
  {
    id: 'sql-group-by',
    slug: 'group-by',
    subjectId: 'sql',
    moduleId: 'sql-mod-aggregate',
    order: 2,
    title: 'GROUP BY 与 HAVING：分组统计',
    summary: '用 COUNT、SUM、AVG 等聚合函数配合 GROUP BY 按维度汇总，再用 HAVING 筛选分组结果。',
    keyTakeaway: 'WHERE 在分组前过滤行，HAVING 在分组后过滤组；SELECT 中的非聚合列必须出现在 GROUP BY 里。',
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '把一堆小票按城市分成几摞（GROUP BY），对每一摞数张数、算总额（聚合函数），每一摞写成报表上的一行；最后把总额不够的整摞拿掉（HAVING）。挑小票（WHERE）发生在分摞之前，挑整摞（HAVING）发生在分摞之后。',
      definition: 'GROUP BY 按列的值把行分组，聚合函数对每组分别计算，每组输出一行。WHERE 在分组前过滤行，HAVING 在分组后过滤组；SELECT 中的非聚合列必须出现在 GROUP BY 中。',
    },
    keyTerms: ['sql-term-aggregate', 'sql-term-group-by', 'sql-term-having'],
    depthGuide: [
      { topic: 'GROUP BY 配合 COUNT、SUM 的写法', depth: 'master' },
      { topic: 'WHERE 与 HAVING 的区别', depth: 'master' },
      { topic: 'SELECT 中的非聚合列必须出现在 GROUP BY 中', depth: 'master' },
      { topic: '分组遇到 NULL 时会单独成为一组', depth: 'understand' },
      { topic: '按表达式分组的各库写法', depth: 'lookup', note: '例如按月份分组时，日期函数各数据库不同' },
      { topic: '把报表需求写成分组查询', depth: 'delegate', note: '让 AI 写完后，先不分组算出总计，再和各组之和对账' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'sql-aggregate-functions', relation: '上一课的聚合函数对整张表算出一个数，本课让它对每一组各算一个数' },
        { lessonId: 'sql-select-basics', relation: 'WHERE 依然在分组之前过滤行：执行顺序中 GROUP BY 位于 WHERE 之后' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：按城市出一份销售日报', caseId: 'sql-case-city-sales' },
        { scenario: '连接多张表之后再分组，例如统计各品类的销售额', lessonId: 'sql-inner-join' },
        { scenario: '窗口函数在不合并行的情况下做分组计算', lessonId: 'sql-window-functions' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['GROUP BY', 'HAVING', '聚合函数', 'COUNT', 'SUM', '表粒度'],
    prerequisites: ['sql-aggregate-functions'],
    contentStatus: 'published',
    contentPath: 'sql/articles/sql-group-by.md',
    codeSnippets: [
      {
        id: 'sql-group-city',
        title: '各城市已支付订单汇总',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'city_sales.sql',
            kind: 'neutral',
            lineNotes: [
              {
                line: 1,
                why: '分组列：每个城市输出一行。',
                ifRemoved: '语句没有了 SELECT 关键字，执行时报语法错误；如果只删掉 city，结果还是两行数字，却看不出各是哪座城市。',
              },
              { line: 2, why: 'COUNT(*) 数出每组的行数，也就是每座城市的订单笔数。', ifRemoved: '少了订单数这一列，其余结果不变。' },
              {
                line: 3,
                why: 'SUM 对每组的金额求和，并起名 total_amount，第 8 行按这个别名排序。',
                ifRemoved: '第 2 行末尾多出一个逗号，执行时报语法错误；去掉逗号后，第 8 行又会报 no such column: total_amount。',
              },
              { line: 4, why: '数据来自 orders 表。', ifRemoved: 'SQLite 报 no such column: city：数据库不知道这些列来自哪张表。' },
              {
                line: 5,
                why: '分组之前先过滤行：只有已支付的订单参与统计。',
                ifRemoved: '已取消、已退款的订单也被计入：深圳变成 380 元排到第一，上海（180 元）也会出现在结果里。',
              },
              {
                line: 6,
                why: '按城市把行分成几组，聚合函数对每组分别计算。',
                ifRemoved: 'SQLite 不报错，而是把所有行当成一组，随便挑一个城市名返回一行总计（上海，5 单，734.4 元），这是最危险的静默错误；PostgreSQL 会直接报错。',
              },
              {
                line: 7,
                why: '分组之后过滤组：只保留已支付总额不低于 150 元的城市。',
                ifRemoved: '上海（120 元）和杭州（99.90 元）也会出现在结果里，结果从 2 行变成 4 行。',
              },
              {
                line: 8,
                why: '按别名排序。ORDER BY 在 SELECT 之后执行，所以可以使用 SELECT 中定义的别名。',
                ifRemoved: '结果的行顺序不再有保证。',
              },
            ],
            language: 'sql',
            filename: 'city_sales.sql',
            highlightLines: [5, 6, 7],
            code: code`
              SELECT city,
                     COUNT(*)    AS order_count,
                     SUM(amount) AS total_amount
              FROM orders
              WHERE status = 'paid'
              GROUP BY city
              HAVING SUM(amount) >= 150
              ORDER BY total_amount DESC;
            `,
            explanation: '先由 WHERE 去掉非 paid 的订单，再按城市分组，最后由 HAVING 去掉销售额不足 150 的城市（上海 120.00、杭州 99.90）。',
            preset: {
              status: 'success',
              table: {
                columns: ['city', 'order_count', 'total_amount'],
                rows: [
                  ['北京', 2, '284.50'],
                  ['深圳', 1, '230.00'],
                ],
              },
            },
          },
        ],
        tags: ['GROUP BY', 'HAVING'],
      },
      {
        id: 'sql-where-vs-having',
        title: '筛选聚合结果',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '在 WHERE 中使用聚合',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT city, SUM(amount) AS total_amount
              FROM orders
              WHERE SUM(amount) >= 150
              GROUP BY city;
            `,
            explanation: 'WHERE 执行时还没有分组，自然也算不出每组的 SUM。',
            preset: {
              status: 'error',
              stderr: 'ERROR:  aggregate functions are not allowed in WHERE\nLINE 3: WHERE SUM(amount) >= 150\n              ^',
            },
          },
          {
            id: 'good',
            label: '使用 HAVING',
            kind: 'good',
            language: 'sql',
            code: code`
              SELECT city, SUM(amount) AS total_amount
              FROM orders
              GROUP BY city
              HAVING SUM(amount) >= 150
              ORDER BY total_amount DESC;
            `,
            explanation: '这里没有过滤订单状态，所以已取消、已退款的订单也被计入了，统计口径与上一段不同。',
            preset: {
              status: 'success',
              table: {
                columns: ['city', 'total_amount'],
                rows: [
                  ['深圳', '380.00'],
                  ['北京', '284.50'],
                  ['上海', '180.00'],
                ],
              },
            },
          },
        ],
        tags: ['WHERE', 'HAVING'],
      },
      {
        id: 'sql-group-grain-check',
        title: '分组统计前先做表粒度（Table Grain）与基准总计对账',
        description: '动笔写 GROUP BY 前先花 5 秒确认“这张表一行代表什么（主键是否唯一）”，确保分组后的 COUNT 之和等于有效总单数。',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'grain_precheck.sql',
            kind: 'good',
            language: 'sql',
            filename: 'grain_precheck.sql',
            code: code`
              -- 两个数字相等（7 = 7），证明当前表粒度严格为“一行一笔订单”，可安全直接对 amount 求 SUM
              SELECT COUNT(*)           AS total_rows,
                     COUNT(DISTINCT id) AS distinct_order_ids,
                     SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) AS baseline_paid_gmv
              FROM orders;
            `,
            explanation: '如果 total_rows 大于 distinct_order_ids（例如上游把订单与多条明细拼成了宽表），直接 SUM(amount) 就会翻倍错算！先跑这条粒度快检是数据分析的第一道防错锁。',
            preset: {
              status: 'success',
              table: {
                columns: ['total_rows', 'distinct_order_ids', 'baseline_paid_gmv'],
                rows: [[7, 7, '734.40']],
              },
            },
          },
        ],
        tags: ['表粒度', '对账检查', 'COUNT DISTINCT'],
      },
    ],
    videos: [
      { resourceId: 'res-sql-video-alex-groupby', focus: '完整观看' },
      { resourceId: 'res-sql-video-alex-having', focus: '完整观看，对照本节的 WHERE 与 HAVING 示例' },
      { resourceId: 'res-sql-video-heima-mysql', focus: '基础篇 DQL 分组查询' },
    ],
    references: [{ resourceId: 'res-sqlbolt', focus: 'SQL Lesson 10–11：聚合与分组' }],
    caseIds: ['sql-case-city-sales'],
    pitfalls: [
      {
        title: 'SELECT 了既未分组也未聚合的列',
        description:
          'SELECT city, status, COUNT(*) ... GROUP BY city 中的 status 没有分组也没有聚合：PostgreSQL 直接报错，MySQL 在关闭 ONLY_FULL_GROUP_BY 时会返回组内任意一行的值，结果不可预测。',
        fix: 'SELECT 中的每个非聚合列都写进 GROUP BY，或用聚合函数（如 MAX(status)）明确取值规则。',
      },
      {
        title: '用 COUNT(列) 统计行数',
        description: 'COUNT(column) 不统计该列为 NULL 的行，用它来数“订单数”会少算。',
        fix: '统计行数用 COUNT(*)，统计非空值个数才用 COUNT(列)，去重计数用 COUNT(DISTINCT 列)。',
      },
      {
        title: '未确认表粒度就直接 SUM 汇总',
        description: '在不知道一张表是“每单一行”还是“每件商品明细一行”时直接按城市 SUM(order_amount)，含有多件商品的订单总价会被重复累加。',
        fix: '聚合前先执行 SELECT COUNT(*), COUNT(DISTINCT order_id) 确认表粒度；粒度不一致时先按主键去重或子查询收敛粒度再汇总。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请基于 orders 表编写分组统计 SQL：1) 先说明目标结果的粒度（每行代表哪个维度组合）；2) 行级状态过滤写在 WHERE，聚合指标阈值过滤写在 HAVING；3) SELECT 中所有非聚合列必须完整出现在 GROUP BY 中（兼容 PostgreSQL 与 MySQL ONLY_FULL_GROUP_BY）；4) 附带一条 COUNT(*) vs COUNT(DISTINCT id) 表粒度预检语句。',
      commonAiTraps: [
        'AI 常在 SELECT 里写出未放进 GROUP BY 的非聚合明细列，在 PostgreSQL 或严格模式 MySQL 下直接报错',
        'AI 常把本应在分组前剔除的状态条件（如 status = \'paid\'）塞进 HAVING 或完全遗漏，导致统计口径失真',
      ],
      reviewChecklist: [
        '核对 SELECT 中每一个非聚合列是否都已写入 GROUP BY',
        '核对行级过滤（WHERE）与组级聚合过滤（HAVING）位置无误',
        '核对各分组订单数与金额加总是否等于单表基准值（防粒度膨胀）',
      ],
    },
    debugChallenge: {
      title: '找出这条分组报表 SQL 在 PostgreSQL 中直接报错且混淆过滤时机的两处问题',
      language: 'sql',
      buggyCode: code`
        SELECT city,
               id,
               COUNT(*)    AS order_cnt,
               SUM(amount) AS city_gmv
        FROM orders
        WHERE status = 'paid'
          AND COUNT(*) >= 2
        GROUP BY city;
      `,
      hint: '1) 按城市合并成一行后，这一行里能放哪一笔订单的 id？2) WHERE 执行时分组完成了吗，能调 COUNT(*) 吗？',
      fixedCode: code`
        SELECT city,
               COUNT(*)    AS order_cnt,
               SUM(amount) AS city_gmv
        FROM orders
        WHERE status = 'paid'
        GROUP BY city
        HAVING COUNT(*) >= 2
        ORDER BY city_gmv DESC;
      `,
      explanation:
        '第一处：每个城市有多笔订单，id 既不在 GROUP BY 中也没包聚合函数，语义矛盾且违反标准 SQL；第二处：聚合条件 COUNT(*) >= 2 只能在分组完成后的 HAVING 子句中筛选，写在 WHERE 中会直接报语法错误。',
    },
    checklist: [
      { id: 'where-vs-having', text: '能说清 WHERE 与 HAVING 分别在什么时候过滤' },
      { id: 'group-rule', text: '能写出 SELECT 列与 GROUP BY 列匹配的分组查询' },
    ],
  },
  {
    id: 'sql-conditional-aggregation',
    slug: 'conditional-aggregation',
    subjectId: 'sql',
    moduleId: 'sql-mod-aggregate',
    order: 3,
    title: '条件聚合：一条查询算出多个口径',
    summary: '把 CASE 放进 SUM / COUNT，或使用 FILTER 子句，在一次分组中同时统计多个口径，实现行转列与比率计算。',
    keyTakeaway: 'SUM(CASE WHEN 条件 THEN 值 ELSE 0 END) 让每个口径成为一列；计算比率时先乘 1.0 或 100.0，避免整数除法把结果截断为 0。',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    priority: 'advanced',
    tags: ['条件聚合', 'CASE', 'FILTER', '行转列', '比率'],
    prerequisites: ['sql-group-by', 'sql-case-when'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-cond-agg-city',
        title: '各城市的全部订单与已支付口径',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'city_breakdown.sql',
            kind: 'neutral',
            language: 'sql',
            code: code`
              SELECT city,
                     COUNT(*)                                              AS all_orders,
                     SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END)      AS paid_orders,
                     SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) AS paid_amount
              FROM orders
              GROUP BY city
              ORDER BY all_orders DESC, paid_amount DESC;
            `,
            explanation: '一次扫描、一次分组就同时得到总单量与已支付口径；如果分别写两条查询再拼接，不仅慢，还容易因筛选条件不一致而对不上数。',
            preset: {
              status: 'success',
              table: {
                columns: ['city', 'all_orders', 'paid_orders', 'paid_amount'],
                rows: [
                  ['北京', 2, 2, '284.50'],
                  ['深圳', 2, 1, '230.00'],
                  ['上海', 2, 1, '120.00'],
                  ['杭州', 1, 1, '99.90'],
                ],
              },
            },
          },
        ],
        tags: ['SUM CASE', '行转列'],
      },
      {
        id: 'sql-cond-agg-filter',
        title: 'FILTER 子句与 MySQL 写法',
        layout: 'tabs',
        variants: [
          {
            id: 'pg-sqlite',
            label: 'PostgreSQL / SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT COUNT(*) FILTER (WHERE status = 'paid')              AS paid_orders,
                     COUNT(*) FILTER (WHERE status <> 'paid')             AS other_orders,
                     ROUND(AVG(amount) FILTER (WHERE status = 'paid'), 2) AS avg_paid_amount
              FROM orders;
            `,
            explanation: 'FILTER 是 SQL 标准写法，PostgreSQL 与 SQLite 3.30 及以上版本支持，比 CASE 更直观。',
            preset: {
              status: 'success',
              table: {
                columns: ['paid_orders', 'other_orders', 'avg_paid_amount'],
                rows: [[5, 2, '146.88']],
              },
            },
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT SUM(status = 'paid')                                     AS paid_orders,
                     SUM(status <> 'paid')                                    AS other_orders,
                     ROUND(AVG(CASE WHEN status = 'paid' THEN amount END), 2) AS avg_paid_amount
              FROM orders;
            `,
            explanation: 'MySQL 不支持 FILTER；它的比较表达式返回 1 或 0，可以直接 SUM 计数。求平均时 CASE 不写 ELSE，让未命中的行成为 NULL 被 AVG 忽略。',
            preset: {
              status: 'success',
              table: {
                columns: ['paid_orders', 'other_orders', 'avg_paid_amount'],
                rows: [[5, 2, '146.88']],
              },
            },
          },
        ],
        tags: ['FILTER', '方言'],
      },
      {
        id: 'sql-cond-agg-ratio',
        title: '计算支付率',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '整数相除（PostgreSQL / SQLite）',
            kind: 'bad',
            language: 'sql',
            code: code`
              SELECT COUNT(CASE WHEN status = 'paid' THEN 1 END) / COUNT(*) AS paid_rate
              FROM orders;
            `,
            explanation: '5 / 7 两边都是整数，PostgreSQL 与 SQLite 执行整数除法，结果被截断为 0；MySQL 则返回 0.7143。',
            preset: { status: 'success', table: { columns: ['paid_rate'], rows: [[0]] } },
          },
          {
            id: 'good',
            label: '先转为小数',
            kind: 'good',
            language: 'sql',
            code: code`
              SELECT ROUND(COUNT(CASE WHEN status = 'paid' THEN 1 END) * 100.0 / COUNT(*), 1) AS paid_rate_pct
              FROM orders;
            `,
            explanation: '乘以 100.0 让计算在小数上进行，三种数据库得到一致的结果：71.4%。',
            preset: { status: 'success', table: { columns: ['paid_rate_pct'], rows: [['71.4']] } },
          },
        ],
        tags: ['比率', '整数除法'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-case', focus: '后半部分在聚合中使用 CASE 的示例' }],
    references: [
      { resourceId: 'res-pg-docs', focus: '4.2.7 节 Aggregate Expressions（FILTER 子句）' },
      { resourceId: 'res-mode-sql', focus: 'SQL CASE 一课中的“Using CASE with aggregate functions”' },
    ],
    caseIds: ['sql-case-retention-funnel'],
    pitfalls: [
      {
        title: '用 COUNT(CASE … ELSE 0 END) 计数',
        description: 'COUNT 统计的是非 NULL 值的个数，ELSE 0 也是非 NULL，结果等于总行数，条件形同虚设。',
        fix: '计数时用 COUNT(CASE WHEN 条件 THEN 1 END)（不写 ELSE），或 SUM(CASE WHEN 条件 THEN 1 ELSE 0 END)。',
      },
      {
        title: '比率的分母为 0',
        description: '某个分组没有任何样本时，分母为 0，PostgreSQL 报 division by zero，MySQL 与 SQLite 返回 NULL。',
        fix: '分母写成 NULLIF(COUNT(*), 0)，再按需要用 COALESCE 兜底。',
      },
    ],
    checklist: [
      { id: 'sum-case', text: '能用 SUM(CASE …) 在一次分组中输出多个统计口径' },
      { id: 'ratio', text: '能写出不受整数除法影响的比率计算' },
    ],
  },
];

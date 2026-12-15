import type { IGlossaryTerm } from '@/types';

/**
 * SQL 术语表：每个生词先用生活中的例子讲明白（analogy），再给专业定义（definition）。
 * 知识点通过 keyTerms 引用，正文通过 :term[显示文字]{id=术语ID} 引用。
 */
export const glossary: IGlossaryTerm[] = [
  {
    id: 'sql-term-table',
    subjectId: 'sql',
    term: '表',
    aliases: ['table', '行', '列', '字段', '记录'],
    analogy:
      '一张 Excel 工作表：每一列是固定的栏目（姓名、城市），每一行是一条记录。不同的是，数据库会强制每一列只能填规定类型的数据。',
    definition:
      '关系数据库存储数据的基本单位，由列（字段，带名称和类型）和行（记录）组成。一张表只描述一类事物，例如客户表、订单表。',
    lessonId: 'sql-relational-model',
  },
  {
    id: 'sql-term-primary-key',
    subjectId: 'sql',
    term: '主键',
    aliases: ['primary key', 'PK'],
    analogy: '身份证号：两个人可以同名同姓、住在同一座城市，但身份证号一定不同，靠它就能准确找到“这一个人”。',
    definition: '唯一标识表中每一行的列或列组合，值不能重复，也不能为 NULL。',
    example: 'id INTEGER PRIMARY KEY',
    lessonId: 'sql-relational-model',
  },
  {
    id: 'sql-term-foreign-key',
    subjectId: 'sql',
    term: '外键',
    aliases: ['foreign key', 'FK', 'REFERENCES'],
    analogy:
      '快递单上只写收件人的会员号，不重复抄写姓名地址；想看详情，就拿会员号去会员名册里查。',
    definition:
      '一张表中引用另一张表主键的列，用来表达“这一行属于谁”。声明了外键约束时，数据库会拒绝指向不存在记录的值。',
    example: 'customer_id INTEGER REFERENCES customers (id)',
    lessonId: 'sql-relational-model',
  },
  {
    id: 'sql-term-grain',
    subjectId: 'sql',
    term: '表粒度',
    aliases: ['grain', 'table grain', '一行代表什么'],
    analogy:
      '账本的记账单位：有的账本一行记一笔订单，有的一行记一个客户一天的消费。不先弄清一行代表什么，汇总时就会多算或少算。',
    definition:
      '表中每一行代表的业务对象，例如“一行一个订单”或“一行一个订单里的一个商品”。粒度决定 COUNT(*) 数的是什么，也决定连接后会不会出现行数膨胀。',
    lessonId: 'sql-relational-model',
  },
  {
    id: 'sql-term-constraint',
    subjectId: 'sql',
    term: '约束',
    aliases: ['constraint', 'NOT NULL', 'CHECK', 'UNIQUE'],
    analogy: '表格上的填写规则：“此栏必填”“金额不能为负”“编号不能重复”。不符合规则的数据直接退回，不会写进表里。',
    definition:
      '建表时对列声明的规则，如 NOT NULL、UNIQUE、PRIMARY KEY、FOREIGN KEY、CHECK。违反约束的 INSERT 或 UPDATE 会报错并被拒绝。',
    example: 'amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0)',
    lessonId: 'sql-create-table',
  },
  {
    id: 'sql-term-oltp-olap',
    subjectId: 'sql',
    term: 'OLTP 与 OLAP',
    aliases: ['交易库', '分析库', '数据仓库'],
    analogy:
      '超市的收银台和总部的经营分析室：收银台要一笔一笔快速结账（OLTP），分析室要一次翻看全年几百万笔流水找趋势（OLAP）。',
    definition:
      'OLTP（联机事务处理）服务于业务系统的高频小量读写，表结构规范化；OLAP（联机分析处理）服务于大批量扫描与汇总，常用列存储与星型模型。',
    lessonId: 'sql-oltp-vs-olap',
  },
  {
    id: 'sql-term-query',
    subjectId: 'sql',
    term: '查询',
    aliases: ['query', 'SELECT', '结果集'],
    analogy:
      '向图书管理员提要求：“把上海的、金额超过 100 的订单按金额从高到低给我前 3 条。”你只说要什么，怎么找由数据库决定。',
    definition: '用 SELECT 语句从表中读取数据，不会修改数据。查询的结果本身也是一张表，称为结果集。',
    example: 'SELECT id, city FROM orders;',
    lessonId: 'sql-select-basics',
  },
  {
    id: 'sql-term-execution-order',
    subjectId: 'sql',
    term: '执行顺序',
    aliases: ['逻辑执行顺序', 'execution order'],
    analogy:
      '做菜的工序：先从冰箱拿菜（FROM），挑掉坏的（WHERE），再切成想要的样子（SELECT），最后装盘排好（ORDER BY），只端前几盘（LIMIT）。菜谱的书写顺序和动手顺序不一样。',
    definition:
      'SQL 按 SELECT…FROM…WHERE… 的顺序书写，但逻辑上按 FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT 的顺序执行，所以 WHERE 里不能使用 SELECT 中定义的别名。',
    lessonId: 'sql-select-basics',
  },
  {
    id: 'sql-term-null',
    subjectId: 'sql',
    term: 'NULL',
    aliases: ['空值', '缺失值', 'IS NULL'],
    analogy: '问卷上空着没填的格子：它不是 0，也不是空字符串，而是“不知道”。拿“不知道”和任何东西比较，答案仍然是“不知道”。',
    definition:
      '表示缺失或未知的值。任何与 NULL 的比较（包括 = NULL）结果都是 UNKNOWN，判断时必须用 IS NULL 或 IS NOT NULL。',
    example: 'WHERE referrer_id IS NULL',
    lessonId: 'sql-select-basics',
  },
  {
    id: 'sql-term-alias',
    subjectId: 'sql',
    term: '别名',
    aliases: ['alias', 'AS'],
    analogy: '给长名字起个外号：报表里的列可以叫“销售额”，名字很长的表也可以叫一个字母，只在这一次查询里有效。',
    definition:
      '用 AS 给列或表起的临时名字。列别名显示在结果的表头，并可在 ORDER BY 中使用；表别名用来缩写列名前缀，例如 o.id。',
    example: 'SUM(amount) AS total_amount',
    lessonId: 'sql-select-basics',
  },
  {
    id: 'sql-term-precedence',
    subjectId: 'sql',
    term: '运算优先级',
    aliases: ['AND 优先于 OR', 'precedence'],
    analogy: '数学里先乘除后加减；SQL 里先算 AND，后算 OR。想先算 OR，就像数学题一样加上括号。',
    definition: '多个逻辑运算符同时出现时的计算顺序：NOT 高于 AND，AND 高于 OR。混用 AND 与 OR 时应一律加括号写明意图。',
    example: "WHERE (city = '上海' OR city = '深圳') AND status = 'paid'",
    lessonId: 'sql-where-operators',
  },
  {
    id: 'sql-term-three-valued',
    subjectId: 'sql',
    term: '三值逻辑',
    aliases: ['UNKNOWN', 'three-valued logic'],
    analogy: '判卷除了“对”和“错”，还有“缺考”。WHERE 只放行答“对”的行，“缺考”和“错”一样被挡在门外。',
    definition:
      'SQL 中条件的结果有 TRUE、FALSE、UNKNOWN 三种，涉及 NULL 的比较得到 UNKNOWN。WHERE 只保留结果为 TRUE 的行，所以 NOT IN 的列表里混入 NULL 时查不到任何行。',
    lessonId: 'sql-where-operators',
  },
  {
    id: 'sql-term-wildcard',
    subjectId: 'sql',
    term: '通配符',
    aliases: ['LIKE', '%', '_'],
    analogy: '填字游戏里的问号：“张_”能配上“张三”“张四”，“张%”能配上任何以“张”开头的名字。',
    definition: 'LIKE 模式中的特殊字符：% 匹配任意长度（包括 0 个）的字符，_ 恰好匹配一个字符。',
    example: "WHERE name LIKE '张%'",
    lessonId: 'sql-where-operators',
  },
  {
    id: 'sql-term-case',
    subjectId: 'sql',
    term: 'CASE 表达式',
    aliases: ['CASE WHEN', '条件分支'],
    analogy:
      '快递分拣口：先看是不是大件，是就走 A 口；不是再看是不是易碎品，走 B 口；都不是走默认口。每个包裹只走第一个符合的口。',
    definition:
      '在查询中按条件返回不同值的表达式：从上到下判断 WHEN，返回第一个为真的 THEN；都不满足时返回 ELSE，没有写 ELSE 则返回 NULL。',
    example: "CASE WHEN amount >= 200 THEN '大额' ELSE '其他' END",
    lessonId: 'sql-case-when',
  },
  {
    id: 'sql-term-aggregate',
    subjectId: 'sql',
    term: '聚合函数',
    aliases: ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'aggregate'],
    analogy: '把一摞小票交给收银员，她只告诉你“一共几张、总金额多少、最贵的一张多少钱”，而不是把小票一张张念出来。',
    definition: '把多行的值计算成一个值的函数：COUNT、SUM、AVG、MIN、MAX。除 COUNT(*) 外都会忽略 NULL。',
    example: 'SELECT COUNT(*), SUM(amount) FROM orders;',
    lessonId: 'sql-aggregate-functions',
  },
  {
    id: 'sql-term-group-by',
    subjectId: 'sql',
    term: '分组',
    aliases: ['GROUP BY', 'group'],
    analogy: '把小票按城市分成几摞，再对每一摞分别数张数、算总额，每一摞得到一行结果。',
    definition:
      'GROUP BY 按指定列的值把行分成若干组，聚合函数对每组分别计算，每组输出一行。SELECT 中的非聚合列必须出现在 GROUP BY 里。',
    example: 'GROUP BY city',
    lessonId: 'sql-group-by',
  },
  {
    id: 'sql-term-having',
    subjectId: 'sql',
    term: 'HAVING',
    aliases: ['分组后过滤'],
    analogy: 'WHERE 是分摞之前挑小票，HAVING 是分好摞、算完每摞总额之后，再把总额不够的整摞拿掉。',
    definition:
      '对分组结果进行过滤的子句，在 GROUP BY 之后执行，可以使用聚合函数；WHERE 在分组之前过滤行，不能使用聚合函数。',
    example: 'HAVING SUM(amount) >= 150',
    lessonId: 'sql-group-by',
  },
  {
    id: 'sql-term-join',
    subjectId: 'sql',
    term: '连接',
    aliases: ['JOIN', 'INNER JOIN', 'ON'],
    analogy: '拿订单上的客户编号，到客户名册里找到编号相同的那一页，把客户姓名抄到订单旁边。',
    definition:
      '按连接条件把两张表的行组合成一行。INNER JOIN 只保留两边都匹配上的行；ON 中一般写“外键 = 被引用表的主键”。',
    example: 'JOIN customers AS c ON c.id = o.customer_id',
    lessonId: 'sql-inner-join',
  },
  {
    id: 'sql-term-cartesian',
    subjectId: 'sql',
    term: '笛卡尔积',
    aliases: ['cartesian product', 'CROSS JOIN'],
    analogy: '3 件上衣和 4 条裤子随意搭配，能得到 12 种穿法。两张表不写连接条件，就是这样“每一行配每一行”。',
    definition:
      '两张表所有行的两两组合，行数等于两表行数的乘积。漏写或写错 ON 条件时会产生，导致汇总结果成倍放大。',
    lessonId: 'sql-inner-join',
  },
  {
    id: 'sql-term-left-join',
    subjectId: 'sql',
    term: '左连接',
    aliases: ['LEFT JOIN', '外连接', 'LEFT OUTER JOIN'],
    analogy: '点名册上的每个人都要出现在成绩单上：交了作业的写分数，没交的那一栏空着，而不是把他从名单里划掉。',
    definition:
      '保留左表的全部行，右表匹配不上时右表的列填 NULL。对右表的筛选条件应写在 ON 中，写在 WHERE 中会把补出来的 NULL 行过滤掉。',
    example: 'LEFT JOIN orders AS o ON o.customer_id = c.id',
    lessonId: 'sql-left-join',
  },
  {
    id: 'sql-term-fanout',
    subjectId: 'sql',
    term: '行数膨胀',
    aliases: ['fan-out', '扇出', '重复计算'],
    analogy: '一位客户下了 3 单，把客户和订单连起来后，这位客户的信息被复制成 3 行；这时再对客户积分求和，积分就被算成了 3 倍。',
    definition:
      '一对多连接后，“一”方的每行按匹配数重复出现，导致对“一”方字段的 SUM、COUNT 偏大。连接前后对比 COUNT(*) 与 COUNT(DISTINCT 主键) 可以发现。',
    lessonId: 'sql-join-fanout',
  },
  {
    id: 'sql-term-sqlite',
    subjectId: 'sql',
    term: 'SQLite',
    aliases: ['嵌入式数据库', '.db 文件'],
    analogy:
      '一本随身携带的账本：不用去银行开户，账本本身就是全部数据，复制一份就是备份。',
    definition:
      '嵌入式关系数据库：数据保存在一个普通文件中，不需要单独运行的数据库服务。适合学习练习、手机 App 和小工具，Python 自带 sqlite3 模块即可使用。',
    example: 'sqlite3 shop.db',
    lessonId: 'sql-practice-env',
  },
  {
    id: 'sql-term-client',
    subjectId: 'sql',
    term: '数据库客户端',
    aliases: ['命令行客户端', 'psql', 'mysql', 'sqlite3'],
    analogy:
      '银行的柜台窗口：你在窗口递交业务单（SQL），后台办好后把结果从窗口递出来。',
    definition:
      '连接数据库、发送 SQL、显示结果的工具，例如 sqlite3、psql、mysql 命令行，以及 DBeaver 等图形工具。以点号或反斜杠开头的命令（如 .tables、\\dt）是客户端命令，不是 SQL。',
    example: '.tables',
    lessonId: 'sql-practice-env',
  },
  {
    id: 'sql-term-data-type',
    subjectId: 'sql',
    term: '数据类型',
    aliases: ['列类型', 'INTEGER', 'VARCHAR', 'DATE'],
    analogy:
      '收纳盒的格子形状：圆格子只放瓶子，方格子只放书，放错了不是装不进去，就是取用时出问题。',
    definition:
      '建表时为每一列声明的类型，决定这一列能存什么值、按什么规则比较和运算，例如 INTEGER、NUMERIC(10, 2)、VARCHAR(20)、DATE。',
    example: 'amount NUMERIC(10, 2) NOT NULL',
    lessonId: 'sql-data-types',
  },
  {
    id: 'sql-term-numeric',
    subjectId: 'sql',
    term: '定点小数',
    aliases: ['NUMERIC', 'DECIMAL'],
    analogy:
      '收银员的算盘：每一档都是十进制，一分钱就是一分钱，不会因为换算成二进制而差出零点几分。',
    definition:
      'NUMERIC(p, s) / DECIMAL(p, s) 按十进制精确存储与计算，共 p 位数字、其中 s 位小数。金额应使用定点小数，不要用 FLOAT、REAL 这类浮点类型。',
    example: 'NUMERIC(10, 2)',
    lessonId: 'sql-data-types',
  },
  {
    id: 'sql-term-iso-date',
    subjectId: 'sql',
    term: 'ISO 8601 日期格式',
    aliases: ['YYYY-MM-DD', 'ISO 日期'],
    analogy:
      '按“年、月、日”从大到小排列的日期，就像按“省、市、街道”写的地址，排序时自然从大单位比起。',
    definition:
      '国际标准日期格式 YYYY-MM-DD（月和日补足两位），时间写成 YYYY-MM-DD HH:MM:SS。这种格式的文本按字符比较的结果与日期先后一致。',
    example: '\'2026-12-15\'',
    lessonId: 'sql-data-types',
  },
  {
    id: 'sql-term-function',
    subjectId: 'sql',
    term: '内置函数',
    aliases: ['标量函数', 'UPPER', 'ROUND'],
    analogy:
      '流水线上的加工机器：每个零件从左边进去，加工好从右边出来，一个进、一个出。',
    definition:
      '数据库自带的函数，对每一行的值逐个计算并返回结果，例如 UPPER、ROUND、SUBSTR、COALESCE。区别于把多行汇总成一个值的聚合函数。',
    example: 'ROUND(amount * 0.88, 1)',
    lessonId: 'sql-builtin-functions',
  },
  {
    id: 'sql-term-dialect',
    subjectId: 'sql',
    term: 'SQL 方言',
    aliases: ['方言', 'dialect'],
    analogy:
      '同一种语言的不同口音：大部分话大家都听得懂，但个别词在不同地方说法不一样。',
    definition:
      '不同数据库在标准 SQL 之外各自的写法差异，集中在日期函数、字符串拼接、分页、自增主键与部分数据类型上。写跨数据库的 SQL 前先确认目标数据库。',
    example: 'CONCAT(city, \'-\', id)',
    lessonId: 'sql-builtin-functions',
  },
  {
    id: 'sql-term-coalesce',
    subjectId: 'sql',
    term: 'COALESCE',
    aliases: ['空值兜底', 'NULLIF'],
    analogy:
      '备胎清单：第一选择没空就找第二个，第二个也没空再找第三个，直到找到能用的那一个。',
    definition:
      'COALESCE(a, b, ...) 返回第一个不为 NULL 的参数，常用于给空值兜底；NULLIF(a, b) 在 a 等于 b 时返回 NULL，常用于避免除以零。两者在主流数据库中写法相同。',
    example: 'COALESCE(SUM(amount), 0)',
    lessonId: 'sql-builtin-functions',
  },
  {
    id: 'sql-term-cast',
    subjectId: 'sql',
    term: '类型转换',
    aliases: ['CAST'],
    analogy:
      '把美元换成人民币：换完之后数值变了形式，但要清楚银行是按什么规则换的、零头怎么处理。',
    definition:
      'CAST(值 AS 类型) 把值转换成另一种类型。写法通用，但规则因数据库而异，例如小数转整数时 SQLite 截断、PostgreSQL 与 MySQL 四舍五入。',
    example: 'CAST(99.9 AS INTEGER)',
    lessonId: 'sql-builtin-functions',
  },
  {
    id: 'sql-term-distinct',
    subjectId: 'sql',
    term: 'DISTINCT',
    aliases: ['去重', 'COUNT(DISTINCT)'],
    analogy:
      '统计来过店里的客人：同一个人一天来了三次，在“到店人数”里也只算一个。',
    definition:
      '去掉重复值的关键字。SELECT DISTINCT 去掉结果中完全相同的行；COUNT(DISTINCT 列) 统计这一列有多少种不同的值（不含 NULL）。',
    example: 'COUNT(DISTINCT city)',
    lessonId: 'sql-aggregate-functions',
  },
  {
    id: 'sql-term-subquery',
    subjectId: 'sql',
    term: '子查询',
    aliases: ['subquery', '嵌套查询'],
    analogy:
      '先打个电话问清楚平均价是多少，再拿着这个数去挑比它贵的商品。',
    definition:
      '写在另一条 SQL 内部、用括号括起来的 SELECT。它可以先算出一个值或一组值，供外层查询的 WHERE、SELECT 或 FROM 使用。',
    example: 'WHERE amount > (SELECT AVG(amount) FROM orders)',
    lessonId: 'sql-subqueries',
  },
  {
    id: 'sql-term-ddl',
    subjectId: 'sql',
    term: 'DDL 与 DML',
    aliases: ['数据定义语言', '数据操作语言', 'CREATE TABLE'],
    analogy:
      'DDL 是盖房子、改格局；DML 是往房间里搬家具、换家具。',
    definition:
      'DDL（数据定义语言）定义表结构，如 CREATE TABLE、ALTER TABLE、DROP TABLE；DML（数据操作语言）读写表中的数据，如 SELECT、INSERT、UPDATE、DELETE。',
    example: 'CREATE TABLE coupons (...)',
    lessonId: 'sql-create-table',
  },
  {
    id: 'sql-term-default',
    subjectId: 'sql',
    term: '默认值',
    aliases: ['DEFAULT'],
    analogy:
      '表格上预先印好的“性别：未填写”，你不写，它就按预印的内容算。',
    definition:
      '建表时用 DEFAULT 为列指定的值：INSERT 没有提供这一列时自动使用它。显式写入 NULL 时不会使用默认值。',
    example: 'status TEXT NOT NULL DEFAULT \'todo\'',
    lessonId: 'sql-create-table',
  },
  {
    id: 'sql-term-auto-increment',
    subjectId: 'sql',
    term: '自增主键',
    aliases: ['IDENTITY', 'AUTO_INCREMENT', 'INTEGER PRIMARY KEY'],
    analogy:
      '银行的排队叫号机：每来一位客人自动发一个新号，不用客人自己想号码。',
    definition:
      '由数据库自动生成、依次递增的主键。PostgreSQL 写 GENERATED ... AS IDENTITY，MySQL 写 AUTO_INCREMENT，SQLite 写 INTEGER PRIMARY KEY。编号可能出现断号，不代表数据丢失。',
    example: 'id INTEGER PRIMARY KEY',
    lessonId: 'sql-create-table',
  },
  {
    id: 'sql-term-sql-injection',
    subjectId: 'sql',
    term: 'SQL 注入',
    aliases: ['参数化查询', 'SQL injection', '占位符'],
    analogy:
      '让陌生人在你的支票上自己填写收款人和金额：他完全可以多写几个零。',
    definition:
      '把用户输入直接拼接进 SQL 字符串，攻击者就能改写整条语句。防御方法是参数化查询：SQL 中使用占位符（sqlite3 的 ?、psycopg 的 %s），由驱动安全地填入数据。',
    example: 'conn.execute("... VALUES (?, ?)", row)',
    lessonId: 'sql-insert',
  },
  {
    id: 'sql-term-transaction',
    subjectId: 'sql',
    term: '事务',
    aliases: ['transaction', 'BEGIN', 'COMMIT', 'ROLLBACK'],
    analogy:
      '网购时的购物车结算：商品一件件加进去，直到点“提交订单”才真正生效；中途反悔，清空购物车就像什么都没发生过。',
    definition:
      '一组要么全部生效、要么全部撤销的操作。BEGIN 开始事务，COMMIT 提交让修改永久生效，ROLLBACK 撤销事务中的全部修改；提交之前，其他连接看不到这些修改。',
    example: 'BEGIN; ... COMMIT;',
    lessonId: 'sql-update-delete',
  },
  {
    id: 'sql-term-soft-delete',
    subjectId: 'sql',
    term: '软删除',
    aliases: ['逻辑删除', 'soft delete', 'is_deleted'],
    analogy:
      '图书馆把旧书移到“已下架”书架，而不是直接扔进碎纸机：读者看不到了，但需要时还能找回来。',
    definition:
      '不真正删除数据，而是用一列（如 is_deleted 或 deleted_at）标记“已删除”，查询时过滤掉这些行。便于恢复和审计，代价是所有查询都要记得加上过滤条件。',
    example: 'UPDATE products SET is_deleted = 1 WHERE id = 4',
    lessonId: 'sql-update-delete',
  },
];

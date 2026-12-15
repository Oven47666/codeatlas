import { code, type ILesson } from '@/types';

const USERS_SETUP = code`
  import sqlite3

  conn = sqlite3.connect(":memory:")
  conn.execute("CREATE TABLE users (name TEXT, is_admin INTEGER)")
  conn.executemany("INSERT INTO users VALUES (?, ?)", [("alice", 0), ("root", 1)])

  name = "nobody' OR '1'='1"  # 攻击者在登录框里填写的内容
`;

/** MySQL 用反引号引用标识符；code 标签基于 String.raw，反引号需要通过插值写入。 */
const bq = (name: string) => `\`${name}\``;

const SHOP_DB_NOTE ='假设已按「搭建练习环境」一节，用 sqlite3 shop.db 执行 shop.sql 生成了数据库文件。';

export const pythonLessons: ILesson[] = [
  {
    id: 'sql-dialect-differences',
    slug: 'dialect-differences',
    subjectId: 'sql',
    moduleId: 'sql-mod-python',
    order: 1,
    title: 'MySQL、PostgreSQL 与 SQLite 的常用语法差异',
    summary: '标识符引用、自增主键与插入后取回 id、字符串聚合、查看表结构：把最常踩坑的方言差异放在一起对照。',
    keyTakeaway: '标准 SQL（SELECT、JOIN、GROUP BY、窗口函数、CTE）三者基本通用，差异集中在自增主键、字符串与日期函数、UPSERT 和元数据查询；跨库代码要把这些写法集中管理。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'ecosystem',
    tags: ['方言', 'MySQL', 'PostgreSQL', 'SQLite', '迁移'],
    prerequisites: ['sql-builtin-functions', 'sql-create-table'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-dialect-quoting',
        title: '标识符引用与大小写',
        layout: 'tabs',
        variants: [
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE TABLE "Order Log" (id INTEGER, "userId" INTEGER);

              SELECT "userId" FROM "Order Log";   -- 带引号：区分大小写，必须原样引用
              SELECT userid   FROM "Order Log";   -- 不带引号会被转为小写 userid，报列不存在
            `,
            explanation: 'PostgreSQL 用双引号引用标识符，未加引号的名字一律转为小写。最省心的做法是全部使用小写加下划线命名。',
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE TABLE ${bq('order log')} (id INT, ${bq('order')} INT);   -- order 是保留字，需要反引号

              SELECT ${bq('order')} FROM ${bq('order log')};
            `,
            explanation: 'MySQL 用反引号引用标识符；默认 SQL 模式下双引号表示字符串。表名是否区分大小写取决于操作系统与 lower_case_table_names 配置。',
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE TABLE "order log" (id INTEGER, "order" INTEGER);

              SELECT "order" FROM "order log";   -- 也接受反引号与方括号
            `,
            explanation: 'SQLite 遵循标准使用双引号，同时兼容 MySQL 的反引号与 SQL Server 的方括号；标识符不区分大小写。',
          },
        ],
        tags: ['标识符', '保留字'],
      },
      {
        id: 'sql-dialect-returning-id',
        title: '插入后取回自增主键',
        layout: 'tabs',
        variants: [
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE TABLE notes (
                  id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                  body TEXT NOT NULL
              );

              INSERT INTO notes (body) VALUES ('first') RETURNING id;
            `,
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE TABLE notes (
                  id   BIGINT AUTO_INCREMENT PRIMARY KEY,
                  body TEXT NOT NULL
              );

              INSERT INTO notes (body) VALUES ('first');
              SELECT LAST_INSERT_ID() AS id;   -- 按连接隔离，不会取到其他会话插入的 id
            `,
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              CREATE TABLE notes (
                  id   INTEGER PRIMARY KEY,   -- 自动成为 rowid 的别名
                  body TEXT NOT NULL
              );

              INSERT INTO notes (body) VALUES ('first') RETURNING id;   -- 3.35 起支持；旧版本用 last_insert_rowid()
            `,
            preset: { status: 'success', table: { columns: ['id'], rows: [[1]] } },
          },
        ],
        tags: ['自增主键', 'RETURNING'],
      },
      {
        id: 'sql-dialect-string-agg',
        title: '把一组值拼成一个字符串',
        layout: 'tabs',
        variants: [
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT city, STRING_AGG(name, '、' ORDER BY id) AS names
              FROM customers
              GROUP BY city
              HAVING COUNT(*) > 1;
            `,
            preset: { status: 'success', table: { columns: ['city', 'names'], rows: [['上海', '张三、王五']] } },
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT city, GROUP_CONCAT(name ORDER BY id SEPARATOR '、') AS names
              FROM customers
              GROUP BY city
              HAVING COUNT(*) > 1;
            `,
            explanation: 'GROUP_CONCAT 的结果默认最长 1024 字节，超出部分被静默截断，可通过 group_concat_max_len 调大。',
            preset: { status: 'success', table: { columns: ['city', 'names'], rows: [['上海', '张三、王五']] } },
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              SELECT city, GROUP_CONCAT(name, '、' ORDER BY id) AS names
              FROM customers
              GROUP BY city
              HAVING COUNT(*) > 1;
            `,
            explanation: '聚合函数内的 ORDER BY 从 SQLite 3.44 开始支持；3.44 起也可以写作 STRING_AGG(name, \'、\' ORDER BY id)。',
            preset: { status: 'success', table: { columns: ['city', 'names'], rows: [['上海', '张三、王五']] } },
          },
        ],
        tags: ['STRING_AGG', 'GROUP_CONCAT'],
      },
      {
        id: 'sql-dialect-describe',
        title: '查看表结构',
        layout: 'tabs',
        variants: [
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              -- psql 中：\d orders
              SELECT column_name, data_type, is_nullable
              FROM information_schema.columns
              WHERE table_name = 'orders'
              ORDER BY ordinal_position;
            `,
            explanation: 'information_schema 是 SQL 标准定义的元数据视图，PostgreSQL 与 MySQL 都支持，适合在程序中查询表结构。',
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'sql',
            code: code`
              DESCRIBE orders;
              SHOW CREATE TABLE orders;   -- 完整的建表语句，含索引与外键
            `,
          },
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'sql',
            code: code`
              -- sqlite3 命令行中：.schema orders
              PRAGMA table_info(orders);
            `,
            preset: {
              status: 'success',
              table: {
                columns: ['cid', 'name', 'type', 'notnull', 'dflt_value', 'pk'],
                rows: [
                  [0, 'id', 'INTEGER', 0, null, 1],
                  [1, 'customer_id', 'INTEGER', 1, null, 0],
                  [2, 'order_date', 'DATE', 1, null, 0],
                  [3, 'status', 'VARCHAR(20)', 1, null, 0],
                  [4, 'amount', 'NUMERIC(10, 2)', 1, null, 0],
                ],
              },
            },
          },
        ],
        tags: ['元数据', 'information_schema'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-fcc-postgresql', focus: '与 MySQL 对照着看 PostgreSQL 特有的语法部分' }],
    references: [
      { resourceId: 'res-pg-docs', focus: 'SQL Commands 参考' },
      { resourceId: 'res-mysql-docs', focus: 'SQL Statements 一章' },
      { resourceId: 'res-sqlite-docs', focus: 'SQL As Understood By SQLite' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '依赖某个数据库的宽松行为',
        description: 'SQLite 允许在 WHERE 中引用 SELECT 别名、不检查类型；MySQL 在宽松模式下截断超长字符串。在这些数据库上能跑的 SQL，迁移到 PostgreSQL 后可能直接报错。',
        fix: '开发、测试与生产使用同一种数据库；MySQL 开启 STRICT_TRANS_TABLES 与 ONLY_FULL_GROUP_BY。',
      },
      {
        title: '用双引号写字符串',
        description: "在 MySQL 中 \"paid\" 是字符串，在 PostgreSQL 与 SQLite 中却是标识符：WHERE status = \"paid\" 会被理解为与名为 paid 的列比较。",
        fix: '字符串一律使用单引号，双引号只用于引用标识符。',
      },
    ],
    checklist: [
      { id: 'quoting', text: '知道三种数据库各自引用标识符的方式' },
      { id: 'returning', text: '能在三种数据库中取回刚插入行的自增主键' },
      { id: 'describe', text: '能在三种数据库中查看一张表的结构' },
    ],
  },
  {
    id: 'sql-python-sqlite3',
    slug: 'python-sqlite3',
    subjectId: 'sql',
    moduleId: 'sql-mod-python',
    order: 2,
    title: '在 Python 中使用 sqlite3 与参数化查询',
    summary: '用标准库 sqlite3 连接数据库、执行查询并读取结果；所有外部输入都通过占位符传参，杜绝 SQL 注入。',
    keyTakeaway: '永远不要用字符串拼接或 f-string 拼 SQL：把值交给驱动的占位符（sqlite3 用 ?），由驱动负责安全地传递参数。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'ecosystem',
    tags: ['sqlite3', '参数化查询', 'SQL 注入', 'Python'],
    prerequisites: ['sql-select-basics', 'py-control-flow'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-py-sqlite3-query',
        title: '建表、批量插入与条件查询',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'query_orders.py',
            kind: 'neutral',
            language: 'python',
            filename: 'query_orders.py',
            code: code`
              import sqlite3

              with sqlite3.connect(":memory:") as conn:
                  conn.execute("CREATE TABLE orders (id INTEGER PRIMARY KEY, city TEXT, amount REAL)")
                  conn.executemany(
                      "INSERT INTO orders (city, amount) VALUES (?, ?)",
                      [("上海", 120.0), ("北京", 85.5), ("深圳", 230.0)],
                  )
                  rows = conn.execute(
                      "SELECT id, city, amount FROM orders WHERE amount >= ? ORDER BY amount DESC",
                      (100,),
                  ).fetchall()

              for row in rows:
                  print(row)
            `,
            explanation: 'fetchall() 返回元组列表；INTEGER PRIMARY KEY 列不传值时由 SQLite 自动分配递增编号。',
            preset: { status: 'success', stdout: "(3, '深圳', 230.0)\n(1, '上海', 120.0)\n" },
          },
        ],
        tags: ['sqlite3', 'executemany'],
      },
      {
        id: 'sql-py-injection',
        title: '拼接 SQL 与参数化查询',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: 'f-string 拼接',
            kind: 'bad',
            language: 'python',
            code: `${USERS_SETUP}\n${code`
              sql = f"SELECT name, is_admin FROM users WHERE name = '{name}'"
              print(conn.execute(sql).fetchall())
            `}`,
            explanation: "拼接后 WHERE 条件变成 name = 'nobody' OR '1'='1'，恒为真，攻击者拿到了包括管理员在内的全部用户。",
            preset: { status: 'success', stdout: "[('alice', 0), ('root', 1)]\n" },
          },
          {
            id: 'good',
            label: '? 占位符',
            kind: 'good',
            language: 'python',
            code: `${USERS_SETUP}\n${code`
              rows = conn.execute("SELECT name, is_admin FROM users WHERE name = ?", (name,)).fetchall()
              print(rows)
            `}`,
            explanation: '参数作为数据单独传给数据库，整个字符串只会被当成一个用户名去匹配，查不到任何人。',
            preset: { status: 'success', stdout: '[]\n' },
          },
        ],
        tags: ['SQL 注入', '安全'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-corey-sqlite', focus: '完整观看，重点是参数化查询与上下文管理器部分' }],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '标准库 sqlite3 模块文档中的“如何在 SQL 查询中使用占位符来绑定值”' },
      { resourceId: 'res-sqlite-docs', focus: 'SQL As Understood By SQLite' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: 'with sqlite3.connect() 不会关闭连接',
        description: 'sqlite3 的连接对象作为上下文管理器时只负责提交或回滚事务，退出 with 块后连接仍然处于打开状态。',
        fix: '需要释放连接时显式调用 conn.close()，或者使用 contextlib.closing(sqlite3.connect(path))。',
      },
      {
        title: '单个参数没有写成元组',
        description: 'execute(sql, (100)) 中的 (100) 只是带括号的整数而不是元组，sqlite3 会因为参数类型不受支持而报错。',
        fix: '单个参数写成 (100,) 或 [100]。',
      },
    ],
    checklist: [
      { id: 'param-query', text: '能用 ? 占位符写出参数化查询' },
      { id: 'explain-injection', text: '能解释字符串拼接为什么会导致 SQL 注入' },
    ],
  },
  {
    id: 'sql-python-sqlalchemy',
    slug: 'python-sqlalchemy',
    subjectId: 'sql',
    moduleId: 'sql-mod-python',
    order: 3,
    title: '用 SQLAlchemy Core 执行 SQL',
    summary: '用同一套 Python 代码连接 SQLite、PostgreSQL 与 MySQL：create_engine 管理连接池，text() 配合命名参数执行原生 SQL，engine.begin() 管理事务。',
    keyTakeaway: '更换数据库时只需修改连接 URL；SQL 中的参数统一写成 :name，由 SQLAlchemy 转换为各驱动的占位符并安全地传值。',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    priority: 'ecosystem',
    tags: ['SQLAlchemy', 'Engine', 'text()', '连接池', '事务', 'Python'],
    prerequisites: ['sql-python-sqlite3', 'py-sqlalchemy'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-sa-text-query',
        title: 'text() 与命名参数',
        description: SHOP_DB_NOTE,
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'customer_orders.py',
            kind: 'neutral',
            language: 'python',
            filename: 'customer_orders.py',
            code: code`
              from sqlalchemy import create_engine, text

              engine = create_engine("sqlite:///shop.db")

              sql = text("""
                  SELECT c.name, COUNT(o.id) AS order_count
                  FROM customers AS c
                  JOIN orders AS o ON o.customer_id = c.id
                  WHERE o.status = :status
                  GROUP BY c.id, c.name
                  ORDER BY order_count DESC, c.id
              """)

              with engine.connect() as conn:
                  for row in conn.execute(sql, {"status": "paid"}):
                      print(row.name, row.order_count)
            `,
            explanation: '结果行支持按列名访问（row.name）。engine 应在程序启动时创建一次并复用，它内部维护着连接池。',
            preset: { status: 'success', stdout: '张三 3\n李四 3\n王五 1\n赵六 1\n' },
          },
        ],
        tags: ['text()', '命名参数'],
      },
      {
        id: 'sql-sa-begin',
        title: 'engine.begin()：自动提交或回滚的事务',
        description: SHOP_DB_NOTE,
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'add_products.py',
            kind: 'neutral',
            language: 'python',
            filename: 'add_products.py',
            code: code`
              from sqlalchemy import create_engine, text

              engine = create_engine("sqlite:///shop.db")
              insert_product = text(
                  "INSERT INTO products (id, name, category, price) VALUES (:id, :name, :category, :price)"
              )

              with engine.begin() as conn:   # 代码块正常结束时提交，抛出异常时回滚
                  conn.execute(
                      insert_product,
                      [
                          {"id": 5, "name": "机械键盘", "category": "外设", "price": 399},
                          {"id": 6, "name": "USB 集线器", "category": "配件", "price": 89},
                      ],
                  )
                  total = conn.execute(text("SELECT COUNT(*) FROM products")).scalar_one()

              print(total)
            `,
            explanation: '传入字典列表时 SQLAlchemy 会使用驱动的批量执行接口。engine.connect() 得到的连接需要手动 conn.commit()，engine.begin() 则自动处理提交与回滚。',
            preset: { status: 'success', stdout: '6\n' },
          },
        ],
        tags: ['事务', '批量插入'],
      },
      {
        id: 'sql-sa-urls',
        title: '三种数据库的连接 URL',
        layout: 'tabs',
        variants: [
          {
            id: 'sqlite',
            label: 'SQLite',
            kind: 'dialect',
            language: 'python',
            code: code`
              from sqlalchemy import create_engine

              engine = create_engine("sqlite:///shop.db")          # 相对路径：三个斜杠
              memory_engine = create_engine("sqlite://")           # 内存数据库，适合测试
            `,
          },
          {
            id: 'postgresql',
            label: 'PostgreSQL',
            kind: 'dialect',
            language: 'python',
            code: code`
              # 先安装驱动：pip install "psycopg[binary]"
              import os

              from sqlalchemy import create_engine

              # 例如 postgresql+psycopg://app_user:密码@localhost:5432/shop
              engine = create_engine(os.environ["DATABASE_URL"], pool_pre_ping=True)
            `,
            explanation: '账号密码放在环境变量中，不要写进代码仓库。pool_pre_ping 会在取出连接前检测它是否仍然可用。',
          },
          {
            id: 'mysql',
            label: 'MySQL',
            kind: 'dialect',
            language: 'python',
            code: code`
              # 先安装驱动：pip install pymysql
              import os

              from sqlalchemy import create_engine

              # 例如 mysql+pymysql://app_user:密码@localhost:3306/shop?charset=utf8mb4
              engine = create_engine(os.environ["DATABASE_URL"], pool_recycle=3600)
            `,
            explanation: 'MySQL 会主动断开长时间空闲的连接，pool_recycle 让连接池定期更换旧连接，避免出现 MySQL server has gone away。',
          },
        ],
        tags: ['连接 URL', '驱动'],
      },
    ],
    videos: [],
    references: [
      {
        resourceId: 'res-sqlalchemy-docs',
        focus: 'SQLAlchemy Unified Tutorial 中的 Working with Transactions and the DBAPI，以及 Engine Configuration › Database URLs',
      },
      { resourceId: 'res-pg-docs', focus: '第 34 章 libpq 中的连接字符串格式（理解 URL 各部分的含义）' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '每次请求都创建新的 engine',
        description: '在函数内部调用 create_engine，每次都会新建连接池，连接数迅速耗尽，性能也很差。',
        fix: '在模块级别或应用启动时创建一个 engine，在各处复用。',
      },
      {
        title: '用 f-string 拼接 text() 中的值',
        description: 'text(f"... WHERE name = \'{name}\'") 与直接拼接字符串一样存在 SQL 注入风险，text() 并不会自动转义。',
        fix: '值一律写成 :name 占位符，通过 execute 的第二个参数传入。',
      },
    ],
    checklist: [
      { id: 'engine', text: '能用连接 URL 创建 engine 并执行带命名参数的查询' },
      { id: 'begin', text: '能用 engine.begin() 把多条写入放进同一个事务' },
    ],
  },
  {
    id: 'sql-pandas-sql',
    slug: 'pandas-sql',
    subjectId: 'sql',
    moduleId: 'sql-mod-python',
    order: 4,
    title: 'pandas 读写数据库',
    summary: '用 pd.read_sql 把查询结果直接变成 DataFrame，用 to_sql 把分析结果写回数据库，并用 chunksize 分批处理大表。',
    keyTakeaway: '筛选与聚合尽量在 SQL 中完成，只把需要的数据读进 pandas；查询条件同样通过 params 传参，不要拼接字符串。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'ecosystem',
    tags: ['pandas', 'read_sql', 'to_sql', 'chunksize', 'Python'],
    prerequisites: ['sql-python-sqlite3', 'py-pandas-basics'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-pandas-read',
        title: 'read_sql：查询结果直接成为 DataFrame',
        description: SHOP_DB_NOTE,
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'monthly_revenue.py',
            kind: 'neutral',
            language: 'python',
            filename: 'monthly_revenue.py',
            code: code`
              import sqlite3

              import pandas as pd

              conn = sqlite3.connect("shop.db")
              df = pd.read_sql(
                  """
                  SELECT o.order_date, c.city, o.amount
                  FROM orders AS o
                  JOIN customers AS c ON c.id = o.customer_id
                  WHERE o.status = ?
                  """,
                  conn,
                  params=("paid",),
                  parse_dates=["order_date"],
              )
              conn.close()

              df["month"] = df["order_date"].dt.strftime("%Y-%m")
              print(df.groupby("month")["amount"].sum())
            `,
            explanation:
              'parse_dates 把日期文本转换为 datetime 类型。params 中的值会交给 sqlite3 的 ? 占位符，与直接使用 sqlite3 时一样安全。示例库中的金额恰好都是整数，SQLite 的 NUMERIC 列会把它们存为整数，所以结果的 dtype 是 int64。',
            preset: {
              status: 'success',
              stdout: 'month\n2026-10    1216\n2026-11    1555\n2026-12     317\nName: amount, dtype: int64\n',
            },
          },
        ],
        tags: ['read_sql', 'params'],
      },
      {
        id: 'sql-pandas-to-sql',
        title: 'to_sql：把汇总结果写回数据库',
        description: SHOP_DB_NOTE,
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'city_sales.py',
            kind: 'neutral',
            language: 'python',
            filename: 'city_sales.py',
            code: code`
              import sqlite3

              import pandas as pd

              with sqlite3.connect("shop.db") as conn:
                  df = pd.read_sql(
                      "SELECT c.city, o.amount FROM orders AS o JOIN customers AS c ON c.id = o.customer_id "
                      "WHERE o.status = 'paid'",
                      conn,
                  )
                  summary = df.groupby("city", as_index=False)["amount"].sum()
                  summary.to_sql("city_sales", conn, if_exists="replace", index=False)
                  print(conn.execute("SELECT COUNT(*) FROM city_sales").fetchone()[0])
            `,
            explanation: 'if_exists="replace" 会删除并重建整张表，列类型由 pandas 推断；需要精确的类型、主键与索引时，先用 DDL 建好表，再用 if_exists="append" 写入。',
            preset: { status: 'success', stdout: '3\n' },
          },
        ],
        tags: ['to_sql'],
      },
      {
        id: 'sql-pandas-chunks',
        title: 'chunksize：分批读取大表',
        description: SHOP_DB_NOTE,
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'chunks.py',
            kind: 'neutral',
            language: 'python',
            filename: 'chunks.py',
            code: code`
              import sqlite3

              import pandas as pd

              conn = sqlite3.connect("shop.db")
              units = 0
              for chunk in pd.read_sql("SELECT order_id, quantity FROM order_items", conn, chunksize=5):
                  print(len(chunk))
                  units += chunk["quantity"].sum()
              conn.close()

              print("总件数:", units)
            `,
            explanation: '传入 chunksize 后 read_sql 返回一个迭代器，每次只把 5 行装入内存。真实场景中通常设置为数万行，用于处理无法一次性读入内存的大表。',
            preset: { status: 'success', stdout: '5\n5\n3\n总件数: 14\n' },
          },
        ],
        tags: ['chunksize', '大数据量'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-corey-pandas-io', focus: '数据库读写部分，配合本节的 read_sql 与 to_sql 示例' }],
    references: [
      { resourceId: 'res-pandas-docs', focus: 'IO tools › SQL queries（read_sql 与 to_sql）' },
      { resourceId: 'res-sqlalchemy-docs', focus: '需要连接 PostgreSQL / MySQL 时，把 engine 传给 read_sql' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '把整张表读进 pandas 再筛选',
        description: 'pd.read_sql("SELECT * FROM orders", conn) 之后再用 df[df.status == "paid"] 过滤，千万行的表会耗尽内存，网络传输也很慢。',
        fix: '在 SQL 中完成筛选、聚合与列裁剪，只读取分析所需的结果。',
      },
      {
        title: '非 SQLite 数据库直接传入 DBAPI 连接',
        description: 'pandas 只对 sqlite3 连接与 SQLAlchemy 的 engine / connection 提供完整支持，传入 psycopg、pymysql 的原生连接会收到警告，部分功能不可用。',
        fix: '连接 PostgreSQL、MySQL 时先用 SQLAlchemy 创建 engine，再把 engine 传给 read_sql 与 to_sql。',
      },
    ],
    checklist: [
      { id: 'read-sql', text: '能用 read_sql 带参数读取查询结果' },
      { id: 'to-sql', text: '能用 to_sql 把 DataFrame 写入数据库，并知道 if_exists 三种取值的区别' },
    ],
  },
];

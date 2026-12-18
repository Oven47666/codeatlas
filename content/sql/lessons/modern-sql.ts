import { code, type ILesson } from '@/types';

export const modernSqlLessons: ILesson[] = [
  {
    id: 'sql-duckdb-local-analytics',
    slug: 'duckdb-local-analytics',
    subjectId: 'sql',
    moduleId: 'sql-mod-modern',
    order: 1,
    title: 'DuckDB 本地分析：零建库直查 CSV、Parquet 与 Pandas DataFrame',
    summary: '认识嵌入式列式 OLAP 引擎 DuckDB：像 SQLite 一样零服务器开箱即用，却能以列存向量化速度直接用标准 SQL 查询本地 CSV、Parquet 文件与内存中的 Pandas DataFrame。',
    keyTakeaway:
      '单机百万至千万行数据分析不必先建库导表：用 DuckDB 一条 SQL 即可跨 CSV / Parquet / Pandas DataFrame 直接关联聚合，并导出高压缩率的 Parquet。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'ecosystem',
    stability: 'evolving',
    lastVerifiedAt: '2026-12',
    tags: ['DuckDB', 'OLAP', 'Parquet', 'CSV', 'Pandas', '本地分析'],
    prerequisites: ['sql-group-by', 'sql-cte', 'sql-pandas-sql'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-duckdb-direct-files',
        title: '无需建表导入：直接对 CSV / Parquet 与 DataFrame 执行 SQL',
        layout: 'tabs',
        variants: [
          {
            id: 'sql-cli',
            label: 'DuckDB SQL 直查文件',
            kind: 'dialect',
            language: 'sql',
            code: code`
              -- 1. 直接把本地 CSV 或 Parquet 文件路径写在 FROM 子句中查询
              SELECT city,
                     COUNT(*)              AS paid_orders,
                     ROUND(SUM(amount), 2) AS revenue
              FROM read_csv_auto('data/orders_2026.csv')
              WHERE status = 'paid'
              GROUP BY city
              ORDER BY revenue DESC;

              -- 2. 将清洗聚合后的结果一键转存为列式高压缩 Parquet 文件
              COPY (
                  SELECT * FROM read_csv_auto('data/orders_2026.csv') WHERE status = 'paid'
              ) TO 'data/paid_orders.parquet' (FORMAT PARQUET);
            `,
            explanation: 'DuckDB 采用列式向量化执行引擎，读取 Parquet 时只加载 SELECT 与 WHERE 用到的列并自动下推过滤谓词，内存占用远低于一次性把大 CSV 全读进 Pandas。',
          },
          {
            id: 'python-zero-copy',
            label: 'Python 零拷贝查询 DataFrame',
            kind: 'dialect',
            language: 'python',
            filename: 'duckdb_pandas.py',
            code: code`
              import duckdb
              import pandas as pd

              orders_df = pd.DataFrame([
                  {"id": 1, "city": "上海", "amount": 120.0, "status": "paid"},
                  {"id": 2, "city": "北京", "amount": 199.0, "status": "paid"},
                  {"id": 3, "city": "上海", "amount": 60.0, "status": "cancelled"},
              ])

              # DuckDB 可直接引用当前作用域内的 Pandas DataFrame 变量名，无需复制导入
              summary = duckdb.sql("""
                  SELECT city, COUNT(*) AS cnt, SUM(amount) AS total
                  FROM orders_df
                  WHERE status = 'paid'
                  GROUP BY city
                  ORDER BY total DESC
              """).df()
              print(summary.to_string(index=False))
            `,
            explanation: '复杂的多表条件连接和窗口函数用 SQL 写往往比多层 Pandas 链式调用更直观，算完再用 .df() 转回 DataFrame 出图。',
            preset: {
              status: 'success',
              stdout: 'city  cnt  total\n  北京    1  199.0\n  上海    1  120.0\n',
            },
          },
        ],
        tags: ['DuckDB', 'Parquet', '零拷贝'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-motherduck-duckdb', focus: '完整观看：DuckDB 本地分析 CSV、Parquet 与 DataFrame 工作流' }],
    references: [
      { resourceId: 'res-duckdb-docs', focus: 'SQL Introduction 与 Python API › Guides on Pandas' },
      { resourceId: 'res-pandas-docs', focus: 'IO tools：Parquet 与 CSV 读写对比' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '把 DuckDB 当成高并发 Web 后端的 OLTP 事务库',
        description: 'DuckDB 专为单进程嵌入式分析吞吐设计（单写多读），多进程高并发逐行 INSERT/UPDATE 会遭遇文件锁争用且性能远不如 PostgreSQL / SQLite。',
        fix: '线上高并发事务用 PostgreSQL / MySQL；离线批处理、本地探索分析、Parquet 湖仓查询才用 DuckDB。',
      },
      {
        title: '反复在几百兆的原始 CSV 上跑探索查询',
        description: '每次查 CSV 都要重新解析文本并推断类型；同一份数据转成 Parquet 后体积通常缩小 70%+ 且自带列类型与统计信息。',
        fix: '大 CSV 拿到手第一步先用 DuckDB COPY 转存为 Parquet，后续所有分析均基于 Parquet 进行。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请使用 Python duckdb 模块编写一段本地离线数据分析脚本：直接关联查询本地 orders.parquet 与内存中的 customers_df（Pandas DataFrame），先核对 JOIN 前后的订单主键粒度无膨胀，再按城市输出已支付订单数、GMV 与客单价，并将结果导出为 summary.parquet。',
      commonAiTraps: [
        'AI 常先用 pd.read_parquet 把几十 GB 文件全部读进内存再交给 DuckDB，浪费了 DuckDB 流式谓词下推的核心优势',
        'AI 常把文件路径用 Python 字符串拼接进 SQL 而不做参数化或路径白名单校验',
      ],
      reviewChecklist: [
        '确认大文件由 DuckDB SQL 直接读取（read_parquet / read_csv_auto）而非先全量读入 Pandas',
        '确认 DuckDB 仅用于分析批处理场景，未混入多进程并发写入路径',
        '确认输出前做过行数与主键去重粒度核对',
      ],
    },
    debugChallenge: {
      title: '找出这段 DuckDB + Python 脚本导致内存打满的性能反模式',
      language: 'python',
      buggyCode: code`
        import duckdb
        import pandas as pd

        # click_events.parquet 体积为 18 GB，包含 60 个字段
        events_df = pd.read_parquet("click_events.parquet")
        result = duckdb.sql("""
            SELECT page_path, COUNT(*) AS clicks
            FROM events_df
            WHERE event_date = '2026-12-14'
            GROUP BY page_path
        """).df()
      `,
      hint: '查询其实只用到了 60 列中的 2 列（page_path 和 event_date），且只查 1 天的数据，为什么要先把 18 GB 全载入 Pandas？',
      fixedCode: code`
        import duckdb

        # 直接在 DuckDB SQL 中扫描 Parquet：自动实现列裁剪（只读 2 列）与行组过滤下推（跳过非目标日期）
        result = duckdb.sql("""
            SELECT page_path, COUNT(*) AS clicks
            FROM read_parquet('click_events.parquet')
            WHERE event_date = DATE '2026-12-14'
            GROUP BY page_path
        """).df()
      `,
      explanation:
        '先 pd.read_parquet 会强制把 18 GB、60 列全部解压缩进内存直接导致 OOM；改由 DuckDB read_parquet 直查后，列裁剪 + Parquet Row Group 统计信息跳过无关数据块，峰值内存只需几十 MB。',
    },
    checklist: [
      { id: 'duckdb-positioning', text: '能说清 DuckDB（列式 OLAP）与 SQLite / PostgreSQL（行式 OLTP）的适用边界' },
      { id: 'duckdb-parquet-df', text: '能用 DuckDB 直接查询本地 CSV / Parquet 与 Pandas DataFrame' },
    ],
  },
  {
    id: 'sql-pg-jsonb-modern',
    slug: 'pg-jsonb-modern',
    subjectId: 'sql',
    moduleId: 'sql-mod-modern',
    order: 2,
    title: 'PostgreSQL 现代能力：JSONB 半结构化查询与 GIN 索引',
    summary: '主干关系字段继续用严格的关系列与外键，动态扩展属性（如埋点上下文、渠道扩展参数、模型元数据）放进 PostgreSQL 的二进制 JSONB 列，并配合 GIN 索引高效检索。',
    keyTakeaway:
      '-> 返回 JSONB 对象，->> 返回文本（比较数值前必须显式 ::numeric / ::int 转型）；高频按键值包含检索时使用 @> 运算符配合 GIN 索引，绝不把外键与核心金额塞进 JSONB。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'advanced',
    stability: 'evolving',
    lastVerifiedAt: '2026-12',
    tags: ['PostgreSQL', 'JSONB', 'GIN 索引', '半结构化数据'],
    prerequisites: ['sql-data-types', 'sql-btree-index'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-pg-jsonb-query-index',
        title: 'JSONB 提取、包含查询（@>）与 GIN 索引设计',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '核心外键塞进 JSON + 字符串比较数字',
            kind: 'bad',
            language: 'sql',
            code: code`
              -- 反模式 1：连 customer_id 与订单金额都塞进 JSONB，彻底失去外键约束与定点精度
              -- 反模式 2：->> 取出的文本直接和 '100' 按字典序比较，'25' > '100' 居然成立！
              SELECT id
              FROM event_logs
              WHERE payload ->> 'latency_ms' > '100';
            `,
            explanation: "->> 提取出的永远是 text 类型，文本比较按字符字典序逐位比对，'9' > '1000' 为真，造成极隐蔽的数据口径错误。",
          },
          {
            id: 'good',
            label: '关系主干 + JSONB 扩展 + GIN 索引',
            kind: 'good',
            language: 'sql',
            filename: 'pg_jsonb.sql',
            code: code`
              CREATE TABLE llm_traces (
                  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                  user_id    BIGINT      NOT NULL REFERENCES customers (id),
                  cost_usd   NUMERIC(10, 6) NOT NULL,
                  meta       JSONB       NOT NULL DEFAULT '{}'::jsonb,
                  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
              );

              -- 为 JSONB 包含查询（@>）建立紧凑的 jsonb_path_ops GIN 索引
              CREATE INDEX idx_llm_traces_meta_gin ON llm_traces USING GIN (meta jsonb_path_ops);

              -- 1. @> 命中 GIN 索引筛选标签；2. 数值比较前显式括号包裹并转型为 integer
              SELECT id,
                     meta ->> 'model'               AS model_name,
                     (meta ->> 'latency_ms')::int   AS latency_ms
              FROM llm_traces
              WHERE meta @> '{"provider": "openai", "cached": true}'::jsonb
                AND (meta ->> 'latency_ms')::int >= 500;
            `,
            explanation: '稳定的关联键、金额和时间仍是强类型关系列；只有随供应商不断变化的扩展字段（model、cached、latency_ms）放入 meta JSONB。',
          },
        ],
        tags: ['JSONB', 'GIN', '类型转换'],
      },
    ],
    videos: [
      { resourceId: 'res-sql-video-heima-postgresql', focus: 'JSON / JSONB 类型与索引实战章节' },
      { resourceId: 'res-sql-video-fcc-postgresql', focus: 'PostgreSQL 数据类型与扩展特性部分' },
    ],
    references: [
      { resourceId: 'res-pg-docs', focus: '8.14 节 JSON Types 与 9.16 节 JSON Functions and Operators' },
      { resourceId: 'res-modern-sql', focus: 'JSON in SQL 专题' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '用 JSON 而不是 JSONB 存储需要查询的列',
        description: 'PostgreSQL 的 JSON 类型原样存文本，每次读取都要重新解析且不支持 @> 与 GIN 索引；JSONB 存储解析后的二进制结构，读取与索引快得多。',
        fix: '除极少数必须严格保留原始键顺序与空格的审计原文外，PostgreSQL 中一律选用 JSONB。',
      },
      {
        title: '转型优先级写错：meta ->> \'count\'::int',
        description: ':: 的优先级高于 ->>，写成 meta ->> \'count\'::int 会试图先把键名 \'count\' 转成整数直接报错。',
        fix: '始终给提取表达式加圆括号后再转型：(meta ->> \'count\')::int。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请设计一张 PostgreSQL 表与查询：核心业务主键、外键、状态与金额使用强类型关系列，动态扩展属性使用 JSONB NOT NULL DEFAULT \'{}\'::jsonb；为高频键值过滤创建 USING GIN (ext jsonb_path_ops) 索引，并在查询中对 ->> 提取的数值统一加括号显式转型。',
      commonAiTraps: [
        'AI 常写出 payload->>\'price\'::numeric 漏掉外层圆括号，执行时触发 invalid input syntax for type numeric: "price"',
        'AI 常建了 GIN 索引却在 WHERE 中写 payload->>\'env\' = \'prod\'（不会走默认 GIN @> 索引），应改写为 payload @> \'{"env": "prod"}\'::jsonb 或单独建表达式 B-Tree 索引',
      ],
      reviewChecklist: [
        '确认外键、金额、时间戳保留在顶层强类型列，未塞入 JSONB',
        '确认所有 ->> 后的类型转换均带有外层圆括号 (col ->> \'key\')::type',
        '确认 WHERE 查询运算符（如 @>）与所建索引类型（GIN vs 表达式 B-Tree）匹配',
      ],
    },
    debugChallenge: {
      title: '找出这条 PostgreSQL JSONB 查询既不走 GIN 索引又算错数值的两处 Bug',
      language: 'sql',
      buggyCode: code`
        -- 已建索引：CREATE INDEX idx_orders_ext_gin ON orders USING GIN (ext);
        SELECT id, ext ->> 'coupon_amount' AS coupon
        FROM orders
        WHERE ext ->> 'channel' = 'miniapp'
          AND ext ->> 'coupon_amount' >= '50';
      `,
      hint: '1) GIN 索引响应的是哪个包含运算符？2) 字符串 \'8\' 和 \'50\' 按文本比较谁更大？',
      fixedCode: code`
        -- 1. 用 @> 包含运算符命中 GIN 索引；2. 加圆括号显式转为 numeric 再做数值大小比较
        SELECT id, (ext ->> 'coupon_amount')::numeric AS coupon
        FROM orders
        WHERE ext @> '{"channel": "miniapp"}'::jsonb
          AND (ext ->> 'coupon_amount')::numeric >= 50;
      `,
      explanation:
        'ext ->> \'channel\' = \'miniapp\' 属于文本等值提取，无法利用 JSONB GIN 索引（应改写为 ext @> \'{"channel": "miniapp"}\'::jsonb）；同时文本比较中 \'8\' >= \'50\' 为真（字符 \'8\' > \'5\'），会把 8 元小券误判为不低于 50 元的大券。',
    },
    checklist: [
      { id: 'jsonb-vs-columns', text: '能合理划分“强类型关系列”与“JSONB 动态扩展列”的边界' },
      { id: 'jsonb-gin-cast', text: '能正确使用 @> 命中 GIN 索引，并用 (col ->> \'k\')::numeric 安全转换类型' },
    ],
  },
  {
    id: 'sql-pgvector-hybrid',
    slug: 'pgvector-hybrid',
    subjectId: 'sql',
    moduleId: 'sql-mod-modern',
    order: 3,
    title: 'pgvector 向量检索与结构化混合过滤',
    summary: '在 PostgreSQL 中启用 pgvector 扩展，让知识库切片的向量（Embedding）与业务权限、租户 ID、更新时间住进同一张 ACID 事务表，一条 SQL 完成“结构化权限过滤 + 语义相似度 Top-K”。',
    keyTakeaway:
      '中小型 RAG 应用无需额外引入独立向量数据库：PostgreSQL + pgvector 消除了双库数据同步延迟与幽灵脏数据，用 <=> 余弦距离配合 HNSW 索引即可完成毫秒级混合检索。',
    difficulty: 'advanced',
    estimatedMinutes: 35,
    priority: 'ecosystem',
    stability: 'volatile',
    lastVerifiedAt: '2026-12',
    tags: ['pgvector', 'PostgreSQL', '向量检索', 'RAG', 'HNSW', '混合检索'],
    prerequisites: ['sql-pg-jsonb-modern'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-pgvector-rag-table',
        title: '启用 pgvector、创建 HNSW 索引并执行带租户隔离的 Top-K 检索',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'pgvector_hybrid.sql',
            kind: 'good',
            language: 'sql',
            filename: 'pgvector_hybrid.sql',
            sqlRun: { mode: 'other-database', dataset: 'empty', databases: ['postgresql'] },
            code: code`
              -- 1. 启用向量扩展（只需在库内执行一次）
              CREATE EXTENSION IF NOT EXISTS vector;

              -- 2. 文档切片与租户、状态、嵌入向量同表存储（维度必须与所选 Embedding 模型严格一致，如 1536）
              CREATE TABLE kb_chunks (
                  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                  tenant_id   BIGINT       NOT NULL,
                  doc_status  VARCHAR(20)  NOT NULL DEFAULT 'published',
                  content     TEXT         NOT NULL,
                  embedding   vector(1536) NOT NULL
              );

              -- 3. 创建基于余弦距离（vector_cosine_ops）的 HNSW 近似最近邻索引
              CREATE INDEX idx_kb_chunks_embedding_hnsw
              ON kb_chunks USING hnsw (embedding vector_cosine_ops);

              -- 4. 通过驱动传入同一模型生成的 1536 维查询向量 $1 和租户编号 $2
              SELECT id,
                     content,
                     ROUND((1 - (embedding <=> $1::vector))::numeric, 4) AS cosine_similarity
              FROM kb_chunks
              WHERE tenant_id = $2
                AND doc_status = 'published'
              ORDER BY embedding <=> $1::vector
              LIMIT 5;
            `,
            explanation: '<=> 计算的是余弦距离（越小越相似，ORDER BY 必须升序 ASC）；1 - 距离 即为余弦相似度。为 tenant_id 另建普通 B-Tree 索引并在 pgvector 0.8+ 中开启迭代扫描（iterative_scan），可避免高过滤比下返回结果不足 K 条。',
          },
        ],
        tags: ['pgvector', 'HNSW', '余弦距离'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-cmu-intro-db', focus: '现代数据库扩展与多模态索引相关讨论' }],
    references: [
      { resourceId: 'res-pgvector-docs', focus: 'Querying（距离运算符对照表）、HNSW 索引与 Filtering 过滤注意事项' },
      { resourceId: 'res-pg-docs', focus: 'CREATE INDEX 与扩展管理章节' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '把余弦距离 <=> 按 DESC 倒序排列',
        description: '<=> 返回的是“距离”而不是“相似度”：ORDER BY embedding <=> $1 DESC 查出来的是全库语义最不相关的 5 条垃圾片段！',
        fix: 'ORDER BY embedding <=> $1 必须使用默认的升序（ASC），并且索引的 operator class（如 vector_cosine_ops）必须与查询运算符（<=>）严格配对。',
      },
      {
        title: '更换 Embedding 模型后混存或误比不同维度的向量',
        description: '不同 Embedding 模型即使维度凑巧都是 1536，向量空间也完全不兼容，混合检索得到的相似度毫无意义。',
        fix: '表中记录 embedding_model 版本列；切换模型时必须全量重算回填向量并切换索引。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请编写 PostgreSQL + pgvector 的知识库切片建表与混合检索 SQL：包含 tenant_id 租户隔离列、doc_status 状态列与 vector(1536) 列；使用 HNSW + vector_cosine_ops 创建向量索引，并用参数化占位符按余弦距离 <=> 升序返回当前租户下的 Top-5 最相似切片，同时说明高过滤比下 pgvector iterative_scan 的配置方法。',
      commonAiTraps: [
        'AI 常把 ORDER BY embedding <=> $1 错写成 DESC，导致召回完全相反的最远向量',
        'AI 常在索引里写 vector_l2_ops（对应 <->），查询里却写 <=>（余弦距离），导致 HNSW 索引彻底失效退化为全表扫描',
      ],
      reviewChecklist: [
        '核对索引操作符类（vector_cosine_ops / vector_l2_ops）与查询运算符（<=> / <->）一一对应',
        '核对距离排序方向为升序（ASC）且带 LIMIT K',
        '核对 WHERE 子句强制绑定了 tenant_id 等多租户权限隔离条件',
      ],
    },
    debugChallenge: {
      title: '找出这条 pgvector 检索 SQL 不走 HNSW 索引且召回最差结果的两处错误',
      language: 'sql',
      buggyCode: code`
        -- 此题用独立的三维教学表，不能把三维向量传入上面的 1536 维表。
        -- 假定练习库的 demo_chunks 向量索引采用 vector_l2_ops。
        SELECT id, content
        FROM demo_chunks
        WHERE tenant_id = 42 AND doc_status = 'published'
        ORDER BY embedding <=> '[0.12, -0.05, 0.88]'::vector DESC
        LIMIT 5;
      `,
      hint: '对照索引声明的 vector_l2_ops 与查询使用的 <=> 运算符，再看一眼 ORDER BY 末尾的 DESC！',
      fixedCode: code`
        CREATE EXTENSION IF NOT EXISTS vector;
        CREATE TEMP TABLE demo_chunks(id INTEGER, content TEXT, tenant_id INTEGER, doc_status TEXT, embedding vector(3));
        INSERT INTO demo_chunks VALUES
            (1, 'A', 42, 'published', '[0.12,-0.05,0.88]'),
            (2, 'B', 42, 'draft', '[0.2,0.1,0.4]'),
            (3, 'C', 42, 'published', '[0.9,0.1,0.1]');
        CREATE INDEX idx_demo_cos ON demo_chunks USING hnsw (embedding vector_cosine_ops);
        SELECT id, content
        FROM demo_chunks
        WHERE tenant_id = 42 AND doc_status = 'published'
        ORDER BY embedding <=> '[0.12, -0.05, 0.88]'::vector ASC
        LIMIT 5;
      `,
      explanation:
        '第一处：HNSW 索引声明的是 L2 欧氏距离（vector_l2_ops，对应 <->），查询写余弦距离（<=>）会导致优化器无法使用该索引；第二处：距离越小代表越相似，写 DESC 会把最不相关的记录排在最前面。',
    },
    checklist: [
      { id: 'pgvector-ops', text: '能正确配对 pgvector 距离运算符（<=> / <->）与 HNSW 索引操作符类' },
      { id: 'hybrid-filter', text: '能写出结合租户权限 WHERE 过滤与向量距离升序 Top-K 的混合检索语句' },
    ],
  },
  {
    id: 'sql-ai-schema-semantics',
    slug: 'ai-schema-semantics',
    subjectId: 'sql',
    moduleId: 'sql-mod-modern',
    order: 4,
    title: '面向 AI 的 Schema 注释规范：Text-to-SQL 语义层与结果对账',
    summary: '大模型写错业务 SQL，八成不是不会语法，而是不知道表的粒度、金额单位（分还是元）、状态码枚举与剔除退款口径；用数据库 COMMENT 与语义视图喂清上下文，并用对账查询验收结果。',
    keyTakeaway:
      '给 AI 开放取数能力的三板斧：1) COMMENT ON 写明表粒度、枚举值与金额单位；2) 把核心口径封装成语义视图（Semantic View）屏蔽底层复杂连接；3) 交付数字前必跑行数粒度与总计对账 SQL。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'advanced',
    stability: 'evolving',
    lastVerifiedAt: '2026-12',
    tags: ['Text-to-SQL', 'COMMENT ON', '语义层', '数据对账', '表粒度'],
    prerequisites: ['sql-views', 'sql-join-fanout'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'sql-schema-comments-for-ai',
        title: '面向人与 AI 共读的 DDL 注释与语义层视图',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '缩写裸表（AI 只能靠猜）',
            kind: 'bad',
            language: 'sql',
            code: code`
              CREATE TABLE t_ord (
                  id   BIGINT PRIMARY KEY,
                  uid  BIGINT,
                  amt  INT,          -- 其实是“分”，AI 默认当成“元”直接求和，报表夸大 100 倍！
                  st   SMALLINT,     -- 1/2/3/9 分别代表什么？AI 猜 st = 1 是已支付，实际 2 才是！
                  flag SMALLINT      -- 其实是软删除标记 is_deleted，AI 漏过滤把脏数据全算进去
              );
            `,
            explanation: '含义模糊的缩写列与魔法数字，会让 Text-to-SQL 以极自信的语气算出差 100 倍的错账，而且 SQL 语法完全合法不报错。',
          },
          {
            id: 'good',
            label: '结构化 COMMENT + 口径语义视图',
            kind: 'good',
            language: 'sql',
            filename: 'semantic_layer.sql',
            code: code`
              -- 1. 在系统目录中固化表粒度、枚举字典与单位注释（元数据提取工具会自动喂给 AI）
              COMMENT ON TABLE orders IS '客户订单主表。表粒度：每笔订单恰好 1 行（主键 id）。计算净GMV必须限定 status = ''paid''。';
              COMMENT ON COLUMN orders.amount IS '订单实付金额，单位：人民币元（NUMERIC(10,2)），不含已退款订单的扣减。';
              COMMENT ON COLUMN orders.status IS '订单状态枚举：paid=已支付（计入GMV）, cancelled=已取消, refunded=已全额退款。';

              -- 2. 为高频取数暴露预对齐口径的只读语义视图，减少 AI 现场拼多表 JOIN 的翻车概率
              CREATE VIEW v_paid_order_facts AS
              SELECT o.id          AS order_id,
                     o.order_date,
                     c.id          AS customer_id,
                     c.city        AS customer_city,
                     o.amount      AS paid_amount_yuan
              FROM orders AS o
              JOIN customers AS c ON c.id = o.customer_id
              WHERE o.status = 'paid';
            `,
            explanation: '把“哪些状态算成交、单位是元还是分、软删除怎么剔除”收敛进语义视图与字段注释，AI 与新入职分析师都能一次写出同口径 SQL。',
          },
        ],
        tags: ['COMMENT ON', '语义层', 'Text-to-SQL'],
      },
      {
        id: 'sql-ai-output-reconcile',
        title: '验收 AI 生成 SQL 的三行黄金对账法',
        description: '基于课程 shop.sql 示例库可直接运行：对比明细聚合之和与主表净销售额是否完全吻合。',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'reconcile_ai_sql.sql',
            kind: 'neutral',
            language: 'sql',
            filename: 'reconcile_ai_sql.sql',
            code: code`
              -- 对账：订单主表已支付总额 vs 明细表成交额汇总，差值 diff 必须为 0
              SELECT (SELECT COUNT(*) FROM orders WHERE status = 'paid') AS expected_paid_orders,
                     (SELECT SUM(amount) FROM orders WHERE status = 'paid') AS order_table_gmv,
                     (
                         SELECT SUM(oi.quantity * oi.unit_price)
                         FROM order_items AS oi
                         JOIN orders AS o ON o.id = oi.order_id
                         WHERE o.status = 'paid'
                     ) AS item_table_gmv;
            `,
            explanation: '无论 AI 生成了多复杂的窗口函数或多表报表，先把所有分组的金额加总，回对单表无 JOIN 的基准 GMV（这里是 3088.00）；一旦对不上，九成是连接发生了行数膨胀或漏了状态过滤。',
            preset: {
              status: 'success',
              table: {
                columns: ['expected_paid_orders', 'order_table_gmv', 'item_table_gmv'],
                rows: [[8, 3088, 3088]],
              },
            },
          },
        ],
        tags: ['数据对账', '结果验收'],
      },
    ],
    videos: [{ resourceId: 'res-sql-video-alex-eda', focus: '拿到业务表先核对表粒度、状态枚举与基准总计的方法' }],
    references: [
      { resourceId: 'res-pg-docs', focus: 'SQL Commands › COMMENT 语法说明' },
      { resourceId: 'res-mode-sql', focus: '验证多表关联与聚合口径一致性的分析实践' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: 'AI 生成的 SQL 语法能跑通就直接把数字发给老板',
        description: 'SQL 不报错只代表语法合法，完全不代表口径正确（漏过滤测试账号、金额分没除以 100、一对多连接膨胀 3 倍都不会报错）。',
        fix: '所有关键报表数字必须执行“单表基准总额 vs 报表各分组小计之和”交叉对账。',
      },
      {
        title: '把几百张底层中间临时表全部塞进 Text-to-SQL 上下文',
        description: '上下文塞满命名近似的废弃表与中间表，既浪费 Token 又极大增加 AI 选错表的概率。',
        fix: '只向 AI 暴露经过认证的 10～30 张核心事实视图/维度表，并附上清晰的列注释与 3～5 条标准口径示例 SQL。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请基于以下表结构与口径编写 SQL，并同时附带一条独立的数据对账查询：\n- 表结构与粒度：[粘贴带 COMMENT 的 CREATE TABLE / VIEW 定义]\n- 业务口径：仅统计 status = \'paid\' 且未软删除记录，金额单位说明，时间区间采用左闭右开 [start, end)\n- 对账要求：额外输出一条不带复杂一对多 JOIN 的单表基准总计查询，用于验证主查询各分组汇总之和无行数膨胀。',
      commonAiTraps: [
        'AI 在未知枚举取值时会臆测 status = \'completed\' 或 status = 1，导致查出 0 行或漏算数据',
        'AI 常忽略软删除列（deleted_at IS NULL）或把以“分”存储的整数金额直接当“元”展示',
      ],
      reviewChecklist: [
        '核对表粒度：主查询分组前的基表或连接后 COUNT(*) 与 COUNT(DISTINCT 主键) 是否符合预期',
        '核对口径三要素：状态过滤（paid）、单位换算（分/元）、时间边界（左闭右开 + 时区）',
        '跑通单表基准总额对账 SQL，确认报表分项加总等于单表基准值',
      ],
    },
    debugChallenge: {
      title: '找出这段 AI 生成的“各城市月度 GMV 报表”算大金额并漏掉最后一天的两处口径事故',
      language: 'sql',
      buggyCode: code`
        -- 背景：orders 表含 status ('paid'/'cancelled'/'refunded')，created_at 为带时分秒的时间戳
        SELECT c.city,
               SUM(o.amount) AS dec_gmv
        FROM customers AS c
        JOIN orders      AS o  ON o.customer_id = c.id
        JOIN order_items AS oi ON oi.order_id = o.id
        WHERE o.created_at BETWEEN '2026-12-01' AND '2026-12-31'
        GROUP BY c.city;
      `,
      hint: '1) 报表根本没用到 order_items 的列，为什么要 JOIN 它？JOIN 后 o.amount 发生了什么？2) 12 月 31 日下午 15:00 的订单能命中 BETWEEN 吗？还有 status 呢？',
      fixedCode: code`
        SELECT c.city,
               SUM(o.amount) AS dec_gmv
        FROM customers AS c
        JOIN orders AS o ON o.customer_id = c.id
        WHERE o.status = 'paid'
          AND o.created_at >= '2026-12-01'
          AND o.created_at <  '2027-01-01'
        GROUP BY c.city;
      `,
      explanation:
        '这正是 Text-to-SQL 最典型的三连暗坑：1) 多余地 JOIN 了多侧明细表 order_items，导致含多件商品的订单金额被重复累加（行数膨胀）；2) 漏了 status = \'paid\' 把取消单和退款单全算进 GMV；3) 对时间戳列用 BETWEEN \'2026-12-01\' AND \'2026-12-31\' 漏掉了 12 月 31 日 00:00:00 之后全天的订单。',
    },
    checklist: [
      { id: 'write-ai-comments', text: '能用 COMMENT ON 与语义视图把表粒度、枚举字典和单位口径写清楚' },
      { id: 'reconcile-ai-query', text: '能用单表基准总额对账法验收 AI 生成的多表统计 SQL' },
    ],
  },
];

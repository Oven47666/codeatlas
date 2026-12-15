import { code, type ILesson } from '@/types';

export const dataLessons: ILesson[] = [
  {
    id: 'py-pandas-basics',
    slug: 'pandas-basics',
    subjectId: 'python',
    moduleId: 'py-mod-data',
    order: 1,
    title: 'pandas 入门：读取、筛选与分组汇总',
    summary: '用 DataFrame 读取 CSV，按条件筛选行、选择列，再用 groupby 完成按维度的分组汇总。',
    keyTakeaway:
      'pandas 的核心是按列的向量化运算：先想清楚“对哪一列做什么”，用布尔索引筛选、groupby + agg 汇总，避免逐行 for 循环。',
    plainIntro: {
      analogy: '如果说标准库 csv 是把表格一行行拆开手工算账，pandas 的 DataFrame 就是程序里的可编程 Excel：一整列同时加减筛选、按城市一键透视汇总，写一遍脚本就能每周自动复跑。',
      definition: 'pandas 以二维表格 DataFrame 与单列 Series 为核心，通过列级向量化表达式、.loc[行条件, 列名] 布尔索引与 groupby(...).agg(...) 命名聚合高效完成表格筛选与分组统计。',
    },
    keyTerms: ['py-term-dependency', 'py-term-dict', 'py-term-list', 'py-term-bool'],
    depthGuide: [
      { topic: 'read_csv、布尔索引筛选与 .loc[行条件, 列名] 选择/赋值', depth: 'master', note: '彻底告别 iterrows 逐行循环与链式索引 df[...][...] = ...' },
      { topic: 'groupby(..., as_index=False).agg(新列名=(原列, 聚合)) 命名聚合', depth: 'master', note: '日常出汇总报表最清晰稳妥的写法' },
      { topic: '理解向量化按列计算为什么比 Python 逐行循环快上百倍', depth: 'understand', note: '养成“先想列运算、后想循环”的思维习惯' },
      { topic: 'read_csv 的各种解析选项（dtype、parse_dates、thousands）', depth: 'lookup', note: '遇到奇葩格式 CSV（如前导零订单号、千分位逗号）时查文档' },
      { topic: '编写多维度分组汇总与排名报表链式代码', depth: 'delegate', note: '让 AI 写完链式汇总后，人工核对汇总前后总行数与总金额是否守恒' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-csv-json', relation: '上一阶段理解了 CSV 的纯文本本质与编码，pandas 把读写和数值类型推断打包成一行 read_csv' },
        { lessonId: 'py-dict-set', relation: '用字典构造 DataFrame，且 groupby 替代了手写字典循环累加' },
      ],
      usedIn: [
        { scenario: '下一课处理真实业务表中的缺失值、类型错乱与重复记录', lessonId: 'py-pandas-cleaning' },
        { scenario: '阶段综合实战：读取并汇总门店销售明细表', caseId: 'py-case-store-sales-cleanup' },
        { scenario: '进阶学习多表 merge 关联与 pivot_table 交叉透视', lessonId: 'py-pandas-merge-pivot' },
      ],
    },
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    priority: 'core',
    stability: 'evolving',
    lastVerifiedAt: '2026-12',
    tags: ['pandas', 'DataFrame', 'groupby', '数据清洗', 'CSV'],
    prerequisites: ['py-csv-json'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-pandas-basics.md',
    codeSnippets: [
      {
        id: 'py-pandas-groupby',
        title: '按城市汇总订单',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'city_summary.py',
            kind: 'neutral',
            language: 'python',
            filename: 'city_summary.py',
            highlightLines: [9, 10, 11],
            code: code`
              import pandas as pd

              orders = pd.DataFrame({
                  "city": ["上海", "北京", "上海", "深圳", "北京"],
                  "amount": [120.0, 85.5, 60.0, 230.0, 40.0],
              })

              summary = (
                  orders.groupby("city", as_index=False)
                  .agg(order_count=("amount", "size"), total=("amount", "sum"))
                  .sort_values("total", ascending=False)
              )
              print(summary)
            `,
            explanation: 'agg 的“新列名=(原列, 聚合函数)”写法叫命名聚合，一步得到列名清晰的结果表；as_index=False 让 city 保留为普通列。',
            preset: {
              status: 'success',
              table: {
                columns: ['city', 'order_count', 'total'],
                rows: [
                  ['深圳', 1, '230.0'],
                  ['上海', 2, '180.0'],
                  ['北京', 2, '125.5'],
                ],
              },
            },
          },
        ],
        tags: ['groupby', 'agg'],
      },
      {
        id: 'py-pandas-filter',
        title: '筛选金额不低于 100 的订单',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '逐行循环',
            kind: 'bad',
            language: 'python',
            code: code`
              import pandas as pd

              orders = pd.DataFrame({
                  "city": ["上海", "北京", "上海", "深圳"],
                  "amount": [120.0, 85.5, 60.0, 230.0],
              })

              big = []
              for _, row in orders.iterrows():
                  if row["amount"] >= 100:
                      big.append(row["city"])
              print(big)
            `,
            explanation: 'iterrows 每一行都要构造一个 Series，数据量到几十万行时会慢上百倍，代码也更长。',
            preset: { status: 'success', stdout: "['上海', '深圳']\n" },
          },
          {
            id: 'good',
            label: '布尔索引',
            kind: 'good',
            lineNotes: [
              { line: 1, why: '按社区通用惯例把 pandas 简写为 pd 导入。', ifRemoved: '第 3 行报 NameError: name \'pd\' is not defined。' },
              {
                line: 3,
                endLine: 6,
                why: '用“列名 → 值列表”字典创建 4 行 2 列的示例订单表 DataFrame。',
                ifRemoved: '第 8 行找不到 orders，报 NameError。',
              },
              {
                line: 8,
                why: 'orders["amount"] >= 100 一次生成整列布尔掩码，.loc[行条件, "city"] 一步完成过滤行与选列，再转成普通 Python 列表。',
                ifRemoved: '第 9 行找不到 big，报 NameError。',
              },
              { line: 9, why: '打印符合大额条件的城市列表 [\'上海\', \'深圳\']。', ifRemoved: '程序静默结束，看不到筛选结果。' },
            ],
            language: 'python',
            code: code`
              import pandas as pd

              orders = pd.DataFrame({
                  "city": ["上海", "北京", "上海", "深圳"],
                  "amount": [120.0, 85.5, 60.0, 230.0],
              })

              big = orders.loc[orders["amount"] >= 100, "city"].tolist()
              print(big)
            `,
            explanation: 'orders["amount"] >= 100 一次比较整列得到布尔序列，.loc[行条件, 列名] 同时完成筛选行与选择列。',
            preset: { status: 'success', stdout: "['上海', '深圳']\n" },
          },
        ],
        tags: ['布尔索引', '向量化'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-pandas', focus: '完整观看，跟着视频把每个 groupby 例子敲一遍' },
      { resourceId: 'res-py-video-heima-pandas', focus: 'DataFrame 的创建、筛选与分组章节' },
    ],
    references: [{ resourceId: 'res-pandas-docs', focus: 'Getting started › 10 minutes to pandas' }],
    caseIds: ['py-case-store-sales-cleanup'],
    pitfalls: [
      {
        title: '链式索引赋值没有生效',
        description:
          'df[df["amount"] > 100]["tag"] = "big" 修改的是临时副本，原表不会变化：pandas 2.x 会给出 SettingWithCopyWarning，启用写时复制的新版本则始终不生效。',
        fix: '用一次 .loc 同时完成筛选与赋值：df.loc[df["amount"] > 100, "tag"] = "big"。',
      },
      {
        title: '读取中文 CSV 报 UnicodeDecodeError',
        description: 'Excel 在中文 Windows 上导出的 CSV 往往是 GBK 编码，直接 read_csv 会按 UTF-8 解码而报错。',
        fix: '确认来源编码后显式指定，例如 pd.read_csv(path, encoding="gbk")；带 BOM 的 UTF-8 文件使用 encoding="utf-8-sig"。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请使用 pandas 2.x 习惯用法完成订单 CSV 的筛选与按城市分组汇总：1) 过滤和条件赋值一律使用 .loc[cond, col]，禁止链式索引 df[cond][col] = ... 与 iterrows()；2) 多条件组合使用 & / | 且每个子条件加圆括号；3) 汇总使用 groupby(..., as_index=False).agg(新列名=(原列, 聚合函数)) 命名聚合；4) 对可能含前导零的编号列在 read_csv 时显式指定 dtype=str。',
      commonAiTraps: [
        'AI 极常写出 df[df["amount"] > 100]["tier"] = "大额" 链式赋值（在 pandas 2.x/3.x 写时复制下根本改不到原表），或者在多条件过滤里忘了给每个比较式加括号而触发 TypeError',
        'AI 常忘记给编号/邮编/手机号列指定 dtype=str，read_csv 自动把 "00123" 吃成整数 123 导致丢掉前导零',
      ],
      reviewChecklist: [
        '全文检查不存在 df[...][...] = ... 链式赋值与无意义的 iterrows() 循环',
        '检查组合布尔条件使用 & / |（而非 and / or）且每段条件都用圆括号包住',
        '核对汇总表各组订单数之和与原表过滤后的 len(df) 严丝合缝',
      ],
    },
    debugChallenge: {
      title: '找出这段 pandas 筛选并打标脚本里的两处典型报错/失效陷阱',
      language: 'python',
      buggyCode: code`
        import pandas as pd

        df = pd.DataFrame({
            "city": ["上海", "北京", "上海", "深圳"],
            "amount": [120.0, 85.5, 60.0, 230.0],
        })

        # 陷阱 1：筛选上海且金额 >= 100
        sh_big = df[df["city"] == "上海" and df["amount"] >= 100]
        # 陷阱 2：给金额 >= 100 的行打上大额标签
        df[df["amount"] >= 100]["tier"] = "大额"
        print(df)
      `,
      hint: '1) 对整列布尔 Series 做“且”运算能用 Python 的 and 吗？2) df[cond]["tier"] = ... 改的是原表还是临时副本？',
      fixedCode: code`
        import pandas as pd

        df = pd.DataFrame({
            "city": ["上海", "北京", "上海", "深圳"],
            "amount": [120.0, 85.5, 60.0, 230.0],
        })

        sh_big = df.loc[(df["city"] == "上海") & (df["amount"] >= 100)]
        df["tier"] = "普通"
        df.loc[df["amount"] >= 100, "tier"] = "大额"
        print(sh_big)
        print(df)
      `,
      explanation:
        '第一处：两个布尔 Series 不能用 Python 标量运算符 and，会抛 ValueError: The truth value of a Series is ambiguous，必须改用按位运算符 & 并给每个条件加括号；第二处：链式索引 df[cond]["tier"] = ... 在 pandas 2.x 会告警、在 CoW 模式下完全失效，必须改用一步到位的 df.loc[cond, "tier"] = "大额"。',
    },
    checklist: [
      { id: 'filter-rows', text: '能用布尔索引与 .loc 筛选行并选择列' },
      { id: 'groupby-agg', text: '能用 groupby + 命名聚合写出按维度汇总的统计表' },
    ],
  },
  {
    id: 'py-pandas-cleaning',
    slug: 'pandas-cleaning',
    subjectId: 'python',
    moduleId: 'py-mod-data',
    order: 2,
    title: 'pandas 数据清洗：缺失值、类型、重复与文本',
    summary: '把业务系统导出的“脏数据”整理成可分析的表：统一文本、转换数值与日期类型、处理缺失值、删除重复行。',
    keyTakeaway:
      '清洗按固定顺序进行：先看数据（info / isna().sum()），再转类型、统一文本、处理缺失、去重；每一步都写成可重复执行的代码，而不是在 Excel 里手工修改。',
    plainIntro: {
      analogy: '数据清洗像洗菜切配：先摊开看哪些菜烂了（info / isna().sum()），再摘掉坏叶、洗去泥沙、切整齐（去空格、转类型、补缺失、去重），最后才下锅汇总；写成脚本后下周来一筐新菜还能一键重跑。',
      definition: '围绕缺失值（isna / dropna / fillna）、类型强制转换（to_numeric(errors="coerce") / to_datetime）、文本标准化（.str.strip / replace）与去重（drop_duplicates）建立顺序明确、可复现的清洗流水线。',
    },
    keyTerms: ['py-term-type', 'py-term-string', 'py-term-float', 'py-term-bool'],
    depthGuide: [
      { topic: '先探查（dtypes / isna().sum()），再按“去空格→转类型→去重→处理缺失”清洗', depth: 'master', note: '顺序反了会导致“张三”和“张三 ”去不掉重、或数字列按字符串排序' },
      { topic: '用 isna() 识别缺失值，彻底放弃 == None / == NaN', depth: 'master', note: '理解 mean() 跳过 NaN 与 fillna(0) 后的口径差异' },
      { topic: 'pd.to_numeric(..., errors="coerce") 转换后核对新增的 NaN 行', depth: 'understand', note: '防止“1,200”或“¥99”被默默变成 NaN 却浑然不知' },
      { topic: '.str 正则提取、pd.to_datetime(format=...) 与 Categorical 内存优化', depth: 'lookup', note: '碰到混杂多种日期格式或复杂文本拆分时查 pandas 文档' },
      { topic: '为一份字段混乱的真实导出表编写可复跑的链式清洗函数', depth: 'delegate', note: '让 AI 写清洗管道并附带每步前后行数对比日志，亲自抽查被删除与被转 NaN 的原始脏行' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-pandas-basics', relation: '上一课学会了读取与分组汇总，但真实业务表必须先洗干净才能算出靠谱的汇总数' },
        { lessonId: 'py-strings', relation: 'pandas 的 .str.strip()、.str.lower() 与字符串方法一一对应，只是作用在整列上' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：把门店脏销售表清洗成可对账的标准汇总报表', caseId: 'py-case-store-sales-cleanup' },
        { scenario: '清洗完成后再按主键与维表 merge 合并，避免脏键关联不上或行数膨胀', lessonId: 'py-pandas-merge-pivot' },
        { scenario: '全知识实战：批量清洗多张 Excel 工作表并导出汇总报表', caseId: 'py-case-multi-sheet-cleaning' },
      ],
    },
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    priority: 'core',
    stability: 'evolving',
    lastVerifiedAt: '2026-12',
    tags: ['pandas', '数据清洗', '缺失值', '去重', '类型转换'],
    prerequisites: ['py-pandas-basics'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-pandas-cleaning.md',
    codeSnippets: [
      {
        id: 'py-pandas-clean-pipeline',
        title: '一条链完成会员订单清洗',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'clean_orders.py',
            kind: 'neutral',
            language: 'python',
            filename: 'clean_orders.py',
            code: code`
              import pandas as pd

              raw = pd.DataFrame({
                  "name": [" 张三", "李四 ", "王五", "李四 ", None],
                  "city": ["上海", "北京", "shanghai", "北京", "深圳"],
                  "amount": ["120", "85.5", "", "85.5", "60"],
                  "order_date": ["2026-12-01", "2026-12-03", "2026-12-03", "2026-12-03", "2026-12-05"],
              })

              clean = (
                  raw.dropna(subset=["name"])
                  .assign(
                      name=lambda df: df["name"].str.strip(),
                      city=lambda df: df["city"].replace({"shanghai": "上海"}),
                      amount=lambda df: pd.to_numeric(df["amount"], errors="coerce"),
                      order_date=lambda df: pd.to_datetime(df["order_date"]),
                  )
                  .drop_duplicates()
                  .fillna({"amount": 0})
              )
              print(clean)
            `,
            highlightLines: [11, 15, 16, 18],
            explanation:
              '没有姓名的记录无法归属，直接删除；to_numeric(errors="coerce") 把空字符串等无法解析的值变成 NaN，再统一补 0；两条完全相同的李四订单只保留一条。',
            preset: {
              status: 'success',
              table: {
                columns: ['name', 'city', 'amount', 'order_date'],
                rows: [
                  ['张三', '上海', '120.0', '2026-12-01'],
                  ['李四', '北京', '85.5', '2026-12-03'],
                  ['王五', '上海', '0.0', '2026-12-03'],
                ],
              },
            },
          },
        ],
        tags: ['assign', 'to_numeric', 'drop_duplicates'],
      },
      {
        id: 'py-pandas-isna',
        title: '判断缺失值',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '== None',
            kind: 'bad',
            language: 'python',
            code: code`
              import pandas as pd

              df = pd.DataFrame({"amount": [120.0, None, 60.0]})
              print((df["amount"] == None).sum())
              print(len(df[df["amount"] != None]))
            `,
            explanation: 'pandas 用 NaN 表示缺失的数值，NaN 与任何值比较都不相等：== None 一个也找不出来，!= None 则把缺失行也算了进去。',
            preset: { status: 'success', stdout: '0\n3\n' },
          },
          {
            id: 'good',
            label: 'isna / fillna',
            kind: 'good',
            lineNotes: [
              { line: 1, why: '导入 pandas。', ifRemoved: '第 3 行报 NameError。' },
              { line: 3, why: '构造含 1 个缺失值（自动转为 NaN）的示例金额表。', ifRemoved: '下面三行找不到 df，报 NameError。' },
              { line: 4, why: 'isna() 返回逐行布尔掩码，.sum() 把 True 当 1 计数，准确统计出 1 个缺失值。', ifRemoved: '无法提前知道这一列到底缺了多少行。' },
              { line: 5, why: 'mean() 默认跳过 NaN，只用有效行 (120 + 60) / 2 算出 90.0。', ifRemoved: '看不到“跳过缺失”口径下的均值。' },
              { line: 6, why: 'fillna(0) 把缺失显式补 0 后再求均值，(120 + 0 + 60) / 3 = 60.0，直观对比口径差异。', ifRemoved: '看不出是否补 0 对统计结果的巨大影响。' },
            ],
            language: 'python',
            code: code`
              import pandas as pd

              df = pd.DataFrame({"amount": [120.0, None, 60.0]})
              print(df["amount"].isna().sum())
              print(df["amount"].mean())
              print(df["amount"].fillna(0).mean())
            `,
            explanation:
              'isna() 是判断缺失的唯一可靠方式。注意 mean() 默认跳过缺失值，得到 90.0；把缺失当作 0 时平均值是 60.0。缺失值怎么处理是业务决定，要写进清洗说明。',
            preset: { status: 'success', stdout: '1\n90.0\n60.0\n' },
          },
        ],
        tags: ['isna', 'NaN'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-pandas-cleaning', focus: '完整观看' },
      { resourceId: 'res-py-video-heima-pandas', focus: '缺失值与重复值处理章节' },
    ],
    references: [
      { resourceId: 'res-pandas-docs', focus: 'User Guide › Working with missing data 与 Working with text data' },
    ],
    caseIds: ['py-case-store-sales-cleanup', 'py-case-multi-sheet-cleaning'],
    pitfalls: [
      {
        title: '数字列被读成了字符串',
        description: '列里混入了“-”“暂无”或千分位逗号，read_csv 把整列识别为 object 类型，sum() 得到的是字符串拼接或直接报错。',
        fix: '先用 df.dtypes 检查类型；用 pd.to_numeric(..., errors="coerce") 转换，再检查产生了多少 NaN，确认没有误伤正常数据。',
      },
      {
        title: '去重前没有统一文本',
        description: '“李四”和“李四 ”、“上海”和“shanghai”在 drop_duplicates 看来是不同的值，重复记录删不干净。',
        fix: '先 str.strip()、统一大小写与别名映射，再去重；必要时用 subset 参数指定判断重复的关键列。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请用 pandas 编写一个幂等、可审计的数据清洗函数：1) 按“文本去空格与标准化 → 去除千分位/货币符号后再 to_numeric(errors="coerce") → 日期解析 → 按业务主键去重 → 按明确口径处理缺失值”的顺序执行；2) 禁止使用 == None 判断缺失值，也禁止未经统计直接全表 fillna(0) 或 dropna()；3) 打印或返回一份清洗审计摘要（原始行数、解析失败转 NaN 行数、剔除重复行数、最终有效行数）。',
      commonAiTraps: [
        'AI 常直接调用 df.dropna() 把整张表里只要任意一列（如可选备注列）为空的行全部删光，导致业务核心数据腰斩',
        'AI 对带千分位逗号或人民币符号的金额（"¥1,280.00"）直接跑 to_numeric(errors="coerce") 而不先清洗符号，结果把大额订单全悄悄变成了 NaN',
      ],
      reviewChecklist: [
        '确认 dropna() 指定了 subset=[关键业务列]，没有因可选备注为空误删整行',
        '确认 to_numeric(errors="coerce") 前已剥离货币符号与千分位逗号，且打印了无法解析的原始值抽样',
        '确认文本标准化（strip / 大小写 / 别名映射）排在 drop_duplicates() 之前',
      ],
    },
    debugChallenge: {
      title: '找出这段销售表清洗脚本为什么把唯一的大额订单删丢了，且重复记录没去干净',
      language: 'python',
      buggyCode: code`
        import pandas as pd

        raw = pd.DataFrame({
            "order_id": ["O1", "O1 ", "O2"],
            "amount": ["120.0", "120.0", "1,280.0"],
            "note": ["加急", "加急", None],
        })

        clean = (
            raw.drop_duplicates(subset=["order_id"])
            .assign(amount=lambda d: pd.to_numeric(d["amount"], errors="coerce"))
            .dropna()
        )
        print(clean)
      `,
      hint: '1) "O1" 和 "O1 " 在去重前去掉空格了吗？2) "1,280.0" 带逗号直接 to_numeric 会变成什么？3) 末尾不带 subset 的 dropna() 对 note 为 None 的 O2 做了什么？',
      fixedCode: code`
        import pandas as pd

        raw = pd.DataFrame({
            "order_id": ["O1", "O1 ", "O2"],
            "amount": ["120.0", "120.0", "1,280.0"],
            "note": ["加急", "加急", None],
        })

        clean = (
            raw.assign(
                order_id=lambda d: d["order_id"].astype(str).str.strip(),
                amount=lambda d: pd.to_numeric(
                    d["amount"].astype(str).str.replace(",", "", regex=False).str.strip(),
                    errors="coerce",
                ),
            )
            .drop_duplicates(subset=["order_id"])
            .dropna(subset=["order_id", "amount"])
        )
        print(clean)
      `,
      explanation:
        '原脚本连踩三坑：1) 未先对 order_id 做 .str.strip() 就去重，导致 "O1" 与 "O1 " 被当成两笔不同订单保留；2) "1,280.0" 含千分位逗号未剥离就被 coerce 成了 NaN；3) 末尾无参 dropna() 连可选备注列 note 也一刀切，就算金额没变 NaN，O2 也会因为 note 是 None 被误删！',
    },
    checklist: [
      { id: 'inspect', text: '能用 info、dtypes、isna().sum() 快速摸清数据质量' },
      { id: 'convert-types', text: '能把文本列转换为数值与日期类型' },
      { id: 'missing-dup', text: '能按业务规则处理缺失值并删除重复行' },
    ],
  },
  {
    id: 'py-pandas-merge-pivot',
    slug: 'pandas-merge-pivot',
    subjectId: 'python',
    moduleId: 'py-mod-data',
    order: 3,
    title: 'pandas 多表合并与透视表',
    summary: '用 merge 按键关联两张表（对应 SQL 的 JOIN），用 concat 纵向拼接同结构的表，用 pivot_table 生成交叉汇总报表。',
    keyTakeaway:
      'merge 前想清楚连接键与连接方式，并用 validate 参数声明一对一或多对一关系；合并后检查行数是否变化，避免因重复键导致数据被放大。',
    difficulty: 'intermediate',
    estimatedMinutes: 45,
    priority: 'ecosystem',
    tags: ['pandas', 'merge', 'concat', 'pivot_table', '透视表'],
    prerequisites: ['py-pandas-cleaning'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-pandas-merge',
        title: '给订单补上用户所在城市',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'merge_users.py',
            kind: 'neutral',
            language: 'python',
            filename: 'merge_users.py',
            code: code`
              import pandas as pd

              orders = pd.DataFrame({"order_id": ["A1", "A2", "A3"], "user_id": [1, 2, 9], "amount": [120.0, 85.5, 60.0]})
              users = pd.DataFrame({"user_id": [1, 2, 3], "city": ["上海", "北京", "深圳"]})

              merged = orders.merge(users, on="user_id", how="left", validate="many_to_one", indicator=True)
              print(merged)
            `,
            highlightLines: [6],
            explanation:
              'how="left" 保留全部订单，找不到用户的城市为 NaN；validate="many_to_one" 在用户表出现重复 user_id 时直接报错；indicator=True 增加 _merge 列，标出每行的匹配情况。',
            preset: {
              status: 'success',
              table: {
                columns: ['order_id', 'user_id', 'amount', 'city', '_merge'],
                rows: [
                  ['A1', 1, '120.0', '上海', 'both'],
                  ['A2', 2, '85.5', '北京', 'both'],
                  ['A3', 9, '60.0', 'NaN', 'left_only'],
                ],
              },
            },
          },
        ],
        tags: ['merge', 'validate'],
      },
      {
        id: 'py-pandas-pivot',
        title: '城市 × 月份销售额透视表',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'pivot_report.py',
            kind: 'neutral',
            language: 'python',
            filename: 'pivot_report.py',
            code: code`
              import pandas as pd

              sales = pd.DataFrame({
                  "month": ["11月", "11月", "12月", "12月", "12月", "12月"],
                  "city": ["上海", "北京", "上海", "上海", "北京", "深圳"],
                  "amount": [120.0, 85.5, 60.0, 230.0, 40.0, 99.9],
              })

              report = sales.pivot_table(index="city", columns="month", values="amount", aggfunc="sum", fill_value=0)
              print(report)
            `,
            explanation:
              'index 决定行、columns 决定列、values 与 aggfunc 决定格子里放什么；深圳 11 月没有销售记录，fill_value=0 把空格子补成 0。结果按城市名排序。',
            preset: {
              status: 'success',
              table: {
                columns: ['city', '11月', '12月'],
                rows: [
                  ['上海', '120.0', '290.0'],
                  ['北京', '85.5', '40.0'],
                  ['深圳', '0.0', '99.9'],
                ],
              },
            },
          },
        ],
        tags: ['pivot_table'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-corey-pandas', focus: '系列中合并与透视相关的分集' }],
    references: [
      { resourceId: 'res-pandas-docs', focus: 'User Guide › Merge, join, concatenate and compare 与 Reshaping and pivot tables' },
    ],
    caseIds: ['py-case-multi-sheet-cleaning'],
    pitfalls: [
      {
        title: '连接键重复导致行数膨胀',
        description: '右表的 user_id 有重复时，左表的每一行会与所有匹配行组合，合并后的金额合计比原来多出好几倍。',
        fix: '合并时传入 validate="many_to_one"，合并后比较行数；先在右表上 drop_duplicates("user_id") 或聚合到唯一键。',
      },
      {
        title: '连接键类型不一致',
        description: '一张表的 user_id 是整数，另一张是字符串，merge 报错或匹配结果为空。',
        fix: '合并前用 astype 把两侧的键转换为相同类型，并顺手 strip 掉字符串键的空白。',
      },
    ],
    checklist: [
      { id: 'merge-how', text: '能根据需求选择 inner / left / outer 合并方式' },
      { id: 'merge-validate', text: '能用 validate 与 indicator 检查合并质量' },
      { id: 'pivot', text: '能用 pivot_table 生成交叉汇总报表' },
    ],
  },
  {
    id: 'py-numpy',
    slug: 'numpy',
    subjectId: 'python',
    moduleId: 'py-mod-data',
    order: 4,
    title: 'NumPy：数组与向量化计算',
    summary: 'ndarray 是同类型元素的多维数组，支持整体运算、布尔筛选与广播；pandas 的底层计算也建立在 NumPy 之上。',
    keyTakeaway:
      '把“对每个元素做同样的事”写成对整个数组的一次运算，由底层 C 代码完成循环；数组元素类型固定，整数运算要注意 dtype 与溢出。',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    priority: 'ecosystem',
    tags: ['NumPy', 'ndarray', '向量化', '广播', 'dtype'],
    prerequisites: ['py-pandas-basics'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-numpy-vectorize',
        title: '整体运算与布尔筛选',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'arrays.py',
            kind: 'neutral',
            language: 'python',
            filename: 'arrays.py',
            code: code`
              import numpy as np

              prices = np.array([199.0, 59.0, 899.0])
              quantities = np.array([2, 3, 1])

              print(prices * quantities)
              print((prices * quantities).sum())
              print(prices[prices > 100])
              print(np.where(prices > 100, "大件", "小件"))
            `,
            explanation:
              '两个形状相同的数组逐元素相乘；prices > 100 得到布尔数组，用它做索引即可筛选；np.where 相当于向量化的 if / else。',
            preset: {
              status: 'success',
              stdout: "[398. 177. 899.]\n1474.0\n[199. 899.]\n['大件' '小件' '大件']\n",
            },
          },
        ],
        tags: ['向量化', 'np.where'],
      },
      {
        id: 'py-numpy-loop-vs-vector',
        title: '计算 1 到 100 万的平方和',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: 'Python 循环',
            kind: 'bad',
            language: 'python',
            code: code`
              import numpy as np

              numbers = np.arange(1, 1_000_001, dtype=np.int64)
              total = 0
              for n in numbers:
                  total += n * n
              print(total)
            `,
            explanation: '在 Python 层逐个取出数组元素，每次都要创建一个 NumPy 标量对象，比纯 Python 列表还慢。',
            preset: { status: 'success', stdout: '333333833333500000\n' },
          },
          {
            id: 'good',
            label: '向量化',
            kind: 'good',
            language: 'python',
            code: code`
              import numpy as np

              numbers = np.arange(1, 1_000_001, dtype=np.int64)
              print((numbers ** 2).sum())
            `,
            explanation: '平方与求和都在底层一次完成，通常快两个数量级。显式指定 dtype=np.int64，避免在默认整数为 32 位的环境中溢出。',
            preset: { status: 'success', stdout: '333333833333500000\n' },
          },
        ],
        tags: ['性能', 'dtype'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-fcc-numpy', focus: '数组创建、索引与数学运算部分' }],
    references: [{ resourceId: 'res-numpy-docs', focus: 'NumPy: the absolute basics for beginners' }],
    caseIds: [],
    pitfalls: [
      {
        title: '整数溢出没有任何提示',
        description: '数组的 dtype 是 int32 时，超过约 21 亿的结果会悄悄回绕成负数，不会像 Python 整数那样自动变大。',
        fix: '涉及大数的计算显式使用 int64 或 float64，并在结果明显异常时检查 arr.dtype。',
      },
      {
        title: '切片得到的是视图而不是副本',
        description: 'part = arr[:3] 之后修改 part，原数组 arr 也跟着改变。',
        fix: '需要独立数据时使用 arr[:3].copy()。',
      },
    ],
    checklist: [
      { id: 'array-ops', text: '能用数组整体运算替代 for 循环' },
      { id: 'bool-index', text: '能用布尔数组与 np.where 做条件筛选与赋值' },
      { id: 'dtype', text: '能说明 dtype 对内存与溢出的影响' },
    ],
  },
  {
    id: 'py-openpyxl-excel',
    slug: 'openpyxl-excel',
    subjectId: 'python',
    moduleId: 'py-mod-data',
    order: 5,
    title: 'openpyxl：读写 Excel 与单元格样式',
    summary: 'pandas 擅长计算，openpyxl 负责 Excel 文件本身：多工作表、单元格样式、列宽与公式。',
    keyTakeaway: '算数用 pandas，排版用 openpyxl：先用 pandas 得到结果表，再用 openpyxl 调整格式交付给业务同事。',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    priority: 'ecosystem',
    tags: ['openpyxl', 'Excel', '办公自动化', '报表'],
    prerequisites: ['py-pandas-basics'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-openpyxl-write',
        title: '生成带表头样式与合计公式的报表',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'build_report.py',
            kind: 'neutral',
            language: 'python',
            filename: 'build_report.py',
            code: code`
              from openpyxl import Workbook
              from openpyxl.styles import Font, PatternFill

              wb = Workbook()
              ws = wb.active
              ws.title = "城市汇总"
              ws.append(["城市", "订单数", "销售额"])
              for row in [("深圳", 1, 230.0), ("上海", 2, 180.0), ("北京", 2, 125.5)]:
                  ws.append(row)

              header_fill = PatternFill(fill_type="solid", start_color="DDEBF7")
              for cell in ws[1]:
                  cell.font = Font(bold=True)
                  cell.fill = header_fill
              ws.column_dimensions["A"].width = 12
              ws["C5"] = "=SUM(C2:C4)"

              wb.save("city_summary.xlsx")
              print(ws.max_row, ws.max_column)
            `,
            explanation: '公式以字符串写入单元格，由 Excel 打开文件时计算；ws[1] 取第一行的全部单元格，用于批量设置表头样式。',
            preset: { status: 'success', stdout: '5 3\n' },
          },
        ],
        tags: ['openpyxl', '样式', '公式'],
      },
      {
        id: 'py-excel-multi-sheet',
        title: 'pandas 一次写入多个工作表',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'export_sheets.py',
            kind: 'neutral',
            language: 'python',
            filename: 'export_sheets.py',
            code: code`
              import pandas as pd

              summary = pd.DataFrame({"city": ["上海", "北京"], "total": [180.0, 125.5]})
              detail = pd.DataFrame({"order_id": ["A1", "A2", "A3"], "city": ["上海", "北京", "上海"]})

              with pd.ExcelWriter("report.xlsx", engine="openpyxl") as writer:
                  summary.to_excel(writer, sheet_name="汇总", index=False)
                  detail.to_excel(writer, sheet_name="明细", index=False)

              sheets = pd.read_excel("report.xlsx", sheet_name=None)
              print(list(sheets), len(sheets["明细"]))
            `,
            explanation: 'ExcelWriter 在一个文件里写入多个工作表；read_excel 的 sheet_name=None 一次读回全部工作表，得到“表名 → DataFrame”的字典。',
            preset: { status: 'success', stdout: "['汇总', '明细'] 3\n" },
          },
        ],
        tags: ['ExcelWriter', '多工作表'],
      },
    ],
    videos: [],
    references: [
      { resourceId: 'res-openpyxl-docs', focus: 'Tutorial 与 Working with styles 两章' },
      { resourceId: 'res-pandas-docs', focus: 'API 参考 › pandas.ExcelWriter 与 read_excel' },
    ],
    caseIds: ['py-case-multi-sheet-cleaning'],
    pitfalls: [
      {
        title: '读取公式单元格得到的是公式文本',
        description: 'load_workbook 默认返回公式字符串（例如 =SUM(C2:C4)），而不是计算后的数值。',
        fix: '需要计算结果时使用 load_workbook(path, data_only=True)；注意只有被 Excel 打开并保存过的文件才缓存了计算值。',
      },
      {
        title: '文件在 Excel 中打开时写入失败',
        description: 'Windows 上 Excel 会锁定正在打开的文件，脚本保存时报 PermissionError: [Errno 13] Permission denied。',
        fix: '先关闭 Excel 中的文件；定时任务可以把输出文件名加上日期，避免覆盖正在查看的报表。',
      },
    ],
    checklist: [
      { id: 'pandas-vs-openpyxl', text: '能说明 pandas 与 openpyxl 在报表流程中的分工' },
      { id: 'style-header', text: '能为表头设置加粗与底色，并写入合计公式' },
      { id: 'multi-sheet', text: '能把多张结果表写入同一个 Excel 文件的不同工作表' },
    ],
  },
  {
    id: 'py-visualization',
    slug: 'visualization',
    subjectId: 'python',
    moduleId: 'py-mod-data',
    order: 6,
    title: '数据可视化：matplotlib 与 plotly',
    summary: 'matplotlib 生成适合放进报告的静态图片，plotly 生成可缩放、悬停查看数值的交互式图表；根据交付场景选择。',
    keyTakeaway:
      '先确定图表要回答的问题，再选图形：趋势用折线、对比用柱状、占比慎用饼图；坐标轴、标题与单位一个都不能少，中文显示需要提前配置字体。',
    difficulty: 'intermediate',
    estimatedMinutes: 45,
    priority: 'ecosystem',
    tags: ['matplotlib', 'plotly', '可视化', '图表'],
    prerequisites: ['py-pandas-basics'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-matplotlib-bar',
        title: '各城市销售额柱状图',
        layout: 'tabs',
        variants: [
          {
            id: 'matplotlib',
            label: 'matplotlib',
            kind: 'neutral',
            language: 'python',
            filename: 'bar_chart.py',
            code: code`
              import matplotlib.pyplot as plt

              plt.rcParams["font.sans-serif"] = ["Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC"]
              plt.rcParams["axes.unicode_minus"] = False   # 负号正常显示

              cities = ["深圳", "上海", "北京"]
              totals = [230.0, 180.0, 125.5]

              fig, ax = plt.subplots(figsize=(6, 4))
              ax.bar(cities, totals, color="#4C72B0")
              ax.set_title("12 月各城市销售额")
              ax.set_ylabel("销售额（元）")
              ax.bar_label(ax.containers[0], fmt="%.1f")
              fig.tight_layout()
              fig.savefig("city_sales.png", dpi=150)
            `,
            highlightLines: [3, 9],
            explanation: '使用 fig, ax = plt.subplots() 的面向对象写法，图表多起来时也不会互相干扰；savefig 保存图片，适合放进邮件或 PPT。',
          },
          {
            id: 'plotly',
            label: 'plotly',
            kind: 'neutral',
            language: 'python',
            filename: 'bar_chart_plotly.py',
            code: code`
              import pandas as pd
              import plotly.express as px

              df = pd.DataFrame({"city": ["深圳", "上海", "北京"], "total": [230.0, 180.0, 125.5]})
              fig = px.bar(df, x="city", y="total", text_auto=".1f", title="12 月各城市销售额",
                           labels={"city": "城市", "total": "销售额（元）"})
              fig.write_html("city_sales.html", include_plotlyjs=True)
            `,
            explanation: 'plotly.express 直接接收 DataFrame；include_plotlyjs=True 把脚本库嵌入 HTML，离线打开也能交互。',
          },
        ],
        tags: ['柱状图', 'savefig'],
      },
      {
        id: 'py-plot-trend',
        title: '用折线图展示每日趋势',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'trend.py',
            kind: 'neutral',
            language: 'python',
            filename: 'trend.py',
            code: code`
              import matplotlib.pyplot as plt
              import pandas as pd

              daily = pd.DataFrame({
                  "date": pd.date_range("2026-12-01", periods=7, freq="D"),
                  "orders": [32, 41, 38, 55, 61, 47, 52],
              })
              daily["ma3"] = daily["orders"].rolling(3).mean()   # 3 日移动平均

              fig, ax = plt.subplots(figsize=(7, 4))
              ax.plot(daily["date"], daily["orders"], marker="o", label="每日订单")
              ax.plot(daily["date"], daily["ma3"], linestyle="--", label="3 日均线")
              ax.legend()
              fig.autofmt_xdate()
              fig.savefig("trend.png", dpi=150)
            `,
            explanation: 'pandas 的 rolling 计算移动平均，平滑掉单日波动；autofmt_xdate 自动旋转日期刻度，避免文字重叠。',
          },
        ],
        tags: ['折线图', '移动平均'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-corey-matplotlib', focus: '柱状图与折线图两集' }],
    references: [
      { resourceId: 'res-matplotlib-docs', focus: 'Quick start guide 与 Plot types' },
      { resourceId: 'res-plotly-python-docs', focus: 'Plotly Express 与 Interactive HTML Export' },
    ],
    caseIds: ['py-case-sales-dashboard'],
    pitfalls: [
      {
        title: '中文显示为方块',
        description: 'matplotlib 默认字体不包含中文字形，标题和坐标轴上的中文全部显示成方框，并伴随 Glyph missing 警告。',
        fix: '设置 plt.rcParams["font.sans-serif"] 为系统中存在的中文字体列表，并把 axes.unicode_minus 设为 False。',
      },
      {
        title: '在循环中反复调用 plt.plot',
        description: '使用 pyplot 的全局状态画多张图时，后一张图会叠加在前一张上，导出的图片越来越乱。',
        fix: '每张图用 fig, ax = plt.subplots() 新建，保存后调用 plt.close(fig) 释放。',
      },
    ],
    checklist: [
      { id: 'chart-choice', text: '能根据要表达的问题选择合适的图表类型' },
      { id: 'matplotlib-oo', text: '能用 fig, ax 写法绘制并保存带中文标题的图表' },
      { id: 'plotly-html', text: '能用 plotly 导出可离线打开的交互式 HTML' },
    ],
  },
];

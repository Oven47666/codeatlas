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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: 'DataFrame 像程序里的一张 Excel 工作表：有表头、有行号，每一列装同一类数据。向量化运算像用印章一次盖满一整排格子，而不是拿笔一格一格地写；groupby 像把小票按城市分成几摞，再对每一摞分别求和。',
      definition: 'pandas 的 DataFrame 是带行索引和列名的二维表。用布尔索引与 .loc 筛选行、选择列；整列运算是向量化的，不需要逐行循环；groupby 加命名聚合完成分组汇总；修改数据要用一次 .loc 同时指定行条件和列，避免链式索引赋值。',
    },
    keyTerms: ['py-term-dataframe', 'py-term-boolean-indexing', 'py-term-vectorization'],
    depthGuide: [
      { topic: 'read_csv 读取数据，并用 head、shape、dtypes、info 检查', depth: 'master' },
      { topic: '布尔索引与 .loc 筛选；组合条件用 & | ~ 并加括号', depth: 'master' },
      { topic: 'groupby + 命名聚合写出汇总表', depth: 'master' },
      { topic: '向量化为什么快，以及按索引对齐', depth: 'understand' },
      { topic: '其余上百个方法与参数', depth: 'lookup', note: '用时查 pandas 官方文档' },
      { topic: '把复杂的报表需求翻译成 pandas 代码', depth: 'delegate', note: '让 AI 写完后，用分组结果之和与原表总数对账' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-csv-json', relation: 'read_csv 代替逐行读取 CSV，并自动推断数字类型' },
        { lessonId: 'py-dict-set', relation: '分组汇总与用字典分组计数是同一个思路' },
      ],
      usedIn: [
        { scenario: '真实数据要先清洗再分析', lessonId: 'py-pandas-cleaning' },
        { scenario: '多表合并与透视表', lessonId: 'py-pandas-merge-pivot' },
        { scenario: '阶段综合实战：按门店和月份汇总销售额', caseId: 'py-case-store-sales-cleanup' },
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
            lineNotes: [
              {
                line: 1,
                why: '导入 pandas，约定的简称是 pd。',
                ifRemoved: '第 3 行报 NameError: name \'pd\' is not defined。',
              },
              {
                line: 3,
                endLine: 6,
                why: '用字典构造 DataFrame：键是列名，值是这一列的数据，两列长度必须相同。',
                ifRemoved: '后面的分组找不到 orders，报 NameError。',
              },
              {
                line: 8,
                endLine: 9,
                why: '括号让长长的方法链可以分行书写；第一步按 city 分组，as_index=False 让 city 保留为普通列，而不是变成索引。',
                ifRemoved: '删掉第 9 行，链条的第一步没了，第 10 行以点号开头，运行前就报 SyntaxError。',
              },
              {
                line: 10,
                why: '命名聚合：order_count 统计每组的行数，total 对金额求和。',
                ifRemoved: '分组对象没有经过聚合就去排序，报 AttributeError：分组对象没有 sort_values 方法。',
              },
              { line: 11, why: '按总金额从高到低排序。', ifRemoved: '结果按分组键的默认顺序排列，总金额最高的城市不再排在最前面。' },
              { line: 13, why: '打印汇总表。', ifRemoved: '程序照常运行，但什么也不显示。' },
            ],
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
      specPrompt: '请用 pandas 读取 orders.csv（列：order_id, city, category, amount, status），只统计 status 为 paid 的订单，按 city 汇总订单数与金额合计，按金额降序输出。要求：用布尔索引筛选，组合条件用 & 并给每个条件加括号；用 groupby(..., as_index=False).agg(命名聚合)；不使用 iterrows 或逐行 for 循环；修改数据一律用一次 .loc；最后打印“汇总金额之和”与“筛选后金额之和”以便对账。',
      commonAiTraps: ['AI 用 iterrows() 逐行循环处理数据，代码又长又慢', 'AI 写出 df[df["amount"] > 100]["tag"] = "大额" 这样的链式赋值，原表根本没有被修改'],
      reviewChecklist: [
        '检查是否存在 iterrows、apply(axis=1) 这类逐行处理，能否改成整列运算',
        '检查赋值是否都写成了 df.loc[条件, 列] = 值',
        '检查分组结果的合计是否等于筛选后原表的合计',
      ],
    },
    debugChallenge: {
      title: '为什么给大额订单打的标签没有出现在表里',
      language: 'python',
      buggyCode: code`
        import pandas as pd

        orders = pd.DataFrame({"order_id": ["A1", "A2", "A3"], "amount": [120.0, 85.5, 230.0]})
        orders["tag"] = "普通"
        orders[orders["amount"] >= 100]["tag"] = "大额"
        print(orders["tag"].tolist())
      `,
      hint: 'orders[条件] 返回的是原表本身，还是一张新的临时表？标签被写到了哪张表上？',
      fixedCode: code`
        import pandas as pd

        orders = pd.DataFrame({"order_id": ["A1", "A2", "A3"], "amount": [120.0, 85.5, 230.0]})
        orders["tag"] = "普通"
        orders.loc[orders["amount"] >= 100, "tag"] = "大额"
        print(orders["tag"].tolist())
      `,
      explanation:
        'orders[条件] 先筛选出一张临时的新表，后面的 ["tag"] = "大额" 写在了这张临时表上，原表的标签全部还是“普通”。pandas 2.x 会给出 SettingWithCopyWarning，启用写时复制的新版本中这种写法则始终不生效。用一次 .loc[行条件, 列名] 同时指定行和列，修改才会落在原表上，结果为 [\'大额\', \'普通\', \'大额\']。',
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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '数据清洗像做菜前的择菜洗菜：去掉黄叶（缺失）、洗掉泥沙（多余的空格）、把大小不一的切成统一规格（类型和写法），重复买的菜只留一份，之后才能下锅分析。',
      definition: '清洗按固定顺序进行：先用 info、isna().sum()、duplicated().sum() 看清问题，再统一文本（.str.strip、别名映射）、转换类型（to_numeric、to_datetime）、按业务规则处理缺失值（dropna、fillna），最后去重并复核每一步的行数变化。判断缺失只能用 isna()。',
    },
    keyTerms: ['py-term-data-cleaning', 'py-term-nan', 'py-term-dataframe'],
    depthGuide: [
      { topic: '先看数据：info、dtypes、isna().sum()、duplicated().sum()', depth: 'master' },
      { topic: '统一文本之后再去重', depth: 'master' },
      { topic: 'to_numeric(errors="coerce") 之后检查新增了多少缺失值', depth: 'master' },
      { topic: 'NaN、None、NaT 与 pd.NA 的区别', depth: 'understand' },
      { topic: 'fillna、dropna、replace 的更多参数，以及日期格式代码', depth: 'lookup' },
      { topic: '为一份新的脏数据写清洗脚本', depth: 'delegate', note: '让 AI 写完后，要求它在每一步打印行数和缺失数，对照“对账表”逐步检查' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-pandas-basics', relation: '筛选、新增列与分组的基本操作' },
        { lessonId: 'py-strings', relation: '.str 访问器的方法与字符串方法一一对应' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：清洗门店销售表并按月汇总', caseId: 'py-case-store-sales-cleanup' },
        { scenario: '清洗干净的表才能正确合并', lessonId: 'py-pandas-merge-pivot' },
        { scenario: '画图之前先保证数据干净', lessonId: 'py-visualization' },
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
              { line: 1, why: '导入 pandas。', ifRemoved: '第 3 行报 NameError: name \'pd\' is not defined。' },
              {
                line: 3,
                why: '构造一列金额，None 在数值列中被转换为缺失值 NaN。',
                ifRemoved: '后面三行都报 NameError: name \'df\' is not defined。',
              },
              {
                line: 4,
                why: 'isna() 逐个判断是否缺失，sum() 把 True 当作 1 累加，得到缺失值的个数。',
                ifRemoved: '少了缺失个数这一行，无法确认数据里有多少缺失值。',
              },
              { line: 5, why: 'mean() 默认跳过缺失值：(120 + 60) / 2 = 90.0。', ifRemoved: '少了“跳过缺失值”口径的平均数。' },
              {
                line: 6,
                why: '先把缺失值填为 0 再求平均：(120 + 0 + 60) / 3 = 60.0。',
                ifRemoved: '少了“缺失视为 0”口径的平均数，无法对比两种口径的差异。',
              },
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
      specPrompt: '请用 pandas 写一段可重复执行的清洗脚本：输入 raw.csv（列：member, city, amount, order_date）。规则：1) member 为空的行删除；2) member、city 去掉两端空格，city 的别名用字典统一（shanghai → 上海）；3) amount 去掉千分位逗号后用 to_numeric(errors="coerce") 转换，缺失填 0；4) 日期统一分隔符后用 format 明确解析；5) 统一格式之后再 drop_duplicates。每一步结束后打印行数与 amount 的缺失数。',
      commonAiTraps: [
        'AI 先 drop_duplicates 再统一文本，“李四”和“李四 ”被当成两个人，重复记录删不干净',
        'AI 用 df["amount"] == None 或 == np.nan 找缺失值，一个也找不到',
      ],
      reviewChecklist: ['检查去重是否放在统一文本、转换类型之后', '检查 errors="coerce" 之后是否统计了新增的缺失值数量', '检查每一步的行数变化是否都能说出原因'],
    },
    debugChallenge: {
      title: '为什么去重之后，李四的订单还是算了两次',
      language: 'python',
      buggyCode: code`
        import pandas as pd

        raw = pd.DataFrame({
            "member": ["李四 ", "李四", "王五"],
            "amount": [85.5, 85.5, 60.0],
        })

        clean = raw.drop_duplicates()
        clean = clean.assign(member=clean["member"].str.strip())
        print(len(clean), clean["amount"].sum())
      `,
      hint: 'drop_duplicates 执行的那一刻，“李四 ”和“李四”是同一个值吗？',
      fixedCode: code`
        import pandas as pd

        raw = pd.DataFrame({
            "member": ["李四 ", "李四", "王五"],
            "amount": [85.5, 85.5, 60.0],
        })

        clean = raw.assign(member=raw["member"].str.strip())
        clean = clean.drop_duplicates()
        print(len(clean), clean["amount"].sum())
      `,
      explanation:
        'drop_duplicates 只删除完全相同的行。去重时“李四 ”还带着空格，和“李四”是两个不同的值，两行都被保留下来，金额被重复计算。先统一文本、再去重，结果才是 2 行、合计 145.5 元。清洗的顺序本身就是规则的一部分。',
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

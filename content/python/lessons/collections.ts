import { code, type ILesson } from '@/types';

export const collectionsLessons: ILesson[] = [
  {
    id: 'py-list-tuple',
    slug: 'list-tuple',
    subjectId: 'python',
    moduleId: 'py-mod-collections',
    order: 1,
    title: '列表与元组',
    summary: '列表是可变的有序序列，支持增删改与排序；元组是不可变的有序序列，适合表示一条结构固定的记录。',
    keyTakeaway:
      '需要增删元素用列表，表示“一组含义固定的值”（坐标、数据库的一行）用元组；sorted() 返回新列表，list.sort() 原地排序并返回 None。',
    plainIntro: {
      analogy: '列表像一排可以随时加格子、换物品的活页夹；元组像压好膜的证件卡，格子数量和内容一经确定就不再改动，用来打包一组含义固定的值。',
      definition: 'list 是有序可变的序列，支持追加、删除、切片与原地排序；tuple 是有序不可变的序列，适合表示固定结构记录并支持一次解包多个变量。',
    },
    keyTerms: ['py-term-list', 'py-term-index-slice', 'py-term-method', 'py-term-loop'],
    depthGuide: [
      { topic: '列表的增删改查、切片与元组解包', depth: 'master', note: '日常脚本里组织多条记录的最基础操作' },
      { topic: 'sorted(items, key=...) 与 list.sort() 的返回值区别', depth: 'master', note: '牢记 list.sort() 返回 None，绝不赋给变量' },
      { topic: '何时用列表、何时用元组表达数据结构', depth: 'understand', note: '同类元素集合用列表，异构固定字段用元组' },
      { topic: 'list 的全部方法与 operator.itemgetter 排序写法', depth: 'lookup', note: '按需查阅官方文档或速查表' },
      { topic: '复杂多字段混合升降序的排序键编写', depth: 'delegate', note: '让 AI 写排序逻辑后，准备 4–5 条含并列值的样例打印核对顺序' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-strings', relation: '列表与元组沿用了字符串学过的索引、负索引与左闭右开切片规则' },
        { lessonId: 'py-control-flow', relation: '常用 for 循环配合 enumerate 遍历列表元素' },
      ],
      usedIn: [
        { scenario: '配合字典与集合实现按字段分组、去重与高频计数', lessonId: 'py-dict-set' },
        { scenario: '用列表推导式一行完成过滤与映射', lessonId: 'py-comprehensions' },
        { scenario: '阶段综合实战：存放拆分出的工单标签并按频次排序', caseId: 'py-case-ticket-keywords' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['list', 'tuple', '切片', 'sorted', '解包'],
    prerequisites: ['py-control-flow'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-list-tuple.md',
    codeSnippets: [
      {
        id: 'py-list-ops',
        title: '列表的增删查与切片',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'list_ops.py',
            kind: 'neutral',
            language: 'python',
            filename: 'list_ops.py',
            code: code`
              scores = [88, 72, 95]
              scores.append(60)          # 末尾追加
              scores.insert(0, 100)      # 在下标 0 处插入
              scores.remove(72)          # 删除第一个等于 72 的元素
              last = scores.pop()        # 弹出并返回最后一个元素

              print(scores, last)
              print(scores[1:], scores[::-1])
              print(len(scores), max(scores), 95 in scores)
            `,
            explanation: '切片 [起点:终点:步长] 总是返回新列表；步长为 -1 时得到倒序副本，原列表不变。',
            preset: { status: 'success', stdout: '[100, 88, 95] 60\n[88, 95] [95, 88, 100]\n3 100 True\n' },
          },
        ],
        tags: ['append', 'pop', '切片'],
      },
      {
        id: 'py-sort-by-key',
        title: '按价格排序商品',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '接住 sort() 的返回值',
            kind: 'bad',
            language: 'python',
            code: code`
              products = [("键盘", 199), ("鼠标", 59), ("显示器", 1299)]
              by_price = products.sort(key=lambda item: item[1])
              print(by_price)
            `,
            explanation: 'list.sort() 直接修改原列表并返回 None，by_price 拿到的是 None。',
            preset: { status: 'success', stdout: 'None\n' },
          },
          {
            id: 'good',
            label: 'sorted + key',
            kind: 'good',
            lineNotes: [
              {
                line: 1,
                why: '用“列表里放元组”表示一组结构固定的商品记录：(商品名, 价格)。',
                ifRemoved: '第 2 行找不到 products，报 NameError。',
              },
              {
                line: 2,
                why: 'sorted() 返回新列表而不改动原列表；key 指定按每项下标 1（价格）排序，reverse=True 表示从高到低。',
                ifRemoved: '第 3 行找不到 by_price，报 NameError。',
              },
              {
                line: 3,
                why: '遍历时直接用元组解包把每一项拆成 name 和 price 两个有意义的变量，比 item[0]/item[1] 清晰得多。',
                ifRemoved: '第 4 行失去循环上下文，直接报 IndentationError。',
              },
              {
                line: 4,
                why: '按降序依次输出商品名称与价格。',
                ifRemoved: '循环空转（且语法不完整，缺循环体语句会报 IndentationError）。',
              },
            ],
            language: 'python',
            code: code`
              products = [("键盘", 199), ("鼠标", 59), ("显示器", 1299)]
              by_price = sorted(products, key=lambda item: item[1], reverse=True)
              for name, price in by_price:   # 元组解包
                  print(name, price)
            `,
            explanation: 'key 接收一个函数，告诉 sorted 用每个元素的哪一部分比较；lambda item: item[1] 表示按元组的第二项（价格）排序。',
            preset: { status: 'success', stdout: '显示器 1299\n键盘 199\n鼠标 59\n' },
          },
        ],
        tags: ['sorted', 'lambda', '解包'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-lists', focus: '列表与元组部分' },
      { resourceId: 'res-py-video-heima-basics', focus: '数据容器：列表与元组章节' },
    ],
    references: [{ resourceId: 'res-py-docs-zh', focus: '教程第 5 章「数据结构」5.1–5.3 节' }],
    caseIds: [],
    pitfalls: [
      {
        title: 'list.sort() 的返回值是 None',
        description: '把 items.sort() 的结果赋给变量或直接 return，得到的都是 None。',
        fix: '需要保留原列表时用 sorted(items) 生成新列表；只想原地排序时单独写一行 items.sort()。',
      },
      {
        title: '用乘法创建嵌套列表',
        description: '[[0] * 3] * 3 创建的三行其实是同一个列表对象，修改一行会让三行同时变化。',
        fix: '用推导式为每一行创建独立的列表：[[0] * 3 for _ in range(3)]。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请用 Python 编写一个纯函数，对商品元组列表 (sku, name, price, stock) 按指定字段排序并返回前 N 条：要求不修改调用方传入的原列表（使用 sorted 而非原地 sort），明确写出多字段排序键，并处理空列表与 N 大于列表长度的边界。',
      commonAiTraps: [
        'AI 常写出 return items.sort(key=...)，因为 list.sort() 返回 None 导致下游直接报 TypeError',
        'AI 初始化二维列表时常写 [[0] * cols] * rows，造成所有行共享同一内存引用，改一格牵连整列',
      ],
      reviewChecklist: [
        '检查是否有变量接收了 .sort()、.append()、.reverse() 等原地修改方法的返回值（均为 None）',
        '检查是否错误地用乘法复制嵌套可变列表（如 [[]] * n）',
        '检查对未知长度列表取下标（如 items[0]）前是否做好了空列表判断',
      ],
    },
    debugChallenge: {
      title: '找出这段“生成 3×3 棋盘并按价格排序”代码里的两个经典列表陷阱',
      language: 'python',
      buggyCode: code`
        board = [["-"] * 3] * 3
        board[0][0] = "X"
        print(board)

        prices = [199, 59, 1299]
        top_prices = prices.sort(reverse=True)
        print("最高价：", top_prices[0])
      `,
      hint: '1) 为什么改了第 0 行第 0 列，三行的第 0 列都变成了 "X"？2) prices.sort() 返回的是列表还是 None？',
      fixedCode: code`
        board = [["-"] * 3 for _ in range(3)]
        board[0][0] = "X"
        print(board)

        prices = [199, 59, 1299]
        top_prices = sorted(prices, reverse=True)
        print("最高价：", top_prices[0])
      `,
      explanation:
        '第一处：[["-"] * 3] * 3 只是把同一个内层列表的引用复制了 3 份，改 board[0][0] 会同时改掉三行；改用列表推导式才能为每行创建独立列表。第二处：list.sort() 原地排序并返回 None，访问 top_prices[0] 会直接抛 TypeError，改用 sorted() 才会返回排好序的新列表。',
    },
    checklist: [
      { id: 'list-crud', text: '能对列表完成追加、插入、删除与切片' },
      { id: 'sorted-key', text: '能用 sorted 与 key 参数按指定字段排序' },
      { id: 'tuple-unpack', text: '能用元组解包一次取出多个值' },
    ],
  },
  {
    id: 'py-dict-set',
    slug: 'dict-set',
    subjectId: 'python',
    moduleId: 'py-mod-collections',
    order: 2,
    title: '字典与集合',
    summary: '字典按键快速查找值，是处理 JSON、计数与分组的主力；集合自动去重，并支持交集、并集与差集运算。',
    keyTakeaway:
      '按键查找用字典，判断“是否出现过”和去重用集合，两者的查找平均都是常数时间；读取可能不存在的键用 dict.get(键, 默认值)。',
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '字典像通讯录：按名字直接翻到电话号码，不用从第一页开始找。集合像签到表：只关心“谁来过”，同一个人签两次也只算一次。',
      definition: 'dict 保存“键: 值”对，按键查找平均是常数时间；set 保存不重复的元素，用于去重和判断成员是否存在。读取可能不存在的键用 dict.get(键, 默认值)。',
    },
    keyTerms: ['py-term-dict', 'py-term-set', 'py-term-hashable'],
    depthGuide: [
      { topic: '按键读写与 dict.get(键, 默认值)', depth: 'master' },
      { topic: '计数与分组两个模式', depth: 'master', note: '数据统计类脚本中最常见的两种写法' },
      { topic: '用集合去重与判断“是否出现过”', depth: 'master' },
      { topic: '为什么键必须可哈希', depth: 'understand', note: '知道列表不能当键、元组可以' },
      { topic: 'Counter、defaultdict 与字典合并语法', depth: 'lookup' },
      { topic: '多层嵌套字典的整理与转换', depth: 'delegate', note: '让 AI 写转换代码，再挑两三条真实数据打印转换前后的结构核对' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-list-tuple', relation: '列表按位置找元素，字典按名字找元素；两者经常配合使用，例如“城市 → 订单列表”的分组' },
        { lessonId: 'py-control-flow', relation: '计数和分组都是在 for 循环里逐个累加' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：统计客服工单中各关键词出现的次数', caseId: 'py-case-ticket-keywords' },
        { scenario: 'json.load 读出来的数据就是字典和列表的组合', lessonId: 'py-csv-json' },
        { scenario: '调用网络接口拿到 JSON 响应后，按键取出需要的字段', lessonId: 'py-requests-api' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 40,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['dict', 'set', 'get', 'Counter', '去重'],
    prerequisites: ['py-list-tuple'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-dict-set.md',
    codeSnippets: [
      {
        id: 'py-dict-count',
        title: '统计每个单词出现的次数',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '直接累加',
            kind: 'bad',
            language: 'python',
            filename: 'count.py',
            code: code`
              words = ["apple", "banana", "apple", "cherry", "banana", "apple"]
              counts = {}
              for word in words:
                  counts[word] += 1
            `,
            explanation: '第一次遇到某个单词时字典里还没有这个键，读取 counts[word] 直接抛出 KeyError。',
            preset: {
              status: 'error',
              stderr: code`
                Traceback (most recent call last):
                  File "count.py", line 4, in <module>
                    counts[word] += 1
                    ~~~~~~^^^^^^
                KeyError: 'apple'
              `,
            },
          },
          {
            id: 'good',
            label: 'get 默认值 / Counter',
            kind: 'good',
            lineNotes: [
              {
                line: 1,
                why: 'Counter 是标准库里专门用来计数的字典，第 8 行要用它。',
                ifRemoved: '第 8 行报 NameError: name \'Counter\' is not defined，前面手写的计数不受影响。',
              },
              {
                line: 3,
                why: '待统计的单词：apple 出现 3 次，banana 2 次，cherry 1 次。',
                ifRemoved: '后面没有数据可统计，第 5 行报 NameError。',
              },
              {
                line: 4,
                why: '准备一个空字典当计数器：键是单词，值是出现的次数。',
                ifRemoved: '第 6 行报 NameError: name \'counts\' is not defined。',
              },
              { line: 5, why: '逐个取出单词。', ifRemoved: '第 6 行失去所属的循环，运行前就报 IndentationError。' },
              {
                line: 6,
                why: 'get 在键不存在时返回默认值 0，所以第一次遇到某个单词也能直接加 1，不会报 KeyError。',
                ifRemoved: 'counts 一直是空字典，第 7 行打印 {}。',
              },
              { line: 7, why: '字典按插入顺序保存，打印顺序就是每个单词第一次出现的顺序。', ifRemoved: '看不到手写计数的结果。' },
              {
                line: 8,
                why: '一行完成同样的计数，并按次数取出最多的 2 个；真实项目里优先用 Counter。',
                ifRemoved: '只剩手写版本的结果，少了按次数排好序的前两名。',
              },
            ],
            language: 'python',
            filename: 'count.py',
            code: code`
              from collections import Counter

              words = ["apple", "banana", "apple", "cherry", "banana", "apple"]
              counts = {}
              for word in words:
                  counts[word] = counts.get(word, 0) + 1
              print(counts)
              print(Counter(words).most_common(2))
            `,
            explanation: 'get 在键不存在时返回默认值 0。标准库的 Counter 专门用于计数，most_common(n) 直接给出出现最多的 n 项。',
            preset: { status: 'success', stdout: "{'apple': 3, 'banana': 2, 'cherry': 1}\n[('apple', 3), ('banana', 2)]\n" },
          },
        ],
        tags: ['计数', 'Counter'],
      },
      {
        id: 'py-set-ops',
        title: '对比两天的活跃用户',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'active_users.py',
            kind: 'neutral',
            language: 'python',
            filename: 'active_users.py',
            code: code`
              yesterday = {"u01", "u02", "u03", "u05"}
              today = {"u02", "u03", "u04"}

              print(sorted(today - yesterday))   # 今天新出现的用户
              print(sorted(yesterday & today))   # 连续两天都活跃
              print(len(yesterday | today))      # 两天合计（去重）
            `,
            explanation: '集合是无序的，直接打印时元素顺序不固定，所以先用 sorted 转成有序列表再输出。',
            preset: { status: 'success', stdout: "['u04']\n['u02', 'u03']\n5\n" },
          },
        ],
        tags: ['集合运算'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-dicts', focus: '完整观看' },
      { resourceId: 'res-py-video-corey-lists', focus: '集合部分' },
    ],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '教程 5.4 节「集合」与 5.5 节「字典」，以及标准库 collections 模块' },
    ],
    caseIds: ['py-case-ticket-keywords'],
    pitfalls: [
      {
        title: '在大列表上反复做成员判断',
        description: 'x in some_list 需要逐个比较，列表有十万个元素、又在循环里判断时，会慢到无法接受。',
        fix: '先把列表转换成集合（lookup = set(some_list)），再用 x in lookup 判断。',
      },
      {
        title: '把空集合写成 {}',
        description: '{} 是空字典而不是空集合，随后调用 .add() 会报 AttributeError。',
        fix: '空集合写作 set()；非空集合才能用 {1, 2, 3} 的字面量形式。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请用 Python 字典与集合实现订单列表按用户分组聚合，并找出黑名单用户集合中的命中项：要求高频成员检测必须转为 set（O(1) 查找），读取可选字典字段统一使用 .get() 提供明确默认值，且遍历期间严禁原地增删字典键。',
      commonAiTraps: [
        'AI 常在 for k in data: 循环体内直接 del data[k]，运行时抛出 RuntimeError: dictionary changed size during iteration',
        'AI 常使用 dict.get(key) or default 写法，当合法值为 0、0.0 或空字符串 "" 时会被误判为假值并错误覆盖成默认值',
      ],
      reviewChecklist: [
        '检查是否存在 value or fallback 误伤合法零值（0 / False / ""），应改为显式判断 is None',
        '检查循环内高频 in 查找的对象是否已提前转为 set 或 dict',
        '检查过滤字典是否采用新字典推导式而非遍历时原地 del',
      ],
    },
    debugChallenge: {
      title: '找出这段商品优惠价读取逻辑为什么把“0 元赠品”算成了原价',
      language: 'python',
      buggyCode: code`
        def final_price(product: dict) -> float:
            # 期望：如果设置了 promo_price（含 0.0 元免费赠品）就用优惠价，否则用 regular_price
            price = product.get("promo_price") or product["regular_price"]
            return float(price)

        gift = {"name": "定制贴纸", "regular_price": 19.9, "promo_price": 0.0}
        print(final_price(gift))
      `,
      hint: '在 Python 布尔求值里，0.0 是真还是假？0.0 or 19.9 的结果是什么？',
      fixedCode: code`
        def final_price(product: dict) -> float:
            promo = product.get("promo_price")
            price = product["regular_price"] if promo is None else promo
            return float(price)

        gift = {"name": "定制贴纸", "regular_price": 19.9, "promo_price": 0.0}
        print(final_price(gift))
      `,
      explanation:
        '0.0 在布尔上下文中为 False，product.get("promo_price") or product["regular_price"] 会把合法的 0.0 元赠品当成“未设置”而回退到 19.9 元！区分“键不存在/值为 None”与“合法零值”必须显式写 is None。',
    },
    checklist: [
      { id: 'dict-get', text: '能用 get 与默认值安全地读取字典' },
      { id: 'count-group', text: '能用字典完成计数与分组统计' },
      { id: 'set-ops', text: '能用集合运算找出新增、流失与共同的元素' },
    ],
  },
  {
    id: 'py-comprehensions',
    slug: 'comprehensions',
    subjectId: 'python',
    moduleId: 'py-mod-collections',
    order: 3,
    title: '推导式与常用内置函数',
    summary: '用列表、字典、集合推导式一行完成过滤和转换，配合 any、all、sum、max、zip 等内置函数写出简洁的数据处理代码。',
    keyTakeaway:
      '推导式适合“由一个序列生成另一个序列”的简单变换；逻辑超过一个条件或需要多步处理时，改回普通 for 循环更容易读懂。',
    plainIntro: {
      analogy: '普通循环像一步步指挥：“拿个空篮子，挑出熟苹果放进去”；推导式像一句采购清单：“把这筐里所有熟苹果装成一篮”，短而直白，但别把十步复杂工序硬塞进一句话。',
      definition: '列表、字典、集合推导式用简洁表达式把“遍历 + 可选过滤 + 变换”写成新容器；搭配 sum、any、all、max 等内置函数与生成器表达式，可以不创建多余中间列表就完成聚合判断。',
    },
    keyTerms: ['py-term-list', 'py-term-dict', 'py-term-set', 'py-term-loop'],
    depthGuide: [
      { topic: '单层列表推导式（映射与 if 过滤）', depth: 'master', note: '能一眼把“空列表 + for + if + append”与推导式互相改写' },
      { topic: 'any、all、sum 搭配生成器表达式', depth: 'master', note: '比先构造整张临时列表更省内存且支持短路求值' },
      { topic: '字典推导式与集合推导式', depth: 'understand', note: '常用于快速构造 ID 索引映射或去重提取' },
      { topic: '三元表达式在推导式里的书写位置（过滤在后，转换在前）', depth: 'lookup', note: '记混顺序时查速查表，避免硬猜语法' },
      { topic: '超过两层的嵌套推导式改写与重构', depth: 'delegate', note: '遇到 AI 生成的晦涩多层嵌套推导式，直接要求它拆回具名函数与清晰 for 循环' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-list-tuple', relation: '推导式最常用来生成新列表或对元组列表解包筛选' },
        { lessonId: 'py-dict-set', relation: '字典推导式与集合推导式沿用同样的语法结构' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：一行过滤并清洗工单文本中的有效关键词', caseId: 'py-case-ticket-keywords' },
        { scenario: '配合 JSON / CSV 读入的字典列表做字段抽取与校验', lessonId: 'py-csv-json' },
        { scenario: '理解生成器表达式背后的惰性求值机制', lessonId: 'py-generators' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 30,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['推导式', 'any', 'all', 'max', '内置函数'],
    prerequisites: ['py-dict-set'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-comprehensions.md',
    codeSnippets: [
      {
        id: 'py-comp-rewrite',
        title: '筛选已支付订单的编号',
        layout: 'split',
        variants: [
          {
            id: 'loop',
            label: '循环 + append',
            kind: 'neutral',
            language: 'python',
            code: code`
              orders = [("A1", True), ("A2", False), ("A3", True)]
              paid = []
              for order_id, is_paid in orders:
                  if is_paid:
                      paid.append(order_id)
              print(paid)
            `,
            explanation: '四行代码表达一件事：先建空列表，再逐个判断并追加。',
            preset: { status: 'success', stdout: "['A1', 'A3']\n" },
          },
          {
            id: 'comprehension',
            label: '列表推导式',
            kind: 'good',
            lineNotes: [
              {
                line: 1,
                why: '准备订单样本数据：每个元组包含 (订单号, 是否已支付)。',
                ifRemoved: '第 2 行找不到 orders，报 NameError。',
              },
              {
                line: 2,
                why: '遍历 orders 并解包成 order_id 和 is_paid，仅当 is_paid 为真时收集 order_id，一行取代初始化与 append。',
                ifRemoved: '第 3 行找不到 paid，报 NameError。',
              },
              {
                line: 3,
                why: '输出筛选出的已支付订单编号列表 [\'A1\', \'A3\']。',
                ifRemoved: '程序静默结束，看不到筛选结果。',
              },
            ],
            language: 'python',
            code: code`
              orders = [("A1", True), ("A2", False), ("A3", True)]
              paid = [order_id for order_id, is_paid in orders if is_paid]
              print(paid)
            `,
            explanation: '读法：取 order_id，来自 orders 中的每一项，条件是 is_paid 为真。',
            preset: { status: 'success', stdout: "['A1', 'A3']\n" },
          },
        ],
        tags: ['列表推导式'],
      },
      {
        id: 'py-builtins-summary',
        title: '推导式与内置函数组合使用',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'order_stats.py',
            kind: 'neutral',
            language: 'python',
            filename: 'order_stats.py',
            code: code`
              orders = [
                  {"id": "A1", "amount": 59.9, "paid": True},
                  {"id": "A2", "amount": 128.0, "paid": False},
                  {"id": "A3", "amount": 35.5, "paid": True},
              ]

              amount_by_id = {o["id"]: o["amount"] for o in orders}
              print(amount_by_id)
              print(sum(o["amount"] for o in orders if o["paid"]))
              print(any(o["amount"] > 100 for o in orders), all(o["paid"] for o in orders))
              print(max(orders, key=lambda o: o["amount"])["id"])
            `,
            explanation:
              '字典推导式由两个字段构造映射；sum、any、all 直接接收生成器表达式，不需要先建列表。59.9 + 35.5 的结果带有浮点误差，展示时应格式化。',
            preset: {
              status: 'success',
              stdout: "{'A1': 59.9, 'A2': 128.0, 'A3': 35.5}\n95.4\nTrue False\nA2\n",
            },
          },
        ],
        tags: ['字典推导式', 'any', 'all'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-corey-comprehensions', focus: '完整观看' }],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '教程 5.1.3 节「列表推导式」与标准库「内置函数」页面' },
      { resourceId: 'res-realpython', focus: '在站内搜索 List Comprehensions 专题' },
    ],
    caseIds: ['py-case-ticket-keywords'],
    pitfalls: [
      {
        title: '为了副作用写推导式',
        description: '[print(x) for x in items] 会额外生成一个全是 None 的列表，读者也会误以为这里需要结果列表。',
        fix: '只需要执行动作而不需要结果时，使用普通的 for 循环。',
      },
      {
        title: '多层嵌套的推导式',
        description: '同时包含两个 for 和多个 if 的推导式很难一眼看懂，出错时也不方便调试。',
        fix: '超过一个 for 或一个 if 时拆成普通循环，或者把判断逻辑提取为一个命名函数。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请用 Python 推导式或内置函数（sum / any / all / max）重构下面的数据筛选与汇总逻辑：1) 单个推导式最多只允许一层 for 与一个条件，超过则保持普通 for 循环保证可读性；2) 对 sum / any / all 使用生成器表达式避免多余中间列表；3) 严禁为了 print 或修改外部列表等副作用使用列表推导式；4) 兼容空输入列表（如 max 提供 default）。',
      commonAiTraps: [
        'AI 喜欢炫技写三层嵌套且带多重三元表达式的“一行流”推导式，极难阅读与单步调试',
        'AI 对空序列调用 max(orders, key=...) 忘记传 default 参数，导致空数据时直接抛 ValueError',
      ],
      reviewChecklist: [
        '检查是否出现只为副作用（如 [print(x) for x in xs]）而写的推导式',
        '检查 max() / min() 在可能为空的序列上是否设置了 default 或提前判空',
        '检查复杂嵌套推导式是否应拆回普通循环以提高可维护性',
      ],
    },
    debugChallenge: {
      title: '找出这段“统计最高额订单并打印告警”代码里的空列表崩溃与副作用推导式问题',
      language: 'python',
      buggyCode: code`
        def inspect_orders(orders: list[dict]) -> str | None:
            paid = [o for o in orders if o["paid"]]
            [print(f"已支付：{o['id']}") for o in paid]
            top = max(paid, key=lambda o: o["amount"])
            return top["id"]

        print(inspect_orders([]))
      `,
      hint: '1) 传入空列表 [] 时 max(paid, ...) 会怎样？2) 第 3 行的列表推导式制造了一个全是什么的无用列表？',
      fixedCode: code`
        def inspect_orders(orders: list[dict]) -> str | None:
            paid = [o for o in orders if o["paid"]]
            for order in paid:
                print(f"已支付：{order['id']}")
            top = max(paid, key=lambda o: o["amount"], default=None)
            return None if top is None else top["id"]

        print(inspect_orders([]))
      `,
      explanation:
        '原代码有两个典型坏味道：1) [print(...) for o in paid] 为了打印副作用无谓分配了一个全是 None 的列表，应改回普通 for 循环；2) 当 orders 为空或没有任何已支付订单时，max(paid, ...) 会直接抛 ValueError: max() iterable argument is empty，必须传入 default=None 并安全返回 None。',
    },
    checklist: [
      { id: 'write-comp', text: '能把“循环 + append”改写为列表推导式' },
      { id: 'dict-comp', text: '能用字典推导式由两个字段构造映射' },
      { id: 'any-all', text: '能用 any / all 判断是否存在 / 全部满足条件的元素' },
    ],
  },
  {
    id: 'py-mutability-copy',
    slug: 'mutability-copy',
    subjectId: 'python',
    moduleId: 'py-mod-collections',
    order: 4,
    title: '可变性、引用与深浅拷贝',
    summary: '变量保存的是对象的引用：理解可变与不可变对象、== 与 is 的区别，以及浅拷贝与深拷贝分别复制了什么。',
    keyTakeaway:
      '赋值从不复制对象，修改可变对象会影响所有指向它的名字；需要独立副本时，单层结构用 .copy() 或切片，嵌套结构用 copy.deepcopy。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'advanced',
    tags: ['可变对象', '引用', 'copy', 'deepcopy', 'is'],
    prerequisites: ['py-list-tuple', 'py-dict-set'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-copy-levels',
        title: '赋值、浅拷贝与深拷贝',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'copy_levels.py',
            kind: 'neutral',
            language: 'python',
            filename: 'copy_levels.py',
            code: code`
              import copy

              config = {"name": "日报", "recipients": ["ops@example.com"]}

              alias = config                  # 同一个对象，两个名字
              shallow = config.copy()         # 新字典，但内部的列表仍是同一个
              deep = copy.deepcopy(config)    # 连同内部列表一起复制

              config["recipients"].append("boss@example.com")

              print(alias is config, shallow is config)
              print(len(shallow["recipients"]), len(deep["recipients"]))
            `,
            highlightLines: [5, 6, 7],
            explanation: '浅拷贝只复制最外层容器，内部元素仍然共享；所以向 config 的列表追加后，shallow 也看到了 2 个收件人，deep 不受影响。',
            preset: { status: 'success', stdout: 'True False\n2 1\n' },
          },
        ],
        tags: ['copy', 'deepcopy'],
      },
      {
        id: 'py-nested-list-init',
        title: '初始化 3 × 3 的二维表格',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '列表乘法',
            kind: 'bad',
            language: 'python',
            code: code`
              grid = [[0] * 3] * 3
              grid[0][0] = 1
              print(grid)
            `,
            explanation: '外层乘法把同一个内层列表的引用复制了 3 次，三行指向同一个对象。',
            preset: { status: 'success', stdout: '[[1, 0, 0], [1, 0, 0], [1, 0, 0]]\n' },
          },
          {
            id: 'good',
            label: '推导式逐行创建',
            kind: 'good',
            language: 'python',
            code: code`
              grid = [[0] * 3 for _ in range(3)]
              grid[0][0] = 1
              print(grid)
            `,
            explanation: '推导式每次迭代都执行一次 [0] * 3，得到三个独立的列表。',
            preset: { status: 'success', stdout: '[[1, 0, 0], [0, 0, 0], [0, 0, 0]]\n' },
          },
        ],
        tags: ['引用', '嵌套列表'],
      },
    ],
    videos: [],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '标准库 copy 模块文档与语言参考「数据模型 › 对象、值与类型」' },
      { resourceId: 'res-realpython', focus: '在站内搜索 Shallow vs Deep Copying of Python Objects 专题' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '用 is 比较数字或字符串',
        description:
          'is 比较的是“是不是同一个对象”。CPython 会缓存小整数和部分字符串，a is b 有时恰好为 True，换一组数据就变成 False。',
        fix: '比较值一律用 ==；is 只用于 None、True、False 等单例对象。',
      },
      {
        title: '以为浅拷贝能隔离嵌套数据',
        description: 'dict.copy()、list.copy() 与切片都只复制一层，修改副本中的嵌套列表或字典会影响原对象。',
        fix: '数据有嵌套结构且需要独立修改时使用 copy.deepcopy。',
      },
    ],
    checklist: [
      { id: 'mutable-types', text: '能列出常见的可变类型与不可变类型' },
      { id: 'eq-vs-is', text: '能说明 == 与 is 的区别及各自的使用场景' },
      { id: 'copy-choice', text: '能为嵌套数据选择正确的复制方式' },
    ],
  },
];

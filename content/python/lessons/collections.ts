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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '列表像一排可以随时加减格子的储物柜，东西可以放进、拿出、调换；元组像填好的快递单，收件人、电话、地址各占一个固定位置，写好就不该再改。',
      definition: 'list 是可变的有序序列，支持追加、插入、删除、排序与切片；tuple 是不可变的有序序列，适合表示结构固定的一条记录，常配合解包一次取出多个值。sorted() 返回新列表，list.sort() 原地排序并返回 None。',
    },
    keyTerms: ['py-term-list', 'py-term-tuple', 'py-term-unpacking', 'py-term-index-slice'],
    depthGuide: [
      { topic: 'append、pop、切片与 len、in 的用法', depth: 'master' },
      { topic: 'sorted 与 list.sort 的区别，key 参数按字段排序', depth: 'master' },
      { topic: '用元组解包一次取出多个值', depth: 'master' },
      { topic: '切片生成新列表，直接赋值只是多贴一张标签', depth: 'understand' },
      { topic: 'extend、insert、index、count 等方法的细节', depth: 'lookup', note: '用时查本节的方法表' },
      { topic: '多条件、带权重的复杂排序', depth: 'delegate', note: '让 AI 写 key 函数后，用两条分数相同的数据检查并列时的顺序' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-control-flow', relation: '用 for 循环逐个处理列表中的元素' },
        { lessonId: 'py-strings', relation: '列表的切片规则和字符串完全相同' },
      ],
      usedIn: [
        { scenario: '列表按位置找，字典按名字找；分组时字典的值常常就是一个列表', lessonId: 'py-dict-set' },
        { scenario: '推导式由一个列表生成另一个列表', lessonId: 'py-comprehensions' },
        { scenario: '函数 return a, b 返回的就是一个元组', lessonId: 'py-functions' },
        { scenario: '阶段综合实战：保存工单列表，按次数排序取前 3 名', caseId: 'py-case-ticket-keywords' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 45,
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
            lineNotes: [
              {
                line: 1,
                why: '创建一个包含三个成绩的列表。',
                ifRemoved: '后面每一行都报 NameError: name \'scores\' is not defined。',
              },
              {
                line: 2,
                why: 'append 在末尾追加 60，列表变成 [88, 72, 95, 60]。',
                ifRemoved: '第 5 行弹出的变成了 95：第一行输出变成 [100, 88] 95，最后一行的 95 in scores 也变成 False。',
              },
              {
                line: 3,
                why: 'insert 在下标 0 处插入 100，原有元素整体后移一位。',
                ifRemoved: '列表开头没有 100：第一行输出变成 [88, 95] 60，最大值也变成 95。',
              },
              {
                line: 4,
                why: 'remove 删除第一个等于 72 的元素。注意参数是值，不是下标。',
                ifRemoved: '72 留在列表里：第一行输出变成 [100, 88, 72, 95] 60，长度变成 4。',
              },
              {
                line: 5,
                why: 'pop 删除并返回最后一个元素 60，用变量 last 接住。',
                ifRemoved: '第 7 行报 NameError: name \'last\' is not defined。',
              },
              { line: 7, why: '打印修改后的列表和被弹出的元素。', ifRemoved: '少了第一行输出，其余输出不变。' },
              { line: 8, why: '[1:] 去掉第一个元素，[::-1] 得到倒序副本；切片都生成新列表，原列表不变。', ifRemoved: '少了切片结果这一行，其余输出不变。' },
              { line: 9, why: '列表长度、最大值，以及 95 是否在列表中。', ifRemoved: '少了最后一行统计信息。' },
            ],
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
      specPrompt: '请用 Python 列表和元组实现：把商品记录 (名称, 价格, 评分) 按评分从高到低排序，评分相同时按价格从低到高，取前 3 名。要求：1) 用 sorted 生成新列表，不修改原列表；2) key 返回元组实现多条件排序；3) 遍历结果时用元组解包取出三个字段；4) 列表为空或不足 3 条时也不能报错。',
      commonAiTraps: [
        'AI 常写成 top = items.sort(...)[:3]，list.sort() 返回 None，切片时报 TypeError',
        'AI 用 [[0] * n] * m 初始化二维列表，几行其实是同一个列表对象，改一处、处处变',
      ],
      reviewChecklist: ['检查是否把 list.sort() 的返回值赋给了变量或继续切片', '检查多条件排序的 key 是否返回元组，降序的数字字段是否取了负号', '检查嵌套列表是否用推导式为每一行单独创建'],
    },
    debugChallenge: {
      title: '找出“取成绩前三名”为什么直接报错',
      language: 'python',
      buggyCode: code`
        scores = [72, 95, 88, 60, 91]
        ranked = scores.sort(reverse=True)
        print(ranked[:3])
      `,
      hint: 'list.sort() 修改了谁？它的返回值又是什么？',
      fixedCode: code`
        scores = [72, 95, 88, 60, 91]
        ranked = sorted(scores, reverse=True)
        print(ranked[:3])
      `,
      explanation:
        'list.sort() 原地排序并返回 None，ranked 拿到的是 None，对它切片会报 TypeError: \'NoneType\' object is not subscriptable。需要一个排好序的新列表时用 sorted()；只想原地排序时，单独写一行 scores.sort()，再使用 scores。',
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
    estimatedMinutes: 50,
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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '推导式像给工人一句完整的指令：“把这筐苹果里的好果子都削好皮放进盘子”，而不是一步一步交代拿起、检查、削皮、放下。内置函数 sum、max、any 则像收银台上现成的计算器，交给它一批数字就直接给出结果。',
      definition: '推导式 [表达式 for 变量 in 可迭代对象 if 条件] 由一个序列生成新的列表、字典或集合；生成器表达式按需逐个产生值，只能遍历一次。sum、min、max、any、all、zip、enumerate 等内置函数负责汇总与组合。',
    },
    keyTerms: ['py-term-comprehension', 'py-term-generator-expression', 'py-term-set', 'py-term-dict'],
    depthGuide: [
      { topic: '把“循环 + if + append”改写成列表推导式', depth: 'master' },
      { topic: 'if 放在 for 后面是过滤，放在表达式里是转换', depth: 'master' },
      { topic: 'sum、max（含 key 与 default）、any、all 的用法', depth: 'master' },
      { topic: '生成器表达式只能遍历一次', depth: 'understand' },
      { topic: 'zip、enumerate 的更多参数', depth: 'lookup', note: '例如 zip(..., strict=True)' },
      { topic: '把多层嵌套的推导式改写成普通循环', depth: 'delegate', note: '让 AI 改写后，对比改写前后的输出是否完全一致' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-control-flow', relation: '推导式是 for 循环加 if 条件的压缩写法' },
        { lessonId: 'py-dict-set', relation: '字典推导式与集合推导式生成的就是字典和集合' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：用集合推导式为每条工单去重', caseId: 'py-case-ticket-keywords' },
        { scenario: '用推导式筛选目录中的文件名', lessonId: 'py-pathlib-files' },
        { scenario: 'pandas 的整列运算延续了“整体变换”的思路', lessonId: 'py-pandas-basics' },
        { scenario: '生成器表达式背后的迭代协议', lessonId: 'py-generators' },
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
            lineNotes: [
              {
                line: 1,
                endLine: 5,
                why: '三笔订单，每笔是一个字典，其中 A2 未支付。',
                ifRemoved: '后面每一行都报 NameError: name \'orders\' is not defined。',
              },
              {
                line: 7,
                why: '字典推导式：以订单号为键、金额为值，由两个字段构造一个映射。',
                ifRemoved: '第 8 行报 NameError: name \'amount_by_id\' is not defined。',
              },
              { line: 8, why: '打印刚构造的字典。', ifRemoved: '少了第一行输出，其余输出不变。' },
              { line: 9, why: 'sum 直接接收生成器表达式，只累加已支付订单的金额：59.9 + 35.5。', ifRemoved: '少了已支付总额这一行。' },
              {
                line: 10,
                why: 'any：是否存在金额超过 100 的订单（A2 是 128 元）；all：是否全部已支付（A2 未支付）。',
                ifRemoved: '少了 True False 这一行。',
              },
              { line: 11, why: 'max 的 key 指定按金额比较，返回金额最大的那个字典，再取出它的订单号。', ifRemoved: '少了最后一行 A2。' },
            ],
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
              '字典推导式由两个字段构造映射；sum、any、all 直接接收生成器表达式，不需要先建列表。这组金额相加恰好显示为 95.4，但浮点数相加可能带有微小误差，展示金额时应格式化为两位小数。',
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
      specPrompt: '请用 Python 推导式与内置函数处理订单列表（每个订单是含 id、amount、paid 的字典）：1) 用列表推导式取出已支付订单的编号；2) 用字典推导式构造“编号 → 金额”；3) 用 sum 与生成器表达式计算已支付总额；4) 用 max(..., key=..., default=None) 找出金额最大的订单。每个推导式最多一个 for、一个 if；订单列表为空时不能报错。',
      commonAiTraps: [
        'AI 把生成器表达式赋给变量后使用两次，第二次什么也取不到，结果悄悄变成 0',
        'AI 写出两个 for 加多个 if 的推导式，或者用 [print(x) for x in items] 执行副作用',
      ],
      reviewChecklist: ['检查生成器对象是否只被遍历了一次', '检查 max / min 在可能为空的数据上是否带了 default', '检查推导式是否超过一个 for、一个 if，超过就改成普通循环'],
    },
    debugChallenge: {
      title: '为什么已支付订单的总金额变成了 0',
      language: 'python',
      buggyCode: code`
        orders = [
            {"id": "A1", "amount": 59.9, "paid": True},
            {"id": "A2", "amount": 128.0, "paid": False},
            {"id": "A3", "amount": 35.5, "paid": True},
        ]

        paid = (o for o in orders if o["paid"])
        print("已支付订单数：", len(list(paid)))
        print("已支付总额：", sum(o["amount"] for o in paid))
      `,
      hint: 'paid 是用圆括号写的。它是列表吗？被 list() 用过一次之后还剩下什么？',
      fixedCode: code`
        orders = [
            {"id": "A1", "amount": 59.9, "paid": True},
            {"id": "A2", "amount": 128.0, "paid": False},
            {"id": "A3", "amount": 35.5, "paid": True},
        ]

        paid = [o for o in orders if o["paid"]]
        print("已支付订单数：", len(paid))
        print("已支付总额：", sum(o["amount"] for o in paid))
      `,
      explanation:
        '圆括号创建的是生成器，它只能被遍历一次：list(paid) 已经把两笔订单全部取完，sum 再去遍历时什么也取不到，结果是 0，而且不报错。需要多次使用的结果要用方括号保存成列表。',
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

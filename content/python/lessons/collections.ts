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
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    tags: ['list', 'tuple', '切片', 'sorted', '解包'],
    prerequisites: ['py-control-flow'],
    contentStatus: 'planned',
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
    difficulty: 'beginner',
    estimatedMinutes: 40,
    priority: 'core',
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
    difficulty: 'beginner',
    estimatedMinutes: 30,
    priority: 'core',
    tags: ['推导式', 'any', 'all', 'max', '内置函数'],
    prerequisites: ['py-dict-set'],
    contentStatus: 'planned',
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

import { code, type ILesson } from '@/types';

export const basicsLessons: ILesson[] = [
  {
    id: 'py-variables-types',
    slug: 'variables-types',
    subjectId: 'python',
    moduleId: 'py-mod-basics',
    order: 1,
    title: '变量、动态类型与基础数据类型',
    summary: '理解 Python 变量是指向对象的名字，掌握 int、float、str、bool、None 以及它们之间的转换。',
    keyTakeaway: '变量只是贴在对象上的标签，类型属于对象而不属于变量；用户输入永远是 str，参与计算前必须显式转换。',
    difficulty: 'beginner',
    estimatedMinutes: 30,
    priority: 'core',
    tags: ['变量', '数据类型', '类型转换', 'f-string', 'None'],
    prerequisites: ['py-uv-venv'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-types-basics',
        title: '五种基础类型与格式化输出',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'types_demo.py',
            kind: 'neutral',
            language: 'python',
            filename: 'types_demo.py',
            highlightLines: [7],
            code: code`
              price = 19.9          # float：浮点数
              quantity = 3          # int：整数
              name = "机械键盘"      # str：字符串
              in_stock = True       # bool：布尔值
              coupon = None         # None：表示“没有值”

              total = price * quantity
              print(type(total), total)
              print(f"{name} x{quantity} = {total:.2f} 元")
              print(coupon is None)
            `,
            explanation:
              '19.9 × 3 的结果是 59.699999999999996 而不是 59.7：二进制浮点数无法精确表示大多数十进制小数。展示时用 :.2f 格式化，金额计算用 decimal.Decimal。',
            preset: {
              status: 'success',
              stdout: "<class 'float'> 59.699999999999996\n机械键盘 x3 = 59.70 元\nTrue\n",
            },
          },
        ],
        tags: ['类型', 'f-string'],
      },
      {
        id: 'py-str-int-convert',
        title: '字符串与数字相加',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '直接相加',
            kind: 'bad',
            language: 'python',
            code: code`
              age = "18"  # input() 的返回值永远是 str
              print(age + 1)
            `,
            explanation: 'Python 不会自动把字符串转成数字，str 与 int 相加直接抛出 TypeError。',
            preset: {
              status: 'error',
              stderr: code`
                Traceback (most recent call last):
                  File "main.py", line 2, in <module>
                    print(age + 1)
                          ~~~~^~~
                TypeError: can only concatenate str (not "int") to str
              `,
            },
          },
          {
            id: 'good',
            label: '先显式转换',
            kind: 'good',
            language: 'python',
            code: code`
              age = int("18")  # 先把字符串转换为 int
              print(age + 1)
            `,
            explanation: 'int()、float()、str() 负责显式转换；输入不是合法数字时 int() 会抛出 ValueError，需要用异常处理兜底。',
            preset: { status: 'success', stdout: '19\n' },
          },
        ],
        tags: ['类型转换', 'TypeError'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-heima-basics', focus: '变量、数据类型与类型转换章节' },
      { resourceId: 'res-cs50p', focus: 'Lecture 0: Functions, Variables' },
      { resourceId: 'res-py-video-hanshunping', focus: '变量、数据类型与运算符章节，原理图示较多' },
    ],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '教程第 3 章「Python 速览」' },
      { resourceId: 'res-liaoxuefeng', focus: 'Python 教程中的「Python 基础 › 数据类型和变量」一节' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '用 float 直接计算金额',
        description: '0.1 + 0.2 的结果是 0.30000000000000004，金额直接用 float 累加会产生肉眼可见的误差。',
        fix: '展示时用 f"{x:.2f}" 格式化；涉及金额计算使用 decimal.Decimal，或以“分”为单位存成整数。',
      },
      {
        title: '用 == 判断 None',
        description: 'x == None 依赖对象自定义的 __eq__ 方法，可能被重载而给出意外结果，代码检查工具也会给出警告。',
        fix: '判断空值统一使用 x is None 与 x is not None。',
      },
    ],
    checklist: [
      { id: 'type-belongs-object', text: '能说明“类型属于对象而不属于变量”的含义' },
      { id: 'convert-input', text: '能把字符串输入正确转换为 int 或 float 再参与计算' },
    ],
  },
  {
    id: 'py-strings',
    slug: 'strings',
    subjectId: 'python',
    moduleId: 'py-mod-basics',
    order: 2,
    title: '字符串：切片、常用方法与格式化输出',
    summary: '字符串是不可变的字符序列：用索引与切片取子串，用 strip、split、join、replace 清洗文本，用 f-string 控制输出格式。',
    keyTakeaway:
      '字符串不可变，所有“修改”类方法都返回新字符串，必须接住返回值；拼接多个片段用 "分隔符".join(...)，格式化输出统一用 f-string。',
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    tags: ['字符串', '切片', 'split', 'join', 'strip', 'f-string'],
    prerequisites: ['py-variables-types'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-str-parse-line',
        title: '解析一行导出的订单文本',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'parse_line.py',
            kind: 'neutral',
            language: 'python',
            filename: 'parse_line.py',
            code: code`
              raw = "  订单号:A1024 | 金额:59.90 | 城市:上海  "

              parts = raw.strip().split(" | ")
              print(parts)

              order_id = parts[0].split(":")[1]
              amount = float(parts[1].removeprefix("金额:"))
              print(order_id, order_id[-4:], amount)
              print(f"[{order_id:>8}] [{amount:>10,.2f}]")
            `,
            highlightLines: [3, 9],
            explanation:
              'strip 去掉首尾空白，split 按分隔符切成列表；order_id[-4:] 取最后 4 个字符。格式规范 >8 表示右对齐占 8 格，,.2f 表示千分位并保留两位小数。',
            preset: {
              status: 'success',
              stdout: "['订单号:A1024', '金额:59.90', '城市:上海']\nA1024 1024 59.9\n[   A1024] [     59.90]\n",
            },
          },
        ],
        tags: ['split', '切片', '格式化'],
      },
      {
        id: 'py-str-join',
        title: '把多个片段拼成一行',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '循环中用 += 拼接',
            kind: 'bad',
            language: 'python',
            code: code`
              cities = ["上海", "北京", "深圳"]
              line = ""
              for city in cities:
                  line += city + ", "
              print(line)
            `,
            explanation: '末尾多出一个分隔符，还得再写代码去掉；而且每次 += 都会创建一个新字符串，片段很多时明显变慢。',
            preset: { status: 'success', stdout: '上海, 北京, 深圳, \n' },
          },
          {
            id: 'good',
            label: 'str.join',
            kind: 'good',
            language: 'python',
            code: code`
              cities = ["上海", "北京", "深圳"]
              print(", ".join(cities))
            `,
            explanation: 'join 只在相邻元素之间插入分隔符，一次性生成结果。注意 join 的参数必须全部是字符串，数字要先用 str() 转换。',
            preset: { status: 'success', stdout: '上海, 北京, 深圳\n' },
          },
        ],
        tags: ['join', '性能'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-strings', focus: '完整观看' },
      { resourceId: 'res-py-video-heima-basics', focus: '字符串的定义、格式化与常用操作章节' },
    ],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '标准库「内置类型 › 文本序列类型 str」与「格式规格迷你语言」' },
      { resourceId: 'res-runoob', focus: 'Python3 教程中的「字符串」一章，适合速查方法列表' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '调用方法后没有接住返回值',
        description: 'name.strip() 不会修改 name 本身，而是返回一个新字符串；只调用不赋值，name 里仍然带着空格。',
        fix: '写成 name = name.strip()；牢记字符串不可变，所有修改类方法都有返回值。',
      },
      {
        title: 'split() 与 split(" ") 的行为不同',
        description: '不带参数的 split() 按任意连续空白切分并丢弃空串；split(" ") 遇到连续两个空格会产生空字符串，导致后续按位置取值错位。',
        fix: '解析人工输入的文本时优先使用不带参数的 split()；格式固定的数据才显式指定分隔符。',
      },
    ],
    checklist: [
      { id: 'slice', text: '能用索引与切片取出字符串的任意部分' },
      { id: 'clean-text', text: '能用 strip、split、replace 清洗一行原始文本' },
      { id: 'format-spec', text: '能用 f-string 控制对齐、小数位与千分位' },
    ],
  },
  {
    id: 'py-control-flow',
    slug: 'control-flow',
    subjectId: 'python',
    moduleId: 'py-mod-basics',
    order: 3,
    title: '条件判断与循环',
    summary: '用 if / elif / else 做分支，用 for 遍历序列、while 处理次数不确定的循环，并用 break 与 continue 控制流程。',
    keyTakeaway: '遍历集合优先用 for，次数不确定时才用 while；需要序号时用 enumerate，不要手写 range(len(x))。',
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    tags: ['if', 'for', 'while', 'enumerate', 'break', 'continue'],
    prerequisites: ['py-variables-types'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-if-grade',
        title: '多分支判断：成绩分级',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'grade.py',
            kind: 'neutral',
            language: 'python',
            filename: 'grade.py',
            code: code`
              scores = [95, 82, 60, 41]

              for score in scores:
                  if score >= 90:
                      level = "A"
                  elif score >= 75:
                      level = "B"
                  elif score >= 60:
                      level = "C"
                  else:
                      level = "D"
                  print(score, level)
            `,
            explanation: 'elif 按从上到下的顺序判断，命中第一个条件后就不再检查后面的分支，所以阈值要从高到低排列。',
            preset: { status: 'success', stdout: '95 A\n82 B\n60 C\n41 D\n' },
          },
        ],
        tags: ['if', 'elif'],
      },
      {
        id: 'py-loop-index',
        title: '同时需要序号和元素',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: 'range(len(...))',
            kind: 'bad',
            language: 'python',
            code: code`
              fruits = ["苹果", "香蕉", "橙子"]
              for i in range(len(fruits)):
                  print(i + 1, fruits[i])
            `,
            explanation: '结果正确，但要手动维护下标，容易写出差一错误（off-by-one），可读性也差。',
            preset: { status: 'success', stdout: '1 苹果\n2 香蕉\n3 橙子\n' },
          },
          {
            id: 'good',
            label: 'enumerate',
            kind: 'good',
            language: 'python',
            code: code`
              fruits = ["苹果", "香蕉", "橙子"]
              for no, fruit in enumerate(fruits, start=1):
                  print(no, fruit)
            `,
            explanation: 'enumerate 同时产出序号和元素，start 参数指定序号起点，意图一目了然。',
            preset: { status: 'success', stdout: '1 苹果\n2 香蕉\n3 橙子\n' },
          },
        ],
        tags: ['for', 'enumerate'],
      },
      {
        id: 'py-loop-control',
        title: 'break、continue 与 while',
        layout: 'tabs',
        variants: [
          {
            id: 'break-continue',
            label: 'break / continue',
            kind: 'neutral',
            language: 'python',
            code: code`
              balance = 30
              bought = 0
              prices = [12, 9, 15, 4]

              for price in prices:
                  if price > balance:
                      print(f"余额不足，跳过 {price} 元的商品")
                      continue          # 跳过本轮，继续下一件商品
                  balance -= price
                  bought += 1
                  if balance < 6:
                      print("余额低于 6 元，停止购买")
                      break             # 直接结束整个循环

              print(f"共购买 {bought} 件，剩余 {balance} 元")
            `,
            highlightLines: [8, 13],
            preset: {
              status: 'success',
              stdout: '余额不足，跳过 15 元的商品\n余额低于 6 元，停止购买\n共购买 3 件，剩余 5 元\n',
            },
          },
          {
            id: 'while',
            label: 'while',
            kind: 'neutral',
            language: 'python',
            code: code`
              # 次数事先不确定：一直执行，直到条件不再满足
              n = 100
              steps = 0
              while n != 1:
                  n = n // 2 if n % 2 == 0 else 3 * n + 1
                  steps += 1
              print(steps)
            `,
            explanation: '这是考拉兹猜想：偶数除以 2，奇数乘 3 加 1。100 需要 25 步回到 1，循环次数只有运行后才知道。',
            preset: { status: 'success', stdout: '25\n' },
          },
        ],
        tags: ['break', 'continue', 'while'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-heima-basics', focus: '判断语句与循环语句章节' },
      { resourceId: 'res-py-video-corey-loops', focus: '完整观看' },
    ],
    references: [{ resourceId: 'res-py-docs-zh', focus: '教程第 4 章「更多控制流工具」' }],
    caseIds: ['py-case-order-summary'],
    pitfalls: [
      {
        title: '遍历列表时修改同一个列表',
        description: '在 for 循环里对正在遍历的列表执行 remove，会让迭代跳过紧随其后的元素，导致漏删或漏处理。',
        fix: '遍历副本（for x in items[:]），或用列表推导式生成新列表：items = [x for x in items if 保留条件]。',
      },
      {
        title: 'while 循环忘记更新条件变量',
        description: '循环体里没有修改与条件相关的变量，程序陷入死循环，CPU 占满且没有任何输出。',
        fix: '写 while 时先写出让条件最终变为 False 的那条语句；调试时可以按 Ctrl+C 中断程序。',
      },
    ],
    checklist: [
      { id: 'choose-loop', text: '能根据场景选择 for 或 while' },
      { id: 'use-enumerate', text: '能用 enumerate 同时拿到序号与元素' },
      { id: 'break-vs-continue', text: '能说出 break 与 continue 的区别' },
    ],
  },
];

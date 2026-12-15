import { code, type ILesson } from '@/types';

export const functionsLessons: ILesson[] = [
  {
    id: 'py-functions',
    slug: 'functions',
    subjectId: 'python',
    moduleId: 'py-mod-functions',
    order: 1,
    title: '函数：定义、参数与返回值',
    summary: '用 def 把一段逻辑封装成函数：参数是输入，return 是输出，文档字符串说明函数做什么。',
    keyTakeaway:
      '一个函数只做一件事：输入通过参数传入，结果通过 return 返回，而不是读写全局变量或直接 print；没有 return 语句的函数返回 None。',
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '函数像一台榨汁机：放进水果（参数），按下开关，接住流出来的果汁（返回值）。同一台机器可以反复使用；机器只把果汁展示一下而不倒给你（只 print 不 return），你就没法把它端走继续用。',
      definition: '用 def 定义函数，参数是输入，return 把结果交还给调用方并结束函数；没有执行到 return 的函数返回 None。函数内部赋值的变量是局部变量，只在本次调用中存在；数据应通过参数传入、通过返回值传出，而不是读写全局变量。',
    },
    keyTerms: ['py-term-function', 'py-term-parameter', 'py-term-return', 'py-term-local-variable'],
    depthGuide: [
      { topic: 'def、参数、return 写出一个完整的函数', depth: 'master' },
      { topic: 'return 与 print 的区别', depth: 'master', note: '“函数里只 print”是最常见的错误' },
      { topic: '数据用参数传入、结果用返回值传出', depth: 'master' },
      { topic: '函数也是对象，可以赋值、作为参数传递', depth: 'understand' },
      { topic: 'global、nonlocal 关键字', depth: 'lookup', note: '读别人的代码时认得即可，自己尽量不用' },
      { topic: '把一段很长的脚本拆成多个函数', depth: 'delegate', note: '让 AI 拆分后，检查每个函数是否只做一件事、是否还在读写全局变量' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-control-flow', relation: '函数体里照样用 if 和 for' },
        { lessonId: 'py-list-tuple', relation: '用元组一次返回多个值' },
      ],
      usedIn: [
        { scenario: '默认值、关键字参数与可变参数让函数更灵活', lessonId: 'py-function-params' },
        { scenario: '把函数放进模块，供多个脚本复用', lessonId: 'py-modules-imports' },
        { scenario: '用 assert 和 pytest 验证函数的输入输出', lessonId: 'py-minimal-verification' },
        { scenario: '阶段综合实战：每条计价规则写成一个函数', caseId: 'py-case-checkout-calculator' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['函数', 'def', 'return', '文档字符串', 'None'],
    prerequisites: ['py-control-flow'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-functions.md',
    codeSnippets: [
      {
        id: 'py-func-return',
        title: '计算折后总价',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '在函数里 print',
            kind: 'bad',
            language: 'python',
            code: code`
              def total_price(prices):
                  print(sum(prices) * 0.9)

              result = total_price([100, 50])
              print(result)
            `,
            explanation: '函数只打印、不返回，调用方拿到的是 None，结果无法继续参与比较或计算。',
            preset: { status: 'success', stdout: '135.0\nNone\n' },
          },
          {
            id: 'good',
            label: 'return 结果',
            kind: 'good',
            lineNotes: [
              {
                line: 1,
                why: '定义函数：prices 是价格列表，discount 有默认值 0.9，调用时可以不传。',
                ifRemoved: '后面缩进的两行失去所属的函数，运行前就报 IndentationError: unexpected indent。',
              },
              {
                line: 2,
                why: '文档字符串说明函数做什么，help(total_price) 和第 7 行的 __doc__ 都会显示它。',
                ifRemoved: '函数照常计算，但第 7 行打印出 None。',
              },
              {
                line: 3,
                why: '把计算结果 return 给调用方，调用方才能继续比较、保存或计算。',
                ifRemoved: '函数没有返回值，result 是 None，第 6 行报 TypeError：None 不能和 100 比较大小。',
              },
              {
                line: 5,
                why: '调用函数并用变量接住返回值。只传了 prices，discount 取默认值 0.9。',
                ifRemoved: '第 6 行报 NameError: name \'result\' is not defined。',
              },
              { line: 6, why: '返回值是一个普通的数字，可以继续参与比较。', ifRemoved: '少了第一行输出。' },
              { line: 7, why: '读取函数的文档字符串。', ifRemoved: '少了第二行输出。' },
            ],
            language: 'python',
            code: code`
              def total_price(prices, discount=0.9):
                  """计算折后总价，保留两位小数。"""
                  return round(sum(prices) * discount, 2)

              result = total_price([100, 50])
              print(result, result > 100)
              print(total_price.__doc__)
            `,
            explanation: '把结果 return 给调用方，由调用方决定打印、保存还是继续计算；文档字符串可以通过 __doc__ 或 help() 查看。',
            preset: { status: 'success', stdout: '135.0 True\n计算折后总价，保留两位小数。\n' },
          },
        ],
        tags: ['return', 'docstring'],
      },
      {
        id: 'py-func-multi-return',
        title: '一次返回多个值',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'summarize.py',
            kind: 'neutral',
            language: 'python',
            filename: 'summarize.py',
            code: code`
              def summarize(scores):
                  """返回最低分、最高分与平均分。"""
                  return min(scores), max(scores), sum(scores) / len(scores)

              low, high, avg = summarize([72, 95, 88])
              print(low, high, round(avg, 1))
            `,
            explanation: 'return a, b, c 实际返回一个元组，调用处用解包一次拿到三个值。返回值超过三四个时，改用字典或 dataclass 更清楚。',
            preset: { status: 'success', stdout: '72 95 85.0\n' },
          },
        ],
        tags: ['元组', '解包'],
      },
      {
        id: 'py-func-type-assert',
        title: '写完函数顺手加类型标注与 3 行 assert 自检',
        description: '不需要等学完大型测试框架：给参数与返回值标上基础类型，顺手写 3 行 assert 覆盖正常值与空输入，立刻拦住 80% 低级错误。',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'discount_check.py',
            kind: 'good',
            language: 'python',
            filename: 'discount_check.py',
            code: code`
              def total_price(prices: list[float], discount: float = 0.9) -> float:
                  if not 0 <= discount <= 1:
                      raise ValueError(f"折扣率必须在 0 到 1 之间，收到: {discount}")
                  return round(sum(prices) * discount, 2)

              assert total_price([100.0, 50.0]) == 135.0
              assert total_price([]) == 0.0
              assert total_price([99.9], discount=1.0) == 99.9
              print("3 项最小边界自检全部通过")
            `,
            explanation: 'assert 条件为假时立即抛出 AssertionError 指明哪一行不符合预期，是验证自己或 AI 所写函数的最快手段。',
            preset: { status: 'success', stdout: '3 项最小边界自检全部通过\n' },
          },
        ],
        tags: ['类型标注', 'assert', '最小验证'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-functions', focus: '完整观看' },
      { resourceId: 'res-py-video-heima-basics', focus: '函数的定义、参数与返回值章节' },
    ],
    references: [{ resourceId: 'res-py-docs-zh', focus: '教程 4.8 节「定义函数」' }],
    caseIds: ['py-case-checkout-calculator'],
    pitfalls: [
      {
        title: '用 print 代替 return',
        description: '在函数内部 print 结果，看起来“能用”，但调用方拿不到值，函数也无法复用到写文件、生成报表等场景。',
        fix: '函数负责计算并 return，打印交给最外层的调用代码。',
      },
      {
        title: '在函数里读写全局变量',
        description: '函数的结果取决于全局变量当前的值，调用顺序一变结果就变，也很难单独测试。',
        fix: '把需要的数据作为参数传入，把新结果作为返回值传出。',
      },
    ],
    aiGuidance: {
      specPrompt: '请写一个 Python 函数 total_price(prices: list[float], discount: float = 1.0) -> float：返回折后总价并保留两位小数；discount 不在 0 到 1 之间时抛出 ValueError。要求：函数内部不 print、不读写全局变量，只通过参数接收数据、通过 return 返回结果；写一句文档字符串；最后给出 3 行 assert，覆盖正常值、空列表和 discount=1.0。',
      commonAiTraps: [
        'AI 在函数里直接 print 结果而不 return，调用方拿到 None，后续计算报 TypeError',
        'AI 在函数里读取或修改全局变量（如全局的 total、config），同一个调用在不同时刻结果不同',
      ],
      reviewChecklist: ['检查每条执行路径是否都有 return，不该返回 None 的地方有没有漏掉', '检查函数是否只依赖参数，没有读写全局变量', '检查是否用 assert 跑过正常值和空输入'],
    },
    debugChallenge: {
      title: '为什么“价格加税”的计算报了 TypeError',
      language: 'python',
      buggyCode: code`
        def tax(amount):
            print(round(amount * 0.06, 2))

        price = 100
        total = price + tax(price)
        print("含税价：", total)
      `,
      hint: 'tax(price) 运行时确实在屏幕上显示了 6.0，但这个值交给调用方了吗？',
      fixedCode: code`
        def tax(amount):
            return round(amount * 0.06, 2)

        price = 100
        total = price + tax(price)
        print("含税价：", total)
      `,
      explanation:
        'print 只是把值显示给人看，函数并没有把它交还给调用方；没有 return 的函数返回 None，于是 100 + None 报 TypeError: unsupported operand type(s) for +: \'int\' and \'NoneType\'。函数负责计算并 return，打印交给最外层的调用代码。',
    },
    checklist: [
      { id: 'define-func', text: '能写出带参数、返回值与文档字符串的函数' },
      { id: 'return-vs-print', text: '能说明 return 与 print 的区别' },
      { id: 'multi-return', text: '能返回多个值并在调用处解包' },
    ],
  },
  {
    id: 'py-function-params',
    slug: 'function-params',
    subjectId: 'python',
    moduleId: 'py-mod-functions',
    order: 2,
    title: '参数进阶：默认值、关键字参数与 *args / **kwargs',
    summary: '位置参数、关键字参数、默认参数、可变参数 *args 与 **kwargs，以及仅限关键字参数：让函数接口灵活又不易误用。',
    keyTakeaway:
      '默认值在函数定义时只计算一次，不能用列表、字典等可变对象作默认值；布尔开关之类的参数放在 * 之后，强制调用方写出参数名。',
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '默认参数像奶茶店的“默认七分糖”，不说就按默认做；关键字参数像在订单上写明“甜度：三分糖”，不会被店员听错位置；*args 和 **kwargs 像一个敞口的收纳箱，客人带来几件行李都能装下。',
      definition: '参数可以有默认值；调用时可以按位置或按名字传入；定义中单独的 * 之后的参数只能按名字传入。*args 收集多余的位置参数为元组，**kwargs 收集多余的关键字参数为字典。默认值在 def 执行时只计算一次，因此不能用可变对象作默认值。',
    },
    keyTerms: ['py-term-default-argument', 'py-term-keyword-argument', 'py-term-args-kwargs'],
    depthGuide: [
      { topic: '可变默认参数的陷阱与 None 哨兵写法', depth: 'master', note: 'Python 最经典的陷阱之一' },
      { topic: '用关键字参数调用含义不明显的参数', depth: 'master' },
      { topic: '读懂三种参数报错：missing、unexpected keyword、multiple values', depth: 'master' },
      { topic: '*args 与 **kwargs 分别收集成元组和字典', depth: 'understand' },
      { topic: '仅限位置参数 /', depth: 'lookup', note: '读标准库文档时认得即可' },
      { topic: '为参数很多的函数设计接口', depth: 'delegate', note: '让 AI 设计后，检查布尔开关是否都放在了 * 之后' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-functions', relation: '在函数定义与调用的基础上扩展参数的写法' },
        { lessonId: 'py-list-tuple', relation: '*args 把多余的位置参数收集成元组' },
        { lessonId: 'py-dict-set', relation: '**kwargs 把多余的关键字参数收集成字典' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：用仅限关键字参数防止把会员标记传错位置', caseId: 'py-case-checkout-calculator' },
        { scenario: 'requests.get 的 params、timeout 都以关键字参数传入', lessonId: 'py-requests-api' },
        { scenario: 'dataclass 的 field(default_factory=list) 解决的正是可变默认值问题', lessonId: 'py-dataclasses' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['参数', '默认参数', '关键字参数', '*args', '**kwargs'],
    prerequisites: ['py-functions'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-function-params.md',
    codeSnippets: [
      {
        id: 'py-mutable-default',
        title: '可变对象作默认参数',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: 'tags=[]',
            kind: 'bad',
            language: 'python',
            code: code`
              def add_tag(tag, tags=[]):
                  tags.append(tag)
                  return tags

              print(add_tag("新品"))
              print(add_tag("促销"))
            `,
            explanation: '默认列表只在 def 执行时创建一次，之后每次调用都在往同一个列表里追加，第二次调用带出了上一次的“新品”。',
            preset: { status: 'success', stdout: "['新品']\n['新品', '促销']\n" },
          },
          {
            id: 'good',
            label: 'tags=None',
            kind: 'good',
            language: 'python',
            code: code`
              def add_tag(tag, tags=None):
                  if tags is None:
                      tags = []
                  tags.append(tag)
                  return tags

              print(add_tag("新品"))
              print(add_tag("促销"))
            `,
            explanation: '用 None 作为“没有传值”的标记，在函数体内每次创建新列表。',
            preset: { status: 'success', stdout: "['新品']\n['促销']\n" },
          },
        ],
        tags: ['默认参数', 'None'],
      },
      {
        id: 'py-args-kwargs',
        title: '收集任意数量的参数',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'log.py',
            kind: 'neutral',
            lineNotes: [
              {
                line: 1,
                why: 'message 必填；*values 收集多余的位置参数；写在它后面的 level 只能用关键字传入；**context 收集其余的关键字参数。',
                ifRemoved: '函数体失去所属的 def，运行前就报 IndentationError: unexpected indent。',
              },
              {
                line: 2,
                why: '把级别、消息和所有附加值拼成列表；*map(str, values) 把元组里的每个值转成字符串后逐个展开。',
                ifRemoved: '第 3 行的 parts += 找不到这个局部变量，报 UnboundLocalError。',
              },
              {
                line: 3,
                why: '把 context 字典的每一项写成“键=值”，追加到列表末尾。',
                ifRemoved: '输出中不再有 user=ada、city=上海、sku=K-01 这些附加字段。',
              },
              { line: 4, why: '用空格把各部分连接成一行打印。', ifRemoved: '函数照常执行，但什么也不打印。' },
              {
                line: 6,
                why: '两个多余的位置参数进入 values，user 和 city 进入 context，level 取默认值 INFO。',
                ifRemoved: '少了第一行日志。',
              },
              { line: 7, why: 'level 用关键字传入，覆盖默认值；sku 进入 context。', ifRemoved: '少了第二行日志。' },
            ],
            language: 'python',
            filename: 'log.py',
            code: code`
              def log(message, *values, level="INFO", **context):
                  parts = [f"[{level}]", message, *map(str, values)]
                  parts += [f"{key}={value}" for key, value in context.items()]
                  print(" ".join(parts))

              log("订单创建", "A1024", 59.9, user="ada", city="上海")
              log("库存不足", level="WARN", sku="K-01")
            `,
            highlightLines: [1],
            explanation:
              '*values 把多余的位置参数收集为元组，**context 把多余的关键字参数收集为字典；写在 *values 之后的 level 只能通过 level= 传入。',
            preset: { status: 'success', stdout: '[INFO] 订单创建 A1024 59.9 user=ada city=上海\n[WARN] 库存不足 sku=K-01\n' },
          },
        ],
        tags: ['*args', '**kwargs', '仅限关键字参数'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-corey-functions', focus: '默认参数与 *args、**kwargs 部分' }],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '教程 4.9 节「函数定义详解」' },
      { resourceId: 'res-realpython', focus: '在站内搜索 Python args and kwargs 专题' },
    ],
    caseIds: ['py-case-checkout-calculator'],
    pitfalls: [
      {
        title: '用可变对象作默认参数',
        description: 'def f(items=[]) 中的列表在多次调用之间共享，数据会悄悄累积，是 Python 最经典的陷阱之一。',
        fix: '默认值写成 None，在函数体内判断 if items is None: items = []。',
      },
      {
        title: '调用时位置参数顺序传错',
        description: 'send_mail("报表已生成", "ops@example.com") 把标题和收件人传反了，函数不会报错，邮件却发错了地方。',
        fix: '参数较多或类型相同时用关键字参数调用；在定义处用 * 把容易混淆的参数设为仅限关键字参数。',
      },
    ],
    aiGuidance: {
      specPrompt: '请设计一个 Python 函数 export_report(path, rows, *, overwrite=False, encoding="utf-8", columns=None)：overwrite 与 encoding 必须以关键字传入；columns 为 None 时使用 rows 第一行的全部键，不能用 [] 或 {} 作默认值；参数校验失败时抛出带说明的 ValueError。请附上一个按位置传入 True 时报 TypeError 的示例。',
      commonAiTraps: [
        'AI 写出 def f(items=[]) 或 def f(cache={})，多次调用之间悄悄共享并累积数据',
        'AI 为了“灵活”给函数加上 **kwargs，参数名拼错也不会报错，值被静默忽略',
      ],
      reviewChecklist: [
        '检查默认值里是否出现 []、{}、set() 或 datetime.now()',
        '检查布尔开关和容易混淆的参数是否放在了 * 之后',
        '检查 **kwargs 是否真有必要，拼错的参数名会不会被悄悄吞掉',
      ],
    },
    debugChallenge: {
      title: '找出为什么下午的批次里混进了上午的订单',
      language: 'python',
      buggyCode: code`
        def add_order(order_id, batch=[]):
            batch.append(order_id)
            return batch

        morning = add_order("A1")
        afternoon = add_order("B1")
        print(morning, afternoon)
      `,
      hint: '默认值 [] 是在什么时候创建的？两次调用用的是不是同一个列表？',
      fixedCode: code`
        def add_order(order_id, batch=None):
            if batch is None:
                batch = []
            batch.append(order_id)
            return batch

        morning = add_order("A1")
        afternoon = add_order("B1")
        print(morning, afternoon)
      `,
      explanation:
        '默认值只在 def 执行时计算一次，两次调用拿到的是同一个列表：第二次调用往里追加了 B1，morning 和 afternoon 指向同一个对象，打印出来都是 [\'A1\', \'B1\']。用 None 作为“没有传值”的标记，在函数体内每次新建列表，两次调用才各自独立。',
    },
    checklist: [
      { id: 'mutable-default', text: '能解释可变默认参数的问题并写出 None 哨兵写法' },
      { id: 'args-kwargs', text: '能说出 *args 与 **kwargs 分别收集成什么类型' },
      { id: 'keyword-only', text: '能用 * 定义仅限关键字参数' },
    ],
  },
  {
    id: 'py-modules-imports',
    slug: 'modules-imports',
    subjectId: 'python',
    moduleId: 'py-mod-functions',
    order: 3,
    title: '模块、包与导入',
    summary: '一个 .py 文件就是一个模块，带 __init__.py 的目录是包；理解 import 的几种写法，用 if __name__ == "__main__" 区分被导入与直接运行。',
    keyTakeaway:
      '模块在第一次被导入时执行一次顶层代码；可复用的函数放进模块，只在直接运行时才执行的代码放进 if __name__ == "__main__": 块。',
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '模块像工具箱里的一个抽屉，同类的工具放在一起，需要时拉开这一格取用；包像一整个工具柜，把相关的抽屉收在一起。if __name__ == "__main__" 像抽屉上的“仅供展示”标签：自己打开时演示一遍，被别人借用时就不演示了。',
      definition: '每个 .py 文件都是一个模块，用 import 导入后可以使用其中的函数和变量；模块的顶层代码只在第一次导入时执行一次。包含 __init__.py 的文件夹是包。直接运行一个文件时，它的 __name__ 是 "__main__"，被导入时则是模块名。',
    },
    keyTerms: ['py-term-module', 'py-term-package', 'py-term-stdlib'],
    depthGuide: [
      { topic: 'import x、from x import y、import x as z 的用法', depth: 'master' },
      { topic: 'if __name__ == "__main__": 的作用', depth: 'master' },
      { topic: '读懂 ModuleNotFoundError 与 ImportError 的常见原因', depth: 'master' },
      { topic: 'sys.path 的查找顺序与 sys.modules 缓存', depth: 'understand' },
      { topic: '相对导入与 python -m 的写法', depth: 'lookup' },
      { topic: '把一个大脚本拆成多个模块组成的包', depth: 'delegate', note: '让 AI 拆分后，检查有没有循环导入，以及是否还能用 uv run 正常运行' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-functions', relation: '模块里放的主要是函数' },
        { lessonId: 'py-first-script', relation: '运行的脚本所在的目录排在导入搜索路径的最前面' },
      ],
      usedIn: [
        { scenario: 'pytest 通过导入模块来测试其中的函数', lessonId: 'py-minimal-verification' },
        { scenario: 'from pathlib import Path 就是从标准库导入', lessonId: 'py-pathlib-files' },
        { scenario: '阶段综合实战：把计价函数放进 checkout.py 模块', caseId: 'py-case-checkout-calculator' },
        { scenario: '第三方包的安装、版本与锁定', lessonId: 'py-dependency-management' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['import', '模块', '包', '__name__', '标准库'],
    prerequisites: ['py-functions'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-modules-imports.md',
    codeSnippets: [
      {
        id: 'py-module-main-guard',
        title: '把工具函数拆进独立模块',
        layout: 'tabs',
        variants: [
          {
            id: 'pricing',
            label: 'pricing.py',
            kind: 'neutral',
            lineNotes: [
              {
                line: 1,
                why: '模块的文档字符串，说明这个模块提供什么；导入后可以用 pricing.__doc__ 查看。',
                ifRemoved: '程序照常运行，只是模块少了说明。',
              },
              {
                line: 3,
                why: '模块级常量，名字全大写表示不应修改；其他模块可以 from pricing import TAX_RATE。',
                ifRemoved: '调用 with_tax 时报 NameError: name \'TAX_RATE\' is not defined。',
              },
              {
                line: 6,
                why: '定义供其他模块导入使用的函数。',
                ifRemoved: '第 7 行失去所属的函数，运行前就报 IndentationError: unexpected indent。',
              },
              { line: 7, why: '计算含税价并保留两位小数。', ifRemoved: '函数没有了函数体，运行前就报 IndentationError。' },
              {
                line: 10,
                why: '直接运行 pricing.py 时 __name__ 等于 "__main__"；被 main.py 导入时它等于 "pricing"，这一块会被跳过。',
                ifRemoved: '下面的自测代码被当成 with_tax 中 return 之后的代码，永远不会执行，直接运行也看不到自测结果。',
              },
              {
                line: 12,
                why: '自测：直接运行时打印 with_tax(100) 的结果 106.0。',
                ifRemoved: 'if 语句没有了代码块，运行前就报 IndentationError。',
              },
            ],
            language: 'python',
            filename: 'pricing.py',
            code: code`
              """价格计算相关的工具函数。"""

              TAX_RATE = 0.06


              def with_tax(amount):
                  return round(amount * (1 + TAX_RATE), 2)


              if __name__ == "__main__":
                  # 只有直接运行 python pricing.py 时才执行，被导入时跳过
                  print("自测：", with_tax(100))
            `,
            highlightLines: [10],
            preset: { status: 'success', stdout: '自测： 106.0\n' },
          },
          {
            id: 'main',
            label: 'main.py',
            kind: 'neutral',
            language: 'python',
            filename: 'main.py',
            code: code`
              import pricing
              from pricing import TAX_RATE, with_tax

              print(with_tax(200), TAX_RATE)
              print(pricing.__name__)
            `,
            explanation: '导入 pricing 时 __name__ 的值是模块名 "pricing"，所以自测代码不会执行；直接运行 pricing.py 时 __name__ 才是 "__main__"。',
            preset: { status: 'success', stdout: '212.0 0.06\npricing\n' },
          },
          {
            id: 'layout',
            label: '包的目录结构',
            kind: 'neutral',
            language: 'text',
            code: code`
              order-tool/
              ├── pyproject.toml
              └── src/
                  └── order_tool/
                      ├── __init__.py      # 标记这是一个包，可以为空
                      ├── pricing.py
                      └── cli.py           # from order_tool.pricing import with_tax
            `,
            explanation: 'uv init --package 会生成这种 src 布局：包目录名用下划线，项目名可以用连字符。',
          },
        ],
        tags: ['__name__', '包'],
      },
      {
        id: 'py-import-star',
        title: '通配导入覆盖了内置函数',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: 'from os import *',
            kind: 'bad',
            language: 'python',
            filename: 'save.py',
            code: code`
              from os import *

              with open("notes.txt", "w") as f:
                  f.write("hello")
            `,
            explanation: 'os 模块里也有一个 open 函数（底层的文件描述符接口），通配导入用它覆盖了内置的 open，参数含义完全不同。',
            preset: {
              status: 'error',
              stderr: code`
                Traceback (most recent call last):
                  File "save.py", line 3, in <module>
                    with open("notes.txt", "w") as f:
                         ~~~~^^^^^^^^^^^^^^^^^^
                TypeError: 'str' object cannot be interpreted as an integer
              `,
            },
          },
          {
            id: 'good',
            label: 'import os',
            kind: 'good',
            language: 'python',
            filename: 'save.py',
            code: code`
              import os

              with open("notes.txt", "w", encoding="utf-8") as f:
                  f.write("hello")
              print(os.path.exists("notes.txt"))
            `,
            explanation: '保留模块命名空间：os.open 与内置 open 互不干扰，读代码的人也能一眼看出名字来自哪里。',
            preset: { status: 'success', stdout: 'True\n' },
          },
        ],
        tags: ['import', '命名空间'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-modules', focus: '完整观看' },
      { resourceId: 'res-py-video-corey-name-main', focus: '完整观看' },
    ],
    references: [{ resourceId: 'res-py-docs-zh', focus: '教程第 6 章「模块」' }],
    caseIds: ['py-case-checkout-calculator'],
    pitfalls: [
      {
        title: '通配导入覆盖同名函数',
        description: 'from 模块 import * 会把模块里的公开名字全部倒进当前命名空间，静默覆盖内置函数或之前导入的同名对象。',
        fix: '使用 import 模块 或 from 模块 import 具体名字；代码检查工具 ruff 的 F403 规则会提示通配导入。',
      },
      {
        title: '循环导入',
        description: 'a.py 导入 b.py，b.py 又在顶层导入 a.py，运行时报 ImportError: cannot import name ... (most likely due to a circular import)。',
        fix: '把两边都依赖的代码提取到第三个模块；或者把其中一处导入移到用到它的函数内部。',
      },
    ],
    aiGuidance: {
      specPrompt: '请把下面这个 300 行的脚本整理成一个包：包名 order_tool，放在 src/ 布局下，按“读取数据 / 计算 / 输出报表”拆成三个模块，入口放在 cli.py 的 if __name__ == "__main__": 中。要求：一律使用绝对导入；不使用 from x import *；模块之间不能循环导入；给出新的目录结构和每个文件的内容。',
      commonAiTraps: [
        'AI 为了省事写 from utils import *，悄悄覆盖了同名的内置函数或其他模块的函数',
        'AI 拆分后让 a.py 与 b.py 在顶层互相导入，运行时报 cannot import name ... (most likely due to a circular import)',
      ],
      reviewChecklist: [
        '检查是否存在通配导入 from x import *',
        '检查模块顶层是否只有导入、常量和定义，执行逻辑是否都放进了 if __name__ == "__main__":',
        '检查有没有两个模块在顶层互相导入',
      ],
    },
    debugChallenge: {
      title: '为什么一导入 pricing 模块，屏幕上就多出了自测结果',
      language: 'python',
      buggyCode: code`
        # pricing.py
        TAX_RATE = 0.06


        def with_tax(amount):
            return round(amount * (1 + TAX_RATE), 2)


        print("自测：", with_tax(100))
        assert with_tax(0) == 0
      `,
      hint: '模块被 import 时，它的顶层代码会不会执行？怎样区分“直接运行”和“被导入”？',
      fixedCode: code`
        # pricing.py
        TAX_RATE = 0.06


        def with_tax(amount):
            return round(amount * (1 + TAX_RATE), 2)


        if __name__ == "__main__":
            print("自测：", with_tax(100))
            assert with_tax(0) == 0
      `,
      explanation:
        '导入模块时，Python 会把它的顶层代码从头到尾执行一遍，所以每个 import pricing 的脚本都会先打印一行“自测：106.0”，自测代码如果出错还会让导入方直接崩溃。把只在直接运行时才需要的代码放进 if __name__ == "__main__": 块：直接运行时 __name__ 是 "__main__"，被导入时是 "pricing"，这一块就会被跳过。',
    },
    checklist: [
      { id: 'import-forms', text: '能区分 import x、from x import y 与 import x as z 的用法' },
      { id: 'main-guard', text: '能说明 if __name__ == "__main__" 的作用' },
      { id: 'package-layout', text: '能把一个脚本拆分为包含多个模块的包' },
    ],
  },
  {
    id: 'py-minimal-verification',
    slug: 'minimal-verification',
    subjectId: 'python',
    moduleId: 'py-mod-functions',
    order: 4,
    title: '最小验证习惯：类型标注、assert 与 5 行 pytest',
    summary: '把验证能力前移到日常写函数的第一天：用基础类型标注写清输入输出契约，用 assert 守住不变量，用 5 行 pytest 自动覆盖空值与异常边界。',
    keyTakeaway:
      '凡是没有经过空值、零值与非法输入检验的函数（尤其是 AI 生成的代码）都默认存在暗坑；写一个 5 行 test_*.py 文件跑一遍 uv run pytest 只需 3 秒。',
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '类型标注像药瓶上的标签，写清楚该怎么用；assert 像出厂前的质检章，不合格当场拦下；pytest 像一张固定的检验单，每次改完零件都按单子把所有项目重新检查一遍。',
      definition: '类型标注用“参数: 类型”和“-> 返回类型”写明函数的约定，运行时不检查，由编辑器与静态检查工具使用。assert 在条件为假时抛出 AssertionError，用于自检和测试，不能用来校验用户输入。pytest 自动运行 test_ 开头的测试函数并报告结果。',
    },
    keyTerms: ['py-term-type-hint', 'py-term-assert', 'py-term-unit-test'],
    depthGuide: [
      { topic: '四类输入：典型值、空值与零值、临界值、非法输入', depth: 'master' },
      { topic: '写完函数就用 assert 检查临界值', depth: 'master' },
      { topic: 'assert 只用于自检，外部输入用 if + raise 校验', depth: 'master' },
      { topic: '类型标注在运行时不生效', depth: 'understand' },
      { topic: 'pytest 的参数化、夹具与更多命令行参数', depth: 'lookup', note: '学到工程化模块时再展开' },
      { topic: '根据规则批量生成测试用例', depth: 'delegate', note: '让 AI 生成后，自己逐条确认预期值，不要让同一个 AI 既写代码又出题' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-functions', relation: '验证的对象是函数的输入与输出' },
        { lessonId: 'py-modules-imports', relation: '测试文件通过 import 使用被测模块' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：用断言守住计价规则的临界值', caseId: 'py-case-checkout-calculator' },
        { scenario: 'pytest.raises 检查函数是否按约定抛出异常', lessonId: 'py-exceptions' },
        { scenario: '更完整的 pytest 用法：参数化、夹具与覆盖率', lessonId: 'py-pytest' },
        { scenario: '类型标注同样是 dataclass 定义字段的方式', lessonId: 'py-dataclasses' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 30,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['assert', '类型标注', 'pytest', '边界测试', 'AI 验证'],
    prerequisites: ['py-modules-imports'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-minimal-verification.md',
    codeSnippets: [
      {
        id: 'py-mvp-five-line-pytest',
        title: '5 行 pytest 守住业务函数的正常值与边界值',
        layout: 'tabs',
        variants: [
          {
            id: 'impl',
            label: 'shipping.py',
            kind: 'good',
            language: 'python',
            filename: 'shipping.py',
            code: code`
              def calc_shipping_fee(order_amount: float) -> float:
                  """满 99 元包邮；不满收 8 元运费；0 元空单不收运费；负数报错。"""
                  if order_amount < 0:
                      raise ValueError("订单金额不能为负数")
                  if order_amount == 0 or order_amount >= 99:
                      return 0.0
                  return 8.0
            `,
          },
          {
            id: 'test',
            label: 'test_shipping.py（5 行核心校验）',
            kind: 'good',
            language: 'python',
            filename: 'test_shipping.py',
            code: code`
              import pytest
              from shipping import calc_shipping_fee

              def test_shipping_boundaries() -> None:
                  assert calc_shipping_fee(0) == 0.0
                  assert calc_shipping_fee(98.9) == 8.0
                  assert calc_shipping_fee(99.0) == 0.0
                  with pytest.raises(ValueError):
                      calc_shipping_fee(-10)
            `,
            explanation: '无需继承任何测试基类：文件名以 test_ 开头、函数以 test_ 开头，执行 uv run pytest 即自动发现并核对全部断言与预期异常。',
          },
        ],
        tags: ['pytest', '边界校验', '类型标注'],
      },
      {
        id: 'py-mvp-assert-vs-raise',
        title: '内部自检用 assert，外部输入校验用 if + raise',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '用 assert 校验用户输入',
            kind: 'bad',
            language: 'python',
            code: code`
              def withdraw(balance: float, amount: float) -> float:
                  # 隐患：python -O 优化模式会直接删掉所有 assert 语句，校验瞬间失效！
                  assert amount > 0, "取款金额必须大于 0"
                  assert amount <= balance, "余额不足"
                  return balance - amount
            `,
            explanation: 'assert 只用于测试与开发期自检，Python 以 -O 标志运行时会跳过所有 assert。',
          },
          {
            id: 'good',
            label: '业务校验用 raise，测试断言用 assert',
            kind: 'good',
            lineNotes: [
              {
                line: 1,
                why: '类型标注写明余额、取款金额和返回值都是浮点数；它只是说明，运行时不检查。',
                ifRemoved: '函数体失去所属的 def，运行前就报 IndentationError: unexpected indent。',
              },
              {
                line: 2,
                endLine: 3,
                why: '业务校验用 if + raise：取款金额必须为正且不超过余额，以 python -O 运行时也照样生效。',
                ifRemoved: '非法取款不再被拒绝；而本例唯一的断言只覆盖了正常值，删掉后程序照样输出“最小断言验证通过”，这正说明测试还缺少非法输入的用例。',
              },
              { line: 4, why: '返回取款后的余额，保留两位小数。', ifRemoved: '函数返回 None，第 7 行的断言失败，抛出 AssertionError。' },
              { line: 7, why: 'assert 检查一个正常值：100 - 35.5 应该等于 64.5。', ifRemoved: '程序仍然打印“通过”，但实际上什么也没有验证。' },
              { line: 8, why: '所有断言都通过才会执行到这一行。', ifRemoved: '验证照常进行，只是通过时没有任何提示。' },
            ],
            language: 'python',
            code: code`
              def withdraw(balance: float, amount: float) -> float:
                  if amount <= 0 or amount > balance:
                      raise ValueError("非法取款金额或余额不足")
                  return round(balance - amount, 2)

              # 测试脚本中用 assert 验证函数行为
              assert withdraw(100.0, 35.5) == 64.5
              print("最小断言验证通过")
            `,
            explanation: '生产函数内用显式 if + raise ValueError 拒绝脏数据；测试代码中用 assert 简洁核对返回值。',
            preset: { status: 'success', stdout: '最小断言验证通过\n' },
          },
        ],
        tags: ['assert', 'raise'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-arjan-pytest', focus: '开篇最小 pytest 测试函数与边界断言部分' }],
    references: [
      { resourceId: 'res-pytest-docs', focus: 'Get Started：编写并运行第一个 5 行测试' },
      { resourceId: 'res-mypy-docs', focus: 'Type hints cheat sheet 中的函数参数与返回值标注' },
    ],
    caseIds: ['py-case-checkout-calculator'],
    pitfalls: [
      {
        title: '只测“阳光路径”不测空值与临界点',
        description: '只传一个正常列表 [10, 20] 看一眼输出就觉得写对了，上线遇到空列表 []、0 或恰好等于包邮线 99.0 时立刻出错。',
        fix: '写测试固定凑齐四类输入：典型正常值、空值/零值、临界阈值（如 98.99 与 99.0）、非法输入（负数/None）。',
      },
      {
        title: '浮点数直接用 == 比较算术结果',
        description: '0.1 + 0.2 在二进制浮点中等于 0.30000000000000004，直接 assert a + b == 0.3 会失败。',
        fix: '金额先 round 到分或使用 Decimal；科学计算测试使用 pytest.approx(0.3) 或 math.isclose。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请为给定的 Python 业务函数补充完整的基础类型标注（参数与返回值），并在独立的 test_*.py 文件中编写不超过 15 行的 pytest 测试，必须覆盖：正常输入、空容器/零值、临界边界值，以及使用 pytest.raises 验证非法输入抛出的具体异常。',
      commonAiTraps: [
        'AI 常直接用 == 断言未经 round 的浮点运算结果，导致测试偶发失败',
        'AI 常为了凑测试通过，按照有 Bug 的实现代码反推错误的预期值写进 assert',
      ],
      reviewChecklist: [
        '人工独立心算每一条 assert 右侧的期望结果，绝不盲信 AI 自己算的期望值',
        '确认包含空输入（[] / "" / 0）与临界值（< / == / > 阈值）断言',
        '确认生产代码的输入防呆使用的是 if + raise 而非 assert',
      ],
    },
    debugChallenge: {
      title: '找出这段 AI 编写的测试为什么漏放过了“满 100 减 20”的临界点 Bug',
      language: 'python',
      buggyCode: code`
        def apply_coupon(amount: float) -> float:
            # 需求：满 100 元（含 100 元）立减 20 元
            if amount > 100:
                return amount - 20
            return amount

        def test_apply_coupon() -> None:
            assert apply_coupon(50) == 50
            assert apply_coupon(120) == 100
      `,
      hint: '当顾客凑单恰好凑到 100.0 元整时，函数返回了多少？测试测了 100 吗？',
      fixedCode: code`
        def apply_coupon(amount: float) -> float:
            # 修复：满 100 元含临界点 100，应使用 >=
            if amount >= 100:
                return amount - 20
            return amount

        def test_apply_coupon() -> None:
            assert apply_coupon(99.99) == 99.99
            assert apply_coupon(100.0) == 80.0
            assert apply_coupon(120.0) == 100.0
      `,
      explanation:
        'AI 生成业务代码时极易混淆 > 与 >=，同时生成的测试往往只挑远离阈值的 50 和 120，导致两个测试全绿却漏掉了 100.0 这个最关键的边界点。',
    },
    checklist: [
      { id: 'type-hints-basic', text: '能为函数的参数和返回值添加基础类型标注' },
      { id: 'five-line-pytest', text: '能写出覆盖正常值、空值、临界值与异常的 5 行 pytest 测试' },
    ],
  },
  {
    id: 'py-scope-closure',
    slug: 'scope-closure',
    subjectId: 'python',
    moduleId: 'py-mod-functions',
    order: 5,
    title: '作用域与闭包',
    summary: 'Python 按 LEGB 顺序查找名字；内层函数可以记住外层函数的变量形成闭包，这是装饰器与回调函数的基础。',
    keyTakeaway:
      '在函数内给一个名字赋值，它就成了局部变量；修改外层函数的变量用 nonlocal，修改模块级变量用 global（应尽量避免）。闭包让函数携带自己的状态。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'advanced',
    tags: ['作用域', 'LEGB', '闭包', 'nonlocal', 'global'],
    prerequisites: ['py-function-params'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-closure-counter',
        title: '在函数里修改外层变量',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '直接 +=',
            kind: 'bad',
            language: 'python',
            filename: 'counter.py',
            code: code`
              count = 0

              def increase():
                  count += 1
                  return count

              increase()
            `,
            explanation: '函数体内出现了对 count 的赋值，Python 在编译时就把它判定为局部变量；执行 += 时局部的 count 还没有值。',
            preset: {
              status: 'error',
              stderr: code`
                Traceback (most recent call last):
                  File "counter.py", line 7, in <module>
                    increase()
                    ~~~~~~~~^^
                  File "counter.py", line 4, in increase
                    count += 1
                    ^^^^^
                UnboundLocalError: cannot access local variable 'count' where it is not associated with a value
              `,
            },
          },
          {
            id: 'good',
            label: '闭包 + nonlocal',
            kind: 'good',
            language: 'python',
            filename: 'counter.py',
            code: code`
              def make_counter():
                  count = 0

                  def increase():
                      nonlocal count
                      count += 1
                      return count

                  return increase

              counter = make_counter()
              print(counter(), counter(), counter())
              print(make_counter()())
            `,
            explanation: '每次调用 make_counter 都会创建一个新的 count，被返回的 increase 记住了它；不同计数器之间互不影响。',
            preset: { status: 'success', stdout: '1 2 3\n1\n' },
          },
        ],
        tags: ['nonlocal', 'UnboundLocalError'],
      },
      {
        id: 'py-closure-late-binding',
        title: '循环中创建的闭包',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '直接引用循环变量',
            kind: 'bad',
            language: 'python',
            code: code`
              multipliers = [lambda x: x * i for i in range(3)]
              print([m(10) for m in multipliers])
            `,
            explanation: '闭包记住的是变量 i 本身而不是创建时的值，调用时循环早已结束，三个函数看到的 i 都是 2。',
            preset: { status: 'success', stdout: '[20, 20, 20]\n' },
          },
          {
            id: 'good',
            label: '用默认参数固定当前值',
            kind: 'good',
            language: 'python',
            code: code`
              multipliers = [lambda x, i=i: x * i for i in range(3)]
              print([m(10) for m in multipliers])
            `,
            explanation: '默认参数在函数创建时求值，每个 lambda 都保存了当时的 i；也可以用 functools.partial 达到同样效果。',
            preset: { status: 'success', stdout: '[0, 10, 20]\n' },
          },
        ],
        tags: ['闭包', '延迟绑定'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-scope', focus: '完整观看' },
      { resourceId: 'res-py-video-corey-closures', focus: '完整观看' },
    ],
    references: [{ resourceId: 'res-py-docs-zh', focus: '教程 9.2 节「Python 作用域和命名空间」' }],
    caseIds: [],
    pitfalls: [
      {
        title: '函数内修改外部变量报 UnboundLocalError',
        description: '只要函数体里出现对某个名字的赋值（包括 +=），这个名字在整个函数内都被当作局部变量。',
        fix: '优先把值作为参数传入、作为返回值传出；确实需要修改外层函数的变量时使用 nonlocal。',
      },
      {
        title: '循环里创建的回调都拿到最后一个值',
        description: '在循环中定义的 lambda 或内部函数引用了循环变量，等到真正调用时，它们看到的都是循环结束时的值。',
        fix: '用默认参数 i=i 在创建时固定当前值，或者用 functools.partial 绑定参数。',
      },
    ],
    checklist: [
      { id: 'legb', text: '能说出 LEGB 名字查找顺序' },
      { id: 'nonlocal', text: '能用 nonlocal 在闭包中修改外层变量' },
      { id: 'late-binding', text: '能解释循环中创建的闭包为什么拿到同一个值' },
    ],
  },
];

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
    plainIntro: {
      analogy: '函数像一台标清进料口和出料口的榨汁机：塞进苹果（参数），机器按固定工序榨完吐出果汁（return 返回值）；只把屏幕亮一下给你看（print）却不吐果汁，下一道工序根本接不到料。',
      definition: '用 def 定义的可复用代码块：参数接收输入，return 把计算结果交回给调用方，docstring 记录职责说明；未执行 return 时默认返回 None。',
    },
    keyTerms: ['py-term-function', 'py-term-variable', 'py-term-type', 'py-term-indent'],
    depthGuide: [
      { topic: 'def 定义函数、参数输入与 return 返回值', depth: 'master', note: '彻底区分 return 与 print，养成函数只算不乱打印的习惯' },
      { topic: '用元组一次返回多个值并在调用处解包', depth: 'master', note: '返回值超过 3 个时改用字典或 dataclass' },
      { topic: '顺手加基础类型标注与 3 行 assert 自检', depth: 'understand', note: '给参数和返回值写明预期类型，写完函数立刻测一遍边界' },
      { topic: 'docstring 的 Google / NumPy 风格细节', depth: 'lookup', note: '团队项目需要生成文档时按规范查阅' },
      { topic: '把一段 80 行的杂糅脚本拆分成职责单一的小函数', depth: 'delegate', note: '先让 AI 列出拟拆分的函数签名与输入输出，确认后再改写并跑测试核对' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-control-flow', relation: '函数内部由条件判断与循环组成，把一段零散逻辑封装成可重复调用的单元' },
        { lessonId: 'py-list-tuple', relation: '函数多返回值本质上是返回元组，调用方用解包语法接收' },
      ],
      usedIn: [
        { scenario: '进阶设计默认参数、关键字参数与 *args / **kwargs', lessonId: 'py-function-params' },
        { scenario: '把多个通用函数放进独立模块按需导入', lessonId: 'py-modules-imports' },
        { scenario: '阶段综合实战：把满减、税费与运费拆分成独立计价函数', caseId: 'py-case-checkout-calculator' },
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
              { line: 1, why: '定义函数名与参数：prices 是必填项，discount 带默认值 0.9（不传时按九折算）。', ifRemoved: '第 2–3 行失去所属的 def 报 IndentationError，第 5 行报 NameError。' },
              { line: 2, why: '首行三引号文档字符串（docstring）说明函数职责，编辑器悬停与 help() 会直接显示它。', ifRemoved: '不影响计算，但第 7 行 total_price.__doc__ 会打印 None。' },
              { line: 3, why: '把计算结果用 return 交回给调用方，而不是在函数内部 print。', ifRemoved: '函数没有返回值，result 变成 None，第 6 行比较 None > 100 会直接抛 TypeError。' },
              { line: 5, why: '调用函数并用 result 接住返回值，此时不传 discount 自动使用 0.9。', ifRemoved: '第 6 行找不到 result，报 NameError。' },
              { line: 6, why: '因为拿到了真实数值，调用方既能打印也能继续参与 > 100 等业务比较。', ifRemoved: '看不到折后总价与比较结果。' },
              { line: 7, why: '读取 __doc__ 验证文档字符串已绑定在函数对象上。', ifRemoved: '少打印一行文档说明。' },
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
      specPrompt:
        '请将以下计价规则封装成纯函数（无全局状态、不在函数内直接 print）：1) 明确写出每个参数与返回值的 Python 类型标注；2) 附一句简明 docstring 说明输入单位与舍入规则；3) 遇到非法输入（如负价、空必需字段）主动 raise ValueError；4) 在函数末尾给出 3 条 assert 边界校验用例。',
      commonAiTraps: [
        'AI 常把展示层的 print() 与业务计算混在同一个函数里，甚至依赖函数外的全局变量导致无法复测',
        'AI 写分支判断时偶尔漏写末尾的 return，导致某些输入悄悄返回 None 而在下游很远处才抛 TypeError',
      ],
      reviewChecklist: [
        '确认函数所有条件分支都有显式且类型一致的 return（不会意外落空返回 None）',
        '确认函数只依赖参数输入，没有悄悄读取或修改模块级全局变量',
        '确认函数名使用清晰动词短语且只做一件事，没有把计算和打印绑死',
      ],
    },
    debugChallenge: {
      title: '找出这段分段运费函数为什么在金额为 50 元时让下游加法崩溃',
      language: 'python',
      buggyCode: code`
        def shipping_fee(amount: float) -> float:
            if amount >= 99:
                return 0.0
            elif amount > 0:
                print(8.0)
            else:
                return 0.0

        total = 50.0 + shipping_fee(50.0)
        print(total)
      `,
      hint: '当 amount = 50.0 走进 elif 分支时，函数执行了 print(8.0)，那它真正 return 了什么给调用方？',
      fixedCode: code`
        def shipping_fee(amount: float) -> float:
            if amount >= 99 or amount <= 0:
                return 0.0
            return 8.0

        total = 50.0 + shipping_fee(50.0)
        print(total)
      `,
      explanation:
        'elif 分支误把 return 8.0 写成了 print(8.0)，函数执行完毕没有遇到 return 便隐式返回 None，外层计算 50.0 + None 时直接抛出 TypeError: unsupported operand type(s) for +: \'float\' and \'NoneType\'。',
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
    plainIntro: {
      analogy: '函数参数像咖啡点单：位置参数按固定顺序报“美式、大杯”，关键字参数显式点名“糖=少糖、冰=去冰”；而写 def f(items=[]) 就像所有顾客共用同一个公用杯子，上一位加的糖会一直留在杯里。',
      definition: 'Python 函数支持位置参数、关键字参数、默认值、收集多余位置参数的 *args（元组）与收集关键字参数的 **kwargs（字典），以及用 * 分隔的仅限关键字参数；可变默认值必须用 None 哨兵替代。',
    },
    keyTerms: ['py-term-function', 'py-term-list', 'py-term-dict', 'py-term-bool'],
    depthGuide: [
      { topic: '用 None 哨兵避免可变默认参数（[] / {}）串数据', depth: 'master', note: 'Python 高频面试与线上事故源头，看到 def f(x=[]) 必须立刻警觉' },
      { topic: '关键字参数调用与用 * 定义仅限关键字参数', depth: 'master', note: '多布尔开关或同类型参数必用，防止传反顺序' },
      { topic: '*args 与 **kwargs 在定义处打包与在调用处解包的含义', depth: 'understand', note: '读懂装饰器与第三方库文档签名（如 requests.get）的基础' },
      { topic: '仅限位置参数（/）与 inspect.signature', depth: 'lookup', note: '阅读标准库或写底层框架时再查阅' },
      { topic: '给遗留的多参数函数重构更清晰的参数签名', depth: 'delegate', note: '让 AI 提出带 * 关键字约束的新签名，并确认兼容所有现有调用点' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-functions', relation: '上一课学会了基础参数与 return，本课把函数接口设计得更灵活、更防呆' },
        { lessonId: 'py-dict-set', relation: '**kwargs 收集成字典，**mapping 解包也直接作用在字典上' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：给结账计算器设计带默认税率与仅限关键字折扣参数的函数签名', caseId: 'py-case-checkout-calculator' },
        { scenario: '理解 requests.get(url, params=..., timeout=...) 等第三方库的可选关键字参数', lessonId: 'py-requests-api' },
        { scenario: '编写接收任意参数转发的通用装饰器', lessonId: 'py-decorators' },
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
            lineNotes: [
              { line: 1, why: '用不可变的 None 当哨兵默认值，避免列表在 def 定义时只创建一次被反复共享。', ifRemoved: '下面函数体失去所属的 def 报 IndentationError，后续调用报 NameError。' },
              {
                line: 2,
                endLine: 3,
                why: '每次未传 tags 时都在函数调用现场新建一个干净的空列表，互相彻底隔离。',
                ifRemoved: '第 4 行在 None 上调用 .append() 会直接抛 AttributeError。',
              },
              { line: 4, why: '把本次传入的标签追加进当前独立的列表。', ifRemoved: '函数永远返回空列表 []，漏掉传入的标签。' },
              { line: 5, why: '返回更新后的标签列表给调用方。', ifRemoved: '函数隐式返回 None，下面两行都打印 None。' },
              { line: 7, why: '第一次调用未传 tags，得到独立列表 [\'新品\']。', ifRemoved: '看不到第一次调用结果。' },
              { line: 8, why: '第二次调用再次新建列表，只包含 [\'促销\']，证明两次调用完全没有串数据。', ifRemoved: '无法直观对比两次调用是否相互污染。' },
            ],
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
      specPrompt:
        '请为这个多选项 Python 函数重新设计参数签名：1) 严禁把 []、{}、set() 或 datetime.now() 写成参数默认值，一律用 None 哨兵在函数体内初始化；2) 超过 2 个以上的同类型参数或布尔开关（如 dry_run、include_tax）必须放在 * 之后设为仅限关键字参数；3) 不要为了省事滥用 **kwargs 掩盖真实支持的参数名。',
      commonAiTraps: [
        'AI 生成缓存、日志或收集函数时常写出 def collect(item, buf=[]) 或 def record(msg, at=datetime.now())，导致跨次调用串数据或时间戳冻死在启动那一秒',
        'AI 喜欢用 **kwargs 吞下所有参数，调用方拼错参数名（如 discont=0.8）时被静默忽略毫不报错',
      ],
      reviewChecklist: [
        '扫描所有 def 语句的默认值，确认没有出现 []、{}、set() 或函数调用（如 now()）',
        '确认布尔开关与容易混淆的同类型可选参数位于 * 之后强制关键字传参',
        '确认没有无理由地用 **kwargs 吞掉拼错的参数名',
      ],
    },
    debugChallenge: {
      title: '找出这段订单草稿构造函数为什么会把上一位顾客的赠品和旧时间戳带给下一位顾客',
      language: 'python',
      buggyCode: code`
        from datetime import datetime

        def create_draft(user: str, items=[], created_at=datetime.now()) -> dict:
            items.append("欢迎贴纸")
            return {"user": user, "items": items, "created_at": created_at}

        d1 = create_draft("张三")
        d2 = create_draft("李四")
        print(d2["items"])
      `,
      hint: 'Python 中函数默认参数表达式在什么时候求值？调用两次 create_draft 时，items 和 created_at 是重新算的还是共用的？',
      fixedCode: code`
        from datetime import datetime

        def create_draft(user: str, *, items: list[str] | None = None, created_at: datetime | None = None) -> dict:
            draft_items = [] if items is None else list(items)
            draft_items.append("欢迎贴纸")
            ts = datetime.now() if created_at is None else created_at
            return {"user": user, "items": draft_items, "created_at": ts}

        d1 = create_draft("张三")
        d2 = create_draft("李四")
        print(d2["items"])
      `,
      explanation:
        '默认参数在 def 执行定义时仅求值一次：items=[] 会让 d1 和 d2 共享同一个列表，导致李四的清单里出现两张“欢迎贴纸”；created_at=datetime.now() 则会把所有草稿的创建时间锁死在模块加载的那一瞬间。改用 None 哨兵并在函数体内初始化（同时复制外部传入的列表避免误改）即可根治。',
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
    plainIntro: {
      analogy: '一个 .py 文件像抽屉里的一个零件盒（模块），带 __init__.py 的文件夹像一整层工具柜（包）；if __name__ == "__main__" 像盒底的“演示按钮”，只有你直接拿这个盒子通电测试时才响，被别人借零件（import）时保持安静。',
      definition: 'Python 按文件组织模块、按目录组织包，通过 import / from ... import 引入并缓存到 sys.modules；直接运行时模块 __name__ 为 "__main__"，被导入时为模块名本身。',
    },
    keyTerms: ['py-term-function', 'py-term-path', 'py-term-venv', 'py-term-dependency'],
    depthGuide: [
      { topic: 'import x、from x import y 与 import x as z 的选用与命名空间意识', depth: 'master', note: '绝不写 from x import *，保持名字来源一目了然' },
      { topic: 'if __name__ == "__main__": 守卫的作用与写法', depth: 'master', note: '防止模块被别人 import 或被 pytest 加载时意外触发顶层业务脚本' },
      { topic: 'src/ 包目录布局与相对/绝对导入', depth: 'understand', note: '理解为什么包目录用下划线而项目名可用连字符' },
      { topic: 'sys.path 搜索顺序与 __all__ 导出列表', depth: 'lookup', note: '排查 ModuleNotFoundError 时按需查阅' },
      { topic: '把单文件 300 行脚本按职责拆成多模块包结构', depth: 'delegate', note: '先让 AI 画出文件职责与依赖方向图，确认无循环导入后再动手移动代码' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-functions', relation: '上一阶段学会了写单个函数，本课把一组相关函数拆进独立文件以便复用和测试' },
        { lessonId: 'py-first-script', relation: '避免新建模块与标准库重名导致导入遮蔽' },
      ],
      usedIn: [
        { scenario: '在独立的 test_*.py 文件中 import 业务模块并运行 pytest', lessonId: 'py-minimal-verification' },
        { scenario: '阶段综合实战：把结账规则拆分成计价模块与命令行入口两个文件', caseId: 'py-case-checkout-calculator' },
        { scenario: '理解 uv 项目依赖与 pyproject.toml 如何配置 src 包路径', lessonId: 'py-dependency-management' },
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
              { line: 1, why: '模块级文档字符串说明整个文件的职责，位于文件最顶部。', ifRemoved: '不影响运行，但 help(pricing) 少了模块简介。' },
              { line: 3, why: '用全大写命名模块级常量税率，方便同模块函数及外部导入方共享。', ifRemoved: '第 7 行引用 TAX_RATE 时报 NameError。' },
              {
                line: 6,
                endLine: 7,
                why: '定义对外提供的纯函数 with_tax，把计价规则与外部调用解耦。',
                ifRemoved: '第 12 行自测与其他模块导入 with_tax 时都会失败。',
              },
              {
                line: 10,
                why: '入口守卫：只有直接运行 pricing.py 时 __name__ 才等于 "__main__"，被 main.py 或 pytest 导入时条件为假。',
                ifRemoved: '每次其他文件 import pricing 时都会意外打印自测输出（甚至误执行发请求/写文件等副作用）。',
              },
              {
                line: 12,
                why: '直接运行本文件时执行快速自测，验证函数输出 106.0。',
                ifRemoved: '第 10 行 if 块缺少语句会直接报 IndentationError。',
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
      specPrompt:
        '请将以下单文件 Python 脚本拆分为“核心计算模块 + 命令行入口”两个文件：1) 严禁使用 from ... import * 与手工篡改 sys.path.append；2) 所有入口执行与演示逻辑必须放在 if __name__ == "__main__": 块内，确保模块可被 pytest 无副作用导入；3) 保持单向依赖，避免任何循环导入。',
      commonAiTraps: [
        'AI 遇到导入路径问题时常随手插入 sys.path.append("..") 硬改搜索路径，导致脚本换个工作目录执行立刻失效',
        'AI 常把读文件、请求网络或打印演示代码直接写在模块顶层，一运行 pytest 导入测试就被触发副作用',
      ],
      reviewChecklist: [
        '确认项目中不存在 from xxx import * 与硬编码的 sys.path.append 补丁',
        '确认每个可导入模块的顶层只放定义与常量，运行逻辑都包裹在 if __name__ == "__main__": 中',
        '确认本地没有与标准库或第三方库同名的 .py 文件（如 json.py、csv.py、requests.py）',
      ],
    },
    debugChallenge: {
      title: '找出为什么运行 pytest 导入 billing.py 时居然把生产账单邮件发出去了',
      language: 'python',
      buggyCode: code`
        # billing.py
        from email_client import send_invoice

        def calc_total(prices: list[float]) -> float:
            return round(sum(prices) * 1.06, 2)

        # 顺手在文件底部验证一下流程
        send_invoice("boss@example.com", calc_total([100.0, 200.0]))
      `,
      hint: '当 test_billing.py 执行 from billing import calc_total 时，Python 会把 billing.py 里的顶层语句全部跑一遍吗？',
      fixedCode: code`
        # billing.py
        from email_client import send_invoice

        def calc_total(prices: list[float]) -> float:
            return round(sum(prices) * 1.06, 2)

        def main() -> None:
            send_invoice("boss@example.com", calc_total([100.0, 200.0]))

        if __name__ == "__main__":
            main()
      `,
      explanation:
        'Python 首次 import 一个模块时会从头到尾执行该文件的所有顶层代码。未加 if __name__ == "__main__": 守卫的 send_invoice() 会在每次被其他文件或 pytest 导入时无条件执行！把副作用入口收进 main() 并加 __main__ 守卫才能安全复用与测试。',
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
    plainIntro: {
      analogy: '写完函数不测边界，就像造好秤只称了一个 100 克砝码就出厂：称 0 克、称 99.9 克还是负数都不知道会不会乱跳。类型标注是写在机器上的铭牌，5 行 pytest 是每次改完顺手过一遍的质检台。',
      definition: '把验证前置到函数编写阶段：用基础类型标注声明参数与返回值契约，在生产代码用 if + raise 拦截非法输入，在 test_*.py 中用 assert 与 pytest.raises 自动覆盖正常值、空值、临界值与异常。',
    },
    keyTerms: ['py-term-function', 'py-term-type', 'py-term-exception', 'py-term-bool'],
    depthGuide: [
      { topic: '四类必测输入：典型值、空值/零值、临界阈值、非法异常', depth: 'master', note: '验收自己或 AI 所写业务函数时最省时间的防错清单' },
      { topic: '生产代码校验用 if + raise，测试断言用 assert + pytest.raises', depth: 'master', note: '知道 python -O 会跳过 assert，绝不用 assert 校验外部输入' },
      { topic: '基础类型标注（int / float / str / list[T] / T | None）', depth: 'understand', note: '让 IDE 提前标红低级类型错误，也让 AI 读懂接口意图' },
      { topic: 'pytest.approx、@pytest.mark.parametrize 等进阶工具', depth: 'lookup', note: '测试数据变多或涉及浮点比较时按需查阅' },
      { topic: '为复杂多分支函数批量补齐边界测试用例', depth: 'delegate', note: '让 AI 生成测试骨架后，必须亲自心算并核对每一条 assert 右侧的预期值' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-functions', relation: '纯函数有清晰输入与返回值，才容易写 5 行测试反复验证' },
        { lessonId: 'py-modules-imports', relation: '独立的 test_*.py 通过 import 业务模块来自动发现和执行测试' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：为结账计算器的每个规则编写边界自检测试', caseId: 'py-case-checkout-calculator' },
        { scenario: '在后续异常处理课中用 pytest.raises 精准校验抛出的异常类型', lessonId: 'py-exceptions' },
        { scenario: '在工程化阶段进阶学习夹具（fixture）、Mock 与覆盖率', lessonId: 'py-pytest' },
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
            lineNotes: [
              { line: 1, why: '导入 pytest，以便使用 pytest.raises 验证非法输入是否按预期抛错。', ifRemoved: '第 8 行调用 pytest.raises 时报 NameError。' },
              { line: 2, why: '从业务模块导入待测纯函数，让测试代码与实现分离。', ifRemoved: '第 5–9 行找不到 calc_shipping_fee，报 NameError。' },
              { line: 4, why: '函数名以 test_ 开头，运行 uv run pytest 时会自动收集并执行它。', ifRemoved: '下面的 assert 变成顶层脚本而非 pytest 用例，失去汇总报告和隔离能力。' },
              { line: 5, why: '测试零值边界：空订单 0 元不该收运费。', ifRemoved: '如果实现把 <= 0 误收 8 元运费，测试将漏检。' },
              {
                line: 6,
                endLine: 7,
                why: '成对卡住临界点 98.9 与 99.0，一眼抓出把 >= 误写成 > 的经典边界 Bug。',
                ifRemoved: '恰好满 99 元包邮线写错时测试依然全绿，上线立刻被投诉。',
              },
              {
                line: 8,
                endLine: 9,
                why: '验证异常路径：传入负数金额必须主动抛出 ValueError，而不是悄悄返回 8.0。',
                ifRemoved: '缺少防御性校验时不会暴露问题。',
              },
            ],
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

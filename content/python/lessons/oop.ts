import { code, type ILesson } from '@/types';

export const oopLessons: ILesson[] = [
  {
    id: 'py-classes-objects',
    slug: 'classes-objects',
    subjectId: 'python',
    moduleId: 'py-mod-oop',
    order: 1,
    title: '类与对象：属性、方法与 __init__',
    summary: '类是创建对象的模板：__init__ 初始化实例属性，方法通过 self 读写这个实例的数据，@property 提供按需计算的属性。',
    keyTakeaway:
      '当一组数据总是和操作它的函数一起出现时，就把它们组织成类；实例属性在 __init__ 中定义，类属性只放所有实例共享的常量。',
    plainIntro: {
      analogy: '类像一份“购物车设计图纸”，实例是按图纸造出来的真实购物车：张三的购物车和李四的购物车各自装着自己的商品（self.items），互不串货；方法则是每辆车自带的“加商品”“算总价”按钮。',
      definition: 'class 把相关的数据（属性）与操作数据的函数（方法）封装在一起；__init__ 在创建实例时初始化各自独立的实例属性，self 指向当前正在操作的那个实例，@property 把无参计算方法伪装成只读属性。',
    },
    keyTerms: ['py-term-method', 'py-term-function', 'py-term-variable', 'py-term-dict'],
    depthGuide: [
      { topic: '定义带 __init__ 和实例方法的类，理解 self 的含义', depth: 'master', note: '知道 cart.add(...) 会自动把 cart 当作第一个参数传给 self' },
      { topic: '实例属性与类属性的区别（绝不把可变列表/字典放进类属性）', depth: 'master', note: '避免所有实例共享同一个容器导致跨对象串数据' },
      { topic: '@property 按需计算派生属性（如 cart.total）', depth: 'understand', note: '避免把衍生值存成静态字段导致更新滞后' },
      { topic: '特殊魔术方法（__repr__、__eq__、__len__）与 @classmethod', depth: 'lookup', note: '需要自定义打印格式或替代构造函数时查阅文档' },
      { topic: '把一堆散落的字典操作重构为清晰的领域类', depth: 'delegate', note: '先跟 AI 约定类的核心状态不变量与公开方法列表，再让它生成并配合单测验收' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-functions', relation: '类中的方法本质上就是第一个参数为 self 的函数' },
        { lessonId: 'py-dict-set', relation: '实例内部常使用字典或列表保存业务状态（如购物车明细）' },
      ],
      usedIn: [
        { scenario: '用 @dataclass 省掉手写 __init__、__repr__ 与 __eq__ 的样板代码', lessonId: 'py-dataclasses' },
        { scenario: '阶段综合实战：用类封装商品库存台账的入库、出库与余额校验', caseId: 'py-case-stock-ledger' },
        { scenario: '进阶学习组合优于继承与抽象基类设计', lessonId: 'py-inheritance-composition' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 45,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['class', '对象', '__init__', 'self', 'property'],
    prerequisites: ['py-functions', 'py-dict-set'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-classes-objects.md',
    codeSnippets: [
      {
        id: 'py-class-cart',
        title: '购物车类',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'cart.py',
            kind: 'neutral',
            language: 'python',
            filename: 'cart.py',
            code: code`
              class ShoppingCart:
                  """购物车：记录商品的单价与数量，并计算总价。"""

                  def __init__(self, owner):
                      self.owner = owner
                      self.items = {}  # 商品名 -> (单价, 数量)

                  def add(self, name, price, quantity=1):
                      _, old_quantity = self.items.get(name, (price, 0))
                      self.items[name] = (price, old_quantity + quantity)

                  @property
                  def total(self):
                      return sum(price * quantity for price, quantity in self.items.values())

              cart = ShoppingCart("ada")
              cart.add("键盘", 199)
              cart.add("鼠标", 59, quantity=2)
              cart.add("鼠标", 59)
              print(cart.owner, cart.items["鼠标"], cart.total)
            `,
            highlightLines: [4, 12],
            explanation:
              'cart.add("键盘", 199) 等价于 ShoppingCart.add(cart, "键盘", 199)，self 就是 cart 本身；@property 让 total 像属性一样读取，每次读取时实时计算。',
            preset: { status: 'success', stdout: 'ada (59, 3) 376\n' },
          },
        ],
        tags: ['__init__', 'self', 'property'],
      },
      {
        id: 'py-class-attr-shared',
        title: '团队成员列表放在哪里',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '可变类属性',
            kind: 'bad',
            language: 'python',
            code: code`
              class Team:
                  members = []          # 类属性：所有实例共享同一个列表

                  def __init__(self, name):
                      self.name = name

                  def join(self, person):
                      self.members.append(person)

              frontend, backend = Team("前端"), Team("后端")
              frontend.join("小王")
              print(backend.members)
            `,
            explanation: 'members 定义在类上，两个团队访问的是同一个列表：小王加入前端，后端团队里也出现了他。',
            preset: { status: 'success', stdout: "['小王']\n" },
          },
          {
            id: 'good',
            label: '在 __init__ 中创建',
            kind: 'good',
            lineNotes: [
              { line: 1, why: '声明 Team 类，用来把“团队名”和“成员名单”以及加入动作打包在一起。', ifRemoved: '类体里的 def 失去缩进宿主，直接报 IndentationError。' },
              { line: 2, why: '构造方法 __init__ 在每次执行 Team(...) 时自动运行，self 指向刚创建的那个团队实例。', ifRemoved: 'Team("前端") 会报 TypeError：Team() takes no arguments。' },
              {
                line: 3,
                endLine: 4,
                why: '在 __init__ 中通过 self.xxx 挂载实例属性，保证每个团队都拿到各自独立的新列表 []。',
                ifRemoved: '第 7 行调用 self.members.append 时报 AttributeError。',
              },
              {
                line: 6,
                endLine: 7,
                why: '定义实例方法 join，只向当前这个 self 实例的 members 列表追加成员。',
                ifRemoved: '第 10 行调用 frontend.join("小王") 报 AttributeError。',
              },
              { line: 9, why: '按同一图纸创建两个互不干扰的团队实例：frontend 与 backend。', ifRemoved: '第 10 行找不到 frontend，报 NameError。' },
              { line: 10, why: '只把“小王”加入前端团队，等价于 Team.join(frontend, "小王")。', ifRemoved: '两个团队的成员名单都保持为空 []。' },
              { line: 11, why: '打印两个实例的名单，确认前端有“小王”而后端仍为空，彻底隔离。', ifRemoved: '程序静默结束，看不到隔离验证结果。' },
            ],
            language: 'python',
            code: code`
              class Team:
                  def __init__(self, name):
                      self.name = name
                      self.members = []   # 实例属性：每个实例一份

                  def join(self, person):
                      self.members.append(person)

              frontend, backend = Team("前端"), Team("后端")
              frontend.join("小王")
              print(frontend.members, backend.members)
            `,
            explanation: '每个实例在初始化时创建自己的列表，互不影响。',
            preset: { status: 'success', stdout: "['小王'] []\n" },
          },
        ],
        tags: ['类属性', '实例属性'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-oop', focus: '第 1 集：类与实例' },
      { resourceId: 'res-py-video-heima-oop', focus: '类的定义、成员方法与构造方法章节' },
    ],
    references: [{ resourceId: 'res-py-docs-zh', focus: '教程第 9 章「类」9.3 节「初探类」' }],
    caseIds: ['py-case-stock-ledger'],
    pitfalls: [
      {
        title: '把可变对象定义成类属性',
        description: '在类体中写 items = [] 或 cache = {}，所有实例共享同一个容器，一个实例的修改会出现在其他实例中。',
        fix: '每个实例各自持有的数据，在 __init__ 中通过 self.xxx = [] 创建。',
      },
      {
        title: '定义方法时漏写 self',
        description: 'def add(name, price) 在调用 cart.add("键盘", 199) 时会报 TypeError：实例本身被自动作为第一个参数传入，参数个数对不上。',
        fix: '实例方法的第一个参数总是 self；不需要访问实例的工具函数可以写成模块级函数或 @staticmethod。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请用 Python 编写一个表示业务状态对象的类（如库存账户或购物车）：1) 所有可变状态（list / dict / set）必须在 __init__ 内通过 self.xxx 初始化，禁止声明为类属性；2) 派生汇总指标（如总金额、可用库存）写成 @property 而非手动维护同步字段；3) 修改状态的方法必须先校验业务不变量（如数量 > 0、余额不可为负），非法时主动 raise ValueError。',
      commonAiTraps: [
        'AI 常把类里每个字段都顺手写成类属性（如 records = []），导致多实例间互相串数据',
        'AI 常为了省事把外部传入的可变列表直接赋值给 self.items = items 而不做拷贝，外部一改列表就偷偷破坏了对象内部不变量',
      ],
      reviewChecklist: [
        '检查类体顶层只放不可变常量，没有任何 list / dict / set 可变类属性',
        '检查所有实例方法都以 self 为首参，且修改状态前做足了非法值拦截',
        '检查是否把本该用 @property 实时算的汇总值存成了容易不同步的普通属性',
      ],
    },
    debugChallenge: {
      title: '找出这段“会员钱包”类里的跨实例串数据与负余额漏洞',
      language: 'python',
      buggyCode: code`
        class Wallet:
            history = []

            def __init__(self, owner: str, balance: float = 0.0):
                self.owner = owner
                self.balance = balance

            def spend(self, amount: float) -> None:
                self.balance -= amount
                self.history.append(-amount)

        w1, w2 = Wallet("张三", 100.0), Wallet("李四", 50.0)
        w1.spend(30.0)
        print(w2.owner, w2.history)
      `,
      hint: '1) 为什么李四没花一分钱，w2.history 里却出现了 -30.0？2) 如果有人调用 w2.spend(-100) 或 w2.spend(999) 会发生什么？',
      fixedCode: code`
        class Wallet:
            def __init__(self, owner: str, balance: float = 0.0):
                if balance < 0:
                    raise ValueError("初始余额不能为负数")
                self.owner = owner
                self.balance = balance
                self.history: list[float] = []

            def spend(self, amount: float) -> None:
                if amount <= 0:
                    raise ValueError("消费金额必须大于 0")
                if amount > self.balance:
                    raise ValueError("余额不足")
                self.balance = round(self.balance - amount, 2)
                self.history.append(-amount)

        w1, w2 = Wallet("张三", 100.0), Wallet("李四", 50.0)
        w1.spend(30.0)
        print(w2.owner, w2.history)
      `,
      explanation:
        'history = [] 定义在类体顶层成了所有 Wallet 实例共享的列表，张三消费直接污染了李四的流水；必须挪进 __init__ 写成 self.history = []。同时 spend() 缺少金额 > 0 与余额充足性校验，传入负数甚至会倒加余额。',
    },
    checklist: [
      { id: 'init-self', text: '能写出带 __init__ 与方法的类，并说明 self 指什么' },
      { id: 'instance-vs-class', text: '能区分实例属性与类属性' },
      { id: 'property', text: '能用 @property 提供按需计算的属性' },
    ],
  },
  {
    id: 'py-dataclasses',
    slug: 'dataclasses',
    subjectId: 'python',
    moduleId: 'py-mod-oop',
    order: 2,
    title: 'dataclass：用最少的代码定义数据类',
    summary: '@dataclass 根据类型标注自动生成 __init__、__repr__ 与 __eq__；用 field、frozen、order 等参数控制默认值、不可变性与排序。',
    keyTakeaway:
      '只用来存放数据的类优先写成 dataclass；可变的默认值必须写成 field(default_factory=list)，需要作为字典键或防止被修改时加 frozen=True。',
    plainIntro: {
      analogy: '手写普通类像自己拿尺子画表格线再抄字段；@dataclass 像直接声明表头字段，Python 自动帮你把初始化、好看的打印格式和按内容相等判断一次配齐。',
      definition: '标准库 dataclasses.dataclass 装饰器根据类字段的类型标注自动生成 __init__、__repr__ 与 __eq__；配合 field(default_factory=...) 安全初始化可变默认值，用 frozen=True / order=True 开启不可变性与比较排序。',
    },
    keyTerms: ['py-term-type', 'py-term-method', 'py-term-hashable', 'py-term-dict'],
    depthGuide: [
      { topic: '用 @dataclass 声明业务记录字段与默认值', depth: 'master', note: '比裸 dict 有字段提示、能清晰打印且支持按值比较' },
      { topic: '用 field(default_factory=list) 替代可变默认值', depth: 'master', note: '直接写 tags: list[str] = [] 会立刻报 ValueError' },
      { topic: 'frozen=True、order=True、asdict() 与 __post_init__ 校验', depth: 'understand', note: '知道何时需要不可变值对象，以及 dataclass 不会自动做运行时类型转换' },
      { topic: 'slots=True、kw_only=True、replace() 等进阶选项', depth: 'lookup', note: '大批量对象省内存或构造不可变副本时查阅标准库文档' },
      { topic: '为多表业务实体生成 dataclass 模型与序列化辅助方法', depth: 'delegate', note: '让 AI 定义字段后，重点核对默认值工厂、frozen 需求与边界校验' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-classes-objects', relation: 'dataclass 生成的就是标准 Python 类，省去了重复手写 __init__ / __repr__ / __eq__ 的样板' },
        { lessonId: 'py-function-params', relation: 'field(default_factory=list) 与函数默认参数不能写 [] 的原因完全相同' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：用 dataclass 建模库存记录与变动流水', caseId: 'py-case-stock-ledger' },
        { scenario: '理解需要外部输入运行时强校验时为何升级使用 Pydantic', lessonId: 'py-pydantic' },
        { scenario: '用 dataclass 统计大模型调用的 Token 消耗与费用熔断', lessonId: 'py-llm-api-resilience' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 30,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['dataclass', 'field', 'frozen', '类型标注', 'asdict'],
    prerequisites: ['py-classes-objects'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-dataclasses.md',
    codeSnippets: [
      {
        id: 'py-dataclass-order',
        title: '定义订单记录',
        layout: 'split',
        variants: [
          {
            id: 'manual',
            label: '手写 __init__',
            kind: 'neutral',
            language: 'python',
            code: code`
              class Order:
                  def __init__(self, order_id, amount, status="paid"):
                      self.order_id = order_id
                      self.amount = amount
                      self.status = status

              print(Order("A1", 59.9))
              print(Order("A1", 59.9) == Order("A1", 59.9))
            `,
            explanation:
              '第一行打印出类似 <__main__.Order object at 0x10a3c2e40> 的内容，看不到字段值；第二行为 False，因为默认按对象身份比较。想要更好的表现，还得手写 __repr__ 和 __eq__。',
          },
          {
            id: 'dataclass',
            label: '@dataclass',
            kind: 'good',
            lineNotes: [
              { line: 1, why: '从标准库 dataclasses 导入装饰器、字段配置函数 field 与转字典工具 asdict。', ifRemoved: '第 3、8、12 行均报 NameError。' },
              {
                line: 3,
                endLine: 4,
                why: '@dataclass 会扫描下面的类型标注字段，自动生成 __init__、__repr__ 与 __eq__ 方法。',
                ifRemoved: '去掉 @dataclass 后 Order 没有自动构造方法，第 10 行传参直接报 TypeError。',
              },
              {
                line: 5,
                endLine: 6,
                why: '声明两个必填字段 order_id 与 amount，没有默认值因此必须排在带默认值字段前面。',
                ifRemoved: '构造 Order("A1", 59.9) 时参数个数不匹配报 TypeError。',
              },
              { line: 7, why: '不可变字符串可直接写默认值 "paid"，创建实例时不传即自动填充。', ifRemoved: 'order.status 不存在，asdict(order)["status"] 报 KeyError。' },
              {
                line: 8,
                why: '可变列表必须用 field(default_factory=list)，每次实例化都会调用 list() 生成独立空列表。',
                ifRemoved: '如果改成 tags: list[str] = []，类定义瞬间就会抛出 ValueError。',
              },
              { line: 10, why: '用自动生成的 __init__ 创建订单实例，省掉手写一堆 self.xxx = xxx。', ifRemoved: '第 11–12 行找不到 order，报 NameError。' },
              { line: 11, why: '自动生成的 __repr__ 直接打印所有字段名和值，调试时一目了然。', ifRemoved: '看不到可读的对象输出。' },
              { line: 12, why: '自动生成的 __eq__ 按字段值比较返回 True；asdict() 递归转成普通字典便于导出 JSON。', ifRemoved: '无法验证值相等比较与字典转换效果。' },
            ],
            language: 'python',
            code: code`
              from dataclasses import asdict, dataclass, field

              @dataclass
              class Order:
                  order_id: str
                  amount: float
                  status: str = "paid"
                  tags: list[str] = field(default_factory=list)

              order = Order("A1", 59.9)
              print(order)
              print(order == Order("A1", 59.9), asdict(order)["status"])
            `,
            explanation: '类型标注声明字段，dataclass 自动生成构造、打印与比较方法；asdict 把实例转换成字典，便于写入 JSON。',
            preset: { status: 'success', stdout: "Order(order_id='A1', amount=59.9, status='paid', tags=[])\nTrue paid\n" },
          },
        ],
        tags: ['dataclass', 'asdict'],
      },
      {
        id: 'py-dataclass-frozen',
        title: '不可变、可排序的版本号',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'version.py',
            kind: 'neutral',
            language: 'python',
            filename: 'version.py',
            code: code`
              from dataclasses import FrozenInstanceError, dataclass

              @dataclass(frozen=True, order=True)
              class Version:
                  major: int
                  minor: int
                  patch: int = 0

              versions = [Version(1, 10), Version(1, 2, 3), Version(2, 0)]
              print(max(versions))
              print(sorted(versions)[0])
              print({Version(1, 2): "稳定版"}[Version(1, 2)])
              try:
                  versions[0].major = 3
              except FrozenInstanceError as error:
                  print("不可修改：", error)
            `,
            highlightLines: [3],
            explanation:
              'order=True 按字段顺序逐个比较（先 major，再 minor，再 patch），所以 1.10 大于 1.2.3；frozen=True 禁止修改字段，同时让实例可以作为字典的键。',
            preset: {
              status: 'success',
              stdout: "Version(major=2, minor=0, patch=0)\nVersion(major=1, minor=2, patch=3)\n稳定版\n不可修改： cannot assign to field 'major'\n",
            },
          },
        ],
        tags: ['frozen', 'order'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-arjan-dataclasses', focus: '完整观看' }],
    references: [{ resourceId: 'res-py-docs-zh', focus: '标准库 dataclasses 模块文档' }],
    caseIds: ['py-case-stock-ledger'],
    pitfalls: [
      {
        title: '直接把列表写成字段默认值',
        description: 'tags: list = [] 会在定义类时直接报 ValueError：mutable default ... is not allowed: use default_factory。',
        fix: '写成 tags: list[str] = field(default_factory=list)，每个实例都会得到一个新列表。',
      },
      {
        title: '以为类型标注会在运行时校验',
        description: 'Order("A1", "59.9") 不会报错，amount 字段里存进了字符串，直到计算时才出问题。',
        fix: '需要校验时在 __post_init__ 中检查并转换；处理外部输入（接口请求、配置文件）时使用 Pydantic。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请使用 Python 标准库 @dataclass 建模以下业务记录：1) 可变默认值（list / dict / set）一律使用 field(default_factory=...)；2) 作为配置或字典键的值对象开启 frozen=True；3) 字段合法性校验（如价格 >= 0、非空编号）写在 __post_init__ 中主动 raise ValueError；4) 不要把 dataclass 误当作运行时自动类型转换器，外部字符串解析请显式转换或改用 Pydantic。',
      commonAiTraps: [
        'AI 常把带默认值的字段排在无默认值字段前面（引发 TypeError: non-default argument follows default argument），或在 frozen=True 的 __post_init__ 中直接写 self.x = ... 导致 FrozenInstanceError',
        'AI 常误以为声明 amount: float 后传 "19.9" 会自动转成浮点数，结果运行时才在算术运算处崩溃',
      ],
      reviewChecklist: [
        '确认所有可变默认字段都用了 field(default_factory=...) 且无默认值字段在前（或开启 kw_only=True）',
        '确认需要运行时范围校验的字段在 __post_init__ 里做了显式检查',
        '确认当需要序列化外部不可信 JSON 并自动校验类型时，没有错把 dataclass 当 Pydantic 用',
      ],
    },
    debugChallenge: {
      title: '找出这段商品规格 dataclass 定义里的字段顺序与可变默认值两处启动即报错缺陷',
      language: 'python',
      buggyCode: code`
        from dataclasses import dataclass

        @dataclass
        class Product:
            status: str = "active"
            sku: str
            price: float
            tags: list[str] = []

        p = Product(sku="K-01", price=199.0)
        print(p)
      `,
      hint: '1) Python 规定带默认值的字段能排在必填字段前面吗？2) dataclass 允许直接把 [] 写成字段默认值吗？',
      fixedCode: code`
        from dataclasses import dataclass, field

        @dataclass
        class Product:
            sku: str
            price: float
            status: str = "active"
            tags: list[str] = field(default_factory=list)

            def __post_init__(self) -> None:
                if self.price < 0:
                    raise ValueError("商品价格不能为负数")

        p = Product(sku="K-01", price=199.0)
        print(p)
      `,
      explanation:
        '原代码甚至过不了类定义阶段：1) 带默认值的 status 排在无默认值的 sku、price 前面，会直接触发 TypeError（把必填字段移到前面或加 kw_only=True）；2) tags: list[str] = [] 会被 dataclass 直接拒绝并抛出 ValueError，必须改为 field(default_factory=list)。顺手补充 __post_init__ 还能挡住负价格脏数据。',
    },
    checklist: [
      { id: 'define-dataclass', text: '能用 @dataclass 定义带默认值的数据类' },
      { id: 'default-factory', text: '能为列表、字典字段正确设置默认值' },
      { id: 'frozen-order', text: '能说明 frozen 与 order 参数分别带来什么能力' },
    ],
  },
  {
    id: 'py-inheritance-composition',
    slug: 'inheritance-composition',
    subjectId: 'python',
    moduleId: 'py-mod-oop',
    order: 3,
    title: '继承、组合与抽象基类',
    summary: '继承表达“是一种”关系并复用父类行为，组合表达“有一个”关系；用抽象基类约定子类必须实现的方法，用 super() 调用父类实现。',
    keyTakeaway:
      '优先使用组合：只有子类真的“是一种”父类、并且能在任何使用父类的地方替换父类时才用继承；继承层级超过两层，通常就该重新设计。',
    difficulty: 'intermediate',
    estimatedMinutes: 45,
    priority: 'advanced',
    tags: ['继承', '组合', 'super', 'ABC', 'MRO'],
    prerequisites: ['py-classes-objects'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-abc-exporter',
        title: '用抽象基类约定导出格式',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'exporters.py',
            kind: 'neutral',
            language: 'python',
            filename: 'exporters.py',
            code: code`
              from abc import ABC, abstractmethod

              class Exporter(ABC):
                  def export(self, rows):
                      lines = [self.render_header()]
                      lines += [self.render_row(row) for row in rows]
                      return "\n".join(lines)

                  def render_header(self):
                      return "# 订单导出"

                  @abstractmethod
                  def render_row(self, row): ...

              class CsvExporter(Exporter):
                  def render_row(self, row):
                      return ",".join(str(value) for value in row)

              class MarkdownExporter(Exporter):
                  def render_header(self):
                      return super().render_header() + "（Markdown）"

                  def render_row(self, row):
                      return "| " + " | ".join(str(value) for value in row) + " |"

              rows = [("A1", 59.9), ("A2", 128)]
              for exporter in (CsvExporter(), MarkdownExporter()):
                  print(exporter.export(rows))
            `,
            highlightLines: [12, 13, 21],
            explanation:
              '父类定义导出流程，子类只实现各自不同的部分；没有实现 render_row 的子类无法被实例化。super().render_header() 在复用父类结果的基础上追加内容。',
            preset: {
              status: 'success',
              stdout: '# 订单导出\nA1,59.9\nA2,128\n# 订单导出（Markdown）\n| A1 | 59.9 |\n| A2 | 128 |\n',
            },
          },
        ],
        tags: ['ABC', 'super'],
      },
      {
        id: 'py-composition-stack',
        title: '实现一个栈',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '继承 list',
            kind: 'bad',
            language: 'python',
            code: code`
              class Stack(list):
                  def push(self, item):
                      self.append(item)

              stack = Stack()
              stack.push(1)
              stack.push(2)
              stack.insert(0, 99)   # 继承带来了栈本不该有的操作
              print(stack)
            `,
            explanation: '栈只应该在顶部进出，但继承 list 后 insert、sort、切片赋值全都能用，栈的约束形同虚设。',
            preset: { status: 'success', stdout: '[99, 1, 2]\n' },
          },
          {
            id: 'good',
            label: '组合 list',
            kind: 'good',
            language: 'python',
            code: code`
              class Stack:
                  def __init__(self):
                      self._items = []   # 组合：内部持有一个列表

                  def push(self, item):
                      self._items.append(item)

                  def pop(self):
                      return self._items.pop()

                  def __len__(self):
                      return len(self._items)

              stack = Stack()
              stack.push(1)
              stack.push(2)
              print(stack.pop(), len(stack), hasattr(stack, "insert"))
            `,
            explanation: '只暴露栈需要的操作，内部用什么数据结构实现可以随时替换，调用方不受影响。',
            preset: { status: 'success', stdout: '2 1 False\n' },
          },
        ],
        tags: ['组合', '继承'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-inheritance', focus: '完整观看' },
      { resourceId: 'res-py-video-arjan-composition', focus: '完整观看' },
    ],
    references: [{ resourceId: 'res-py-docs-zh', focus: '教程 9.5 节「继承」与标准库 abc 模块文档' }],
    caseIds: [],
    pitfalls: [
      {
        title: '为了复用几个方法而继承',
        description: '子类与父类并不是“是一种”的关系，只是想少写几行代码；结果父类的所有公开方法都被带进子类，破坏了子类自身的约束。',
        fix: '把要复用的对象作为属性持有（组合），只转发需要的方法。',
      },
      {
        title: '子类重写 __init__ 时没有调用父类的 __init__',
        description: '父类在 __init__ 中设置的属性没有被初始化，之后调用继承来的方法时报 AttributeError。',
        fix: '在子类 __init__ 中先调用 super().__init__(...)，再设置子类自己的属性。',
      },
    ],
    checklist: [
      { id: 'is-a-has-a', text: '能用“是一种 / 有一个”判断该用继承还是组合' },
      { id: 'super-call', text: '能在子类中用 super() 调用并扩展父类实现' },
      { id: 'abc', text: '能用抽象基类约定子类必须实现的方法' },
    ],
  },
  {
    id: 'py-dunder-methods',
    slug: 'dunder-methods',
    subjectId: 'python',
    moduleId: 'py-mod-oop',
    order: 4,
    title: '特殊方法与 Python 数据模型',
    summary: '__repr__、__eq__、__len__、__iter__、__add__ 等特殊方法让自定义对象支持打印、比较、len()、for 循环与运算符，像内置类型一样使用。',
    keyTakeaway:
      '特殊方法由解释器在对应语法下自动调用，不要直接调用它们；每个自定义类至少实现 __repr__，调试时就能直接看到对象的内容。',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    priority: 'advanced',
    tags: ['特殊方法', '__repr__', '__eq__', '__iter__', '运算符重载'],
    prerequisites: ['py-classes-objects'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-dunder-money',
        title: '支持加法与比较的金额类型',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'money.py',
            kind: 'neutral',
            language: 'python',
            filename: 'money.py',
            code: code`
              from decimal import Decimal

              class Money:
                  def __init__(self, amount, currency="CNY"):
                      self.amount = Decimal(str(amount))
                      self.currency = currency

                  def __repr__(self):
                      return f"Money('{self.amount}', '{self.currency}')"

                  def __add__(self, other):
                      if not isinstance(other, Money) or other.currency != self.currency:
                          return NotImplemented
                      return Money(self.amount + other.amount, self.currency)

                  def __eq__(self, other):
                      if not isinstance(other, Money):
                          return NotImplemented
                      return (self.amount, self.currency) == (other.amount, other.currency)

              total = Money(0.1) + Money(0.2)
              print(total, total == Money("0.3"))
              print(sum([Money(1), Money(2)], Money(0)))
            `,
            highlightLines: [11, 13],
            explanation:
              '内部用 Decimal 存储，0.1 + 0.2 精确等于 0.3；sum 需要传入 Money(0) 作为起始值，否则会尝试计算 0 + Money(1)。类型不匹配时返回 NotImplemented，Python 会据此给出标准的 TypeError。',
            preset: { status: 'success', stdout: "Money('0.3', 'CNY') True\nMoney('3', 'CNY')\n" },
          },
        ],
        tags: ['__add__', '__eq__', 'Decimal'],
      },
      {
        id: 'py-dunder-container',
        title: '让对象支持 len、in 与 for 循环',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'playlist.py',
            kind: 'neutral',
            language: 'python',
            filename: 'playlist.py',
            code: code`
              class Playlist:
                  def __init__(self, *tracks):
                      self._tracks = list(tracks)

                  def __len__(self):
                      return len(self._tracks)

                  def __iter__(self):
                      return iter(self._tracks)

                  def __contains__(self, track):
                      return track in self._tracks

              playlist = Playlist("序曲", "间奏", "终章")
              print(len(playlist), "间奏" in playlist)
              for no, track in enumerate(playlist, start=1):
                  print(no, track)
            `,
            explanation: 'len() 调用 __len__，in 调用 __contains__，for 循环调用 __iter__ 取得迭代器；实现了它们，对象就能用在任何期待“容器”的地方。',
            preset: { status: 'success', stdout: '3 True\n1 序曲\n2 间奏\n3 终章\n' },
          },
        ],
        tags: ['__len__', '__iter__', '__contains__'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-corey-dunder', focus: '完整观看' }],
    references: [{ resourceId: 'res-py-docs-zh', focus: '语言参考「数据模型 › 特殊方法名称」' }],
    caseIds: [],
    pitfalls: [
      {
        title: '只实现 __str__ 不实现 __repr__',
        description: 'print(obj) 正常，但对象放进列表或字典后打印，显示的仍是 <Money object at 0x...>，因为容器使用 __repr__ 展示元素。',
        fix: '优先实现 __repr__，返回能看清字段值的字符串；__str__ 只在需要面向用户的展示格式时再实现。',
      },
      {
        title: '运算符方法遇到不支持的类型时直接抛错',
        description: '在 __add__ 中对不认识的类型 raise TypeError，会阻止 Python 去尝试对方的 __radd__，也让错误信息不统一。',
        fix: '返回 NotImplemented，由解释器继续尝试反向运算，最终给出标准的 TypeError。',
      },
    ],
    checklist: [
      { id: 'repr', text: '能为自定义类实现清晰的 __repr__' },
      { id: 'container-protocol', text: '能让对象支持 len()、in 与 for 循环' },
      { id: 'operators', text: '能实现 __add__ / __eq__，并在类型不匹配时返回 NotImplemented' },
    ],
  },
];

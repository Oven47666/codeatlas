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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '类像汽车的设计图纸，规定了车有哪些部件、能做哪些动作；按图纸造出的每一辆车就是一个实例，各自有自己的里程数和油量。self 就是“这一辆车”：说明书上写“本车加油”，指的永远是你正在开的那一辆。',
      definition: '用 class 定义类，创建实例时自动调用 __init__ 初始化实例属性；方法是定义在类里的函数，第一个参数 self 指向调用它的实例。类属性被所有实例共享，适合放常量；@property 让方法像属性一样读取，每次读取时实时计算。',
    },
    keyTerms: ['py-term-class', 'py-term-instance', 'py-term-self', 'py-term-method'],
    depthGuide: [
      { topic: '写出带 __init__ 和方法的类，说清 self 指什么', depth: 'master' },
      { topic: '每个实例各自的数据放在 __init__ 中创建', depth: 'master' },
      { topic: '用方法守住数据的规则，而不是直接改属性', depth: 'master' },
      { topic: '属性查找顺序与绑定方法', depth: 'understand' },
      { topic: '@classmethod、@staticmethod 与名称以双下划线开头的属性', depth: 'lookup' },
      { topic: '为一个业务对象设计类', depth: 'delegate', note: '让 AI 设计后，检查可变对象是否被写成了类属性，规则是否在每个修改数据的方法里都检查了' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-functions', relation: '方法就是定义在类里的函数' },
        { lessonId: 'py-dict-set', relation: '实例的属性保存在一个字典里，vars(实例) 可以查看' },
      ],
      usedIn: [
        { scenario: '主要用来存数据的类，可以用 dataclass 简化', lessonId: 'py-dataclasses' },
        { scenario: '阶段综合实战：用类守住“库存不能为负”的规则', caseId: 'py-case-stock-ledger' },
        { scenario: 'requests.Session() 创建的就是一个类的实例', lessonId: 'py-requests-api' },
        { scenario: 'DataFrame 是一个类，groupby 是它的方法', lessonId: 'py-pandas-basics' },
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
            lineNotes: [
              {
                line: 1,
                endLine: 2,
                why: '定义 ShoppingCart 类，第 2 行的文档字符串说明它的用途。',
                ifRemoved: '删掉第 1 行，类体失去所属的 class，运行前就报 IndentationError: unexpected indent；删掉第 2 行只是少了说明。',
              },
              {
                line: 4,
                why: '创建实例时自动调用 __init__，owner 由调用方传入。',
                ifRemoved: '下面两行失去所属的方法，运行前就报 IndentationError: unexpected indent。',
              },
              { line: 5, why: '把持卡人保存为实例属性。', ifRemoved: '第 20 行读取 cart.owner 时报 AttributeError。' },
              {
                line: 6,
                why: '每个购物车实例各自创建一个空字典：键是商品名，值是 (单价, 数量)。',
                ifRemoved: '第 17 行调用 add 时报 AttributeError：实例没有 items 属性。',
              },
              {
                line: 8,
                why: '定义 add 方法，第一个参数 self 就是调用它的那个购物车。',
                ifRemoved: '第 9、10 行被并入 __init__，执行时报 NameError: name \'name\' is not defined。',
              },
              {
                line: 9,
                why: '取出这个商品已有的数量，没有时按 0 计算；_ 表示不需要的那个值。',
                ifRemoved: '第 10 行报 NameError: name \'old_quantity\' is not defined。',
              },
              {
                line: 10,
                why: '把新数量写回字典，同名商品的数量会累加。',
                ifRemoved: '商品从未被写入，第 20 行读取 cart.items["鼠标"] 时报 KeyError。',
              },
              {
                line: 12,
                endLine: 14,
                why: '@property 让 total 像属性一样读取（不加括号），每次读取时按当前商品实时计算。只删掉 @property 这一行，cart.total 读到的会是方法本身。',
                ifRemoved: '整个属性被删掉，第 20 行读取 cart.total 时报 AttributeError。',
              },
              {
                line: 16,
                why: '创建一个属于 ada 的购物车实例。',
                ifRemoved: '第 17 行报 NameError: name \'cart\' is not defined。',
              },
              { line: 17, why: '加入 1 个 199 元的键盘。', ifRemoved: '总价少了 199，变成 177。' },
              { line: 18, why: '加入 2 个鼠标，quantity 用关键字传入。', ifRemoved: '鼠标的数量变成 1，输出变成 (59, 1)，总价变成 258。' },
              { line: 19, why: '再加 1 个鼠标：同名商品的数量累加为 3，而不是被覆盖。', ifRemoved: '鼠标的数量是 2，总价变成 317。' },
              { line: 20, why: '打印持卡人、鼠标的 (单价, 数量) 和实时计算的总价 376。', ifRemoved: '程序照常运行，但什么也不输出。' },
            ],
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
      specPrompt: '请用 Python 类实现会员卡 MemberCard：__init__(owner, points=0)；earn(amount) 每消费 1 元积 1 分；redeem(cost) 积分不足时抛出 ValueError；用 @property 提供只读的 level（≥1000 金卡，≥200 银卡，否则普通卡）；history 记录每次积分变动。要求：每个实例各自的数据只在 __init__ 中创建，不定义可变的类属性；外部只通过方法修改积分。',
      commonAiTraps: ['AI 把 history = [] 写成类属性，所有会员卡共享同一个流水列表', 'AI 在方法里写 points = self.points + 1，只修改了局部变量，实例的积分根本没变'],
      reviewChecklist: ['检查类体中（方法之外）有没有列表、字典等可变对象', '检查修改数据的方法里是否都写了 self.属性，而不是同名的局部变量', '检查规则（积分不能为负）是否在每个修改积分的方法中都得到了保证'],
    },
    debugChallenge: {
      title: '为什么点击了两次，计数器显示的还是 0',
      language: 'python',
      buggyCode: code`
        class ClickCounter:
            def __init__(self):
                self.count = 0

            def click(self):
                count = self.count + 1

        counter = ClickCounter()
        counter.click()
        counter.click()
        print(counter.count)
      `,
      hint: 'click 方法里的 count 和 self.count 是同一个东西吗？',
      fixedCode: code`
        class ClickCounter:
            def __init__(self):
                self.count = 0

            def click(self):
                self.count += 1

        counter = ClickCounter()
        counter.click()
        counter.click()
        print(counter.count)
      `,
      explanation:
        'count = self.count + 1 创建的是一个局部变量，方法结束它就消失了，实例的 count 属性始终是 0，程序还不会报错。要修改实例自己的数据，必须写成 self.count = ...（或 self.count += 1）。',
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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: 'dataclass 像一张标准化的登记表模板：你只要列出栏目名和类型，打印、比较、复印这些杂事都由模板自动完成。frozen=True 则像给填好的表盖上骑缝章，之后谁也不能涂改。',
      definition: '@dataclass 根据类型标注自动生成 __init__、__repr__ 与 __eq__；可变的默认值必须写成 field(default_factory=list)；__post_init__ 在创建后执行校验与转换；frozen=True 让实例不可修改且可哈希，order=True 生成比较方法。类型标注不会在运行时检查。',
    },
    keyTerms: ['py-term-dataclass', 'py-term-decorator', 'py-term-type-hint'],
    depthGuide: [
      { topic: '用 @dataclass 定义带默认值的数据类', depth: 'master' },
      { topic: '列表、字典字段用 field(default_factory=...)', depth: 'master' },
      { topic: '需要校验或转换时写 __post_init__', depth: 'master' },
      { topic: 'frozen 与 order 带来的能力和限制', depth: 'understand' },
      { topic: 'kw_only、slots、asdict、replace 等参数与工具函数', depth: 'lookup' },
      { topic: '根据接口文档生成成套的数据类', depth: 'delegate', note: '让 AI 生成后，检查默认值写法与字段顺序，并用一条真实数据创建实例试一试' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-classes-objects', relation: 'dataclass 生成的仍然是普通的类，可以照常添加方法' },
        { lessonId: 'py-function-params', relation: '字段默认值与函数默认参数遵循同样的规则' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：用 dataclass 表示商品与库存流水', caseId: 'py-case-stock-ledger' },
        { scenario: '处理外部输入时改用会自动校验的 Pydantic 模型', lessonId: 'py-pydantic' },
        { scenario: '更完整的类型标注写法', lessonId: 'py-typing' },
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
              {
                line: 1,
                why: '导入 dataclass 装饰器，以及 asdict、field 两个工具函数。',
                ifRemoved: '第 3 行报 NameError: name \'dataclass\' is not defined。',
              },
              {
                line: 3,
                why: '@dataclass 根据下面的类型标注，自动生成 __init__、__repr__ 和 __eq__。',
                ifRemoved: 'Order 变成普通的类，没有接收参数的 __init__，第 10 行报 TypeError: Order() takes no arguments。',
              },
              { line: 4, why: '定义类名。', ifRemoved: '下面的字段失去所属的类，运行前就报 IndentationError: unexpected indent。' },
              {
                line: 5,
                why: '订单号字段。类型标注 str 只是说明，运行时不检查。',
                ifRemoved: '"A1" 被填进 amount、59.9 被填进 status：输出变成 Order(amount=\'A1\', status=59.9, tags=[])，不报错，数据却全错位了。',
              },
              {
                line: 6,
                why: '金额字段，和订单号一样没有默认值，创建时必须提供。',
                ifRemoved: '59.9 被填进 status，第 12 行取出的 status 变成 59.9。',
              },
              {
                line: 7,
                why: '有默认值的字段，必须排在没有默认值的字段后面。',
                ifRemoved: '打印结果中没有 status，第 12 行的 asdict(order)["status"] 报 KeyError。',
              },
              {
                line: 8,
                why: '列表字段要用 field(default_factory=list)，每个实例都会得到一个新列表。',
                ifRemoved: '打印结果中不再有 tags 字段，其余不受影响。',
              },
              {
                line: 10,
                why: '只传两个必填字段，其余字段取默认值。',
                ifRemoved: '第 11 行报 NameError: name \'order\' is not defined。',
              },
              { line: 11, why: '自动生成的 __repr__ 把所有字段打印出来。', ifRemoved: '少了第一行输出。' },
              { line: 12, why: '自动生成的 __eq__ 按字段比较，所以结果为 True；asdict 把实例转成字典。', ifRemoved: '少了最后一行输出。' },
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
      specPrompt: '请用 Python dataclass 定义订单明细 OrderLine(name: str, price: float, quantity: int = 1, tags: list[str])：tags 默认为空列表（用 field(default_factory=list)）；在 __post_init__ 中把 price 转为 float 并保留两位小数，quantity 小于 1 时抛出 ValueError；用 @property 提供 subtotal。请给出用字符串价格 "59.9" 创建实例的示例，并打印实例。',
      commonAiTraps: [
        'AI 把列表字段写成 tags: list = []，定义类时就报 ValueError: mutable default ... use default_factory',
        'AI 以为类型标注会自动转换类型，从 CSV 读到的字符串价格被原样存进 price，乘法变成了字符串重复',
      ],
      reviewChecklist: [
        '检查可变默认值是否都用了 field(default_factory=...)',
        '检查没有默认值的字段是否都排在有默认值的字段前面',
        '检查来自外部的数据是否在 __post_init__ 中做了类型转换与校验',
      ],
    },
    debugChallenge: {
      title: '找出为什么订单小计打印成了 59.959.9',
      language: 'python',
      buggyCode: code`
        from dataclasses import dataclass


        @dataclass
        class OrderLine:
            name: str
            price: float
            quantity: int = 1


        line = OrderLine("鼠标", "59.9", 2)   # 价格来自 CSV 文件，仍是字符串
        print(line.price * line.quantity)
      `,
      hint: '类型标注写着 price: float，dataclass 会替你把 "59.9" 转换成浮点数吗？',
      fixedCode: code`
        from dataclasses import dataclass


        @dataclass
        class OrderLine:
            name: str
            price: float
            quantity: int = 1

            def __post_init__(self):
                self.price = float(self.price)


        line = OrderLine("鼠标", "59.9", 2)
        print(line.price * line.quantity)
      `,
      explanation:
        'dataclass 的类型标注只是说明，不会检查也不会转换类型，price 里存的仍是字符串 "59.9"。字符串乘以整数 2 是“重复两次”，得到 59.959.9，而且不报错。在 __post_init__ 中显式转换类型，结果才是 119.8；需要严格校验外部输入时，可以改用 Pydantic。',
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

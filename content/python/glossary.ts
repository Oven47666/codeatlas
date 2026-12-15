import type { IGlossaryTerm } from '@/types';

/**
 * Python 术语表：每个生词先用生活中的例子讲明白（analogy），再给专业定义（definition）。
 * 知识点通过 keyTerms 引用，正文通过 :term[显示文字]{id=术语ID} 引用。
 */
export const glossary: IGlossaryTerm[] = [
  {
    id: 'py-term-terminal',
    subjectId: 'python',
    term: '终端',
    aliases: ['命令行', 'terminal', 'shell'],
    analogy: '用打字代替点鼠标和电脑对话：输入一句命令、按回车，电脑做完后把结果一行行打印出来。',
    definition:
      '输入命令并显示输出的文本界面。Windows 上常用 PowerShell，macOS 与 Linux 上常用 zsh 或 bash；uv、python 等工具都在终端里运行。',
    example: 'uv --version',
    lessonId: 'py-first-script',
  },
  {
    id: 'py-term-interpreter',
    subjectId: 'python',
    term: '解释器',
    aliases: ['interpreter', 'python 可执行文件'],
    analogy: '像同声传译：你写一句 Python，它当场翻译给电脑听并照着执行，所以电脑上必须先“请”一位会 Python 的翻译。',
    definition:
      '读取 Python 源代码并逐条执行的程序，也就是终端里运行的 python。不同版本的解释器支持的语法不同，一台电脑上可以同时装好几个版本。',
    example: 'python --version',
    lessonId: 'py-uv-venv',
  },
  {
    id: 'py-term-venv',
    subjectId: 'python',
    term: '虚拟环境',
    aliases: ['venv', '.venv', 'virtual environment'],
    analogy:
      '每个项目配一个独立的工具箱：给 A 项目买的扳手不会混进 B 项目的箱子；两个项目需要不同尺寸的扳手，也互不打架。',
    definition:
      '项目专属的目录（通常叫 .venv），里面有解释器入口和独立的第三方包安装位置。用 uv run 运行或激活之后，import 只会找到这个目录里装的包。',
    example: 'uv venv',
    lessonId: 'py-uv-venv',
  },
  {
    id: 'py-term-dependency',
    subjectId: 'python',
    term: '依赖',
    aliases: ['第三方包', 'package', 'dependency'],
    analogy:
      '做菜用的现成调料：不用自己从头熬，但要在菜谱上记下品牌和规格，换一个厨房才能做出同样的味道。',
    definition:
      '项目运行需要、由别人发布在 PyPI 上的代码包，例如 requests、pandas。名称和版本范围写在 pyproject.toml，实际安装的精确版本锁定在 uv.lock。',
    example: 'uv add requests',
    lessonId: 'py-uv-venv',
  },
  {
    id: 'py-term-variable',
    subjectId: 'python',
    term: '变量',
    aliases: ['variable', '名字'],
    analogy:
      '贴在东西上的标签：东西（数据）放在仓库里，标签上写着名字。同一个东西可以贴好几张标签，把标签撕下来贴到别处，原来的东西不会变。',
    definition:
      '指向某个对象的名字。赋值语句 price = 19.9 把名字 price 绑定到浮点数对象 19.9 上；类型属于对象，变量本身没有类型。',
    example: 'price = 19.9',
    lessonId: 'py-variables-types',
  },
  {
    id: 'py-term-type',
    subjectId: 'python',
    term: '数据类型',
    aliases: ['type', '类型'],
    analogy: '物品的种类决定能对它做什么：数字可以相加，文字可以拼接，但“3 个苹果”加上“一张价目表”没有意义。',
    definition:
      '对象所属的类别，决定它能参与哪些运算、有哪些方法。基础类型有 int、float、str、bool 与 NoneType，可以用 type(x) 查看。',
    example: "type(19.9)  # <class 'float'>",
    lessonId: 'py-variables-types',
  },
  {
    id: 'py-term-float',
    subjectId: 'python',
    term: '浮点数',
    aliases: ['float', '小数'],
    analogy: '用有限位数去记无限长的小数：1/3 写成 0.333…… 总得在某一位截断，所以结果会差一点点。',
    definition:
      '带小数点的数（float），底层按二进制存储，很多十进制小数无法精确表示，因此 0.1 + 0.2 不等于 0.3。金额计算应使用 decimal.Decimal，或以“分”为单位的整数。',
    example: '0.1 + 0.2  # 0.30000000000000004',
    lessonId: 'py-variables-types',
  },
  {
    id: 'py-term-string',
    subjectId: 'python',
    term: '字符串',
    aliases: ['str', 'string', '文本'],
    analogy: '一串穿在绳子上的珠子，每颗珠子是一个字符，按位置编号；串好之后不能换掉其中一颗，只能重新串一条新的。',
    definition:
      '由字符组成的不可变序列（str），用引号创建。所有“修改”类方法（strip、replace、upper……）都返回新字符串，原字符串保持不变。',
    example: '"  上海 ".strip()  # \'上海\'',
    lessonId: 'py-strings',
  },
  {
    id: 'py-term-index-slice',
    subjectId: 'python',
    term: '索引与切片',
    aliases: ['index', 'slice', '下标'],
    analogy: '电影院的座位号：第一个座位是 0 号；[1:4] 就是“从 1 号坐到 3 号，不含 4 号”；负数号从最后一排往前数。',
    definition:
      '按位置取序列元素的语法：s[i] 取单个元素，s[start:stop] 取左闭右开的一段，负索引从末尾计数，-1 是最后一个。',
    example: '"A1024"[-4:]  # \'1024\'',
    lessonId: 'py-strings',
  },
  {
    id: 'py-term-method',
    subjectId: 'python',
    term: '方法',
    aliases: ['method'],
    analogy: '物品自带的功能按钮：手机有“拍照”键，字符串有“去掉两端空格”键，用“物品.按钮()”的方式按下去。',
    definition: '属于某个对象的函数，通过“对象.方法名(参数)”调用，例如 "abc".upper()。方法的返回值需要用变量接住才能继续使用。',
    example: '"abc".upper()  # \'ABC\'',
    lessonId: 'py-classes-objects',
  },
  {
    id: 'py-term-fstring',
    subjectId: 'python',
    term: 'f-string',
    aliases: ['格式化字符串', 'formatted string literal'],
    analogy: '填空式的信纸模板：在花括号里写上变量名，打印时自动换成真实的值，还能规定“保留两位小数”“右对齐”。',
    definition:
      '以 f 开头的字符串字面量。花括号中的表达式在运行时求值，冒号后的格式说明符控制显示方式，例如 {amount:.2f} 保留两位小数。',
    example: 'f"{total:.2f} 元"',
    lessonId: 'py-strings',
  },
  {
    id: 'py-term-bool',
    subjectId: 'python',
    term: '布尔值',
    aliases: ['bool', 'True', 'False', '条件'],
    analogy: '门禁闸机只认两种结果：刷卡通过或不通过。if 语句就是闸机，条件算出 True 才放行。',
    definition:
      'bool 类型只有 True 和 False 两个值。比较运算（>=、==、in）的结果是布尔值，if 与 while 根据它决定是否执行后面的代码块。',
    example: '95 >= 90  # True',
    lessonId: 'py-control-flow',
  },
  {
    id: 'py-term-indent',
    subjectId: 'python',
    term: '缩进',
    aliases: ['代码块', 'indentation'],
    analogy: '写提纲时用缩进表示“这几条属于上一条”：缩进进去的行都归上面那个 if 或 for 管。',
    definition:
      'Python 用行首空格划分代码块。冒号结尾的语句（if、for、def、try）下一行必须缩进，同一代码块的缩进必须一致，惯例是 4 个空格。',
    lessonId: 'py-control-flow',
  },
  {
    id: 'py-term-loop',
    subjectId: 'python',
    term: '循环',
    aliases: ['loop', 'for', 'while'],
    analogy: '洗一摞碗：拿起一个、洗干净、放下，再拿下一个，直到洗完为止。',
    definition:
      '重复执行同一段代码的语句。for 依次取出可迭代对象中的每个元素执行循环体；while 在条件为真时反复执行。',
    example: 'for score in scores:',
    lessonId: 'py-control-flow',
  },
  {
    id: 'py-term-list',
    subjectId: 'python',
    term: '列表',
    aliases: ['list'],
    analogy: '一排编了号的储物格：可以在后面加格子、换掉格子里的东西，也可以按编号去取。',
    definition: '有序、可变的容器（list），用方括号创建，支持按索引读写、append 追加、切片与遍历。',
    example: 'scores = [95, 82, 60]',
    lessonId: 'py-list-tuple',
  },
  {
    id: 'py-term-dict',
    subjectId: 'python',
    term: '字典',
    aliases: ['dict', '映射', '键值对'],
    analogy: '通讯录：按名字（键）直接翻到电话号码（值），不用从第一页开始一页页找。',
    definition:
      '由“键: 值”对组成的可变映射（dict）。按键查找平均只需常数时间；键不能重复，并且必须可哈希。',
    example: 'counts = {"apple": 3}',
    lessonId: 'py-dict-set',
  },
  {
    id: 'py-term-set',
    subjectId: 'python',
    term: '集合',
    aliases: ['set', '去重'],
    analogy: '签到表只记录“谁来过”：同一个人签两次也只算一次，也不在乎签到的先后顺序。',
    definition:
      '无序、元素唯一的可变容器（set），用于去重和快速判断成员是否存在，支持交集 &、并集 |、差集 - 运算。',
    example: '{"u1", "u2"} & {"u2", "u3"}  # {\'u2\'}',
    lessonId: 'py-dict-set',
  },
  {
    id: 'py-term-hashable',
    subjectId: 'python',
    term: '可哈希',
    aliases: ['hashable'],
    analogy: '能当储物柜钥匙的东西必须一辈子不变形，否则柜子就再也打不开了：数字、字符串可以当钥匙，会变的列表不行。',
    definition:
      '对象的哈希值在生命周期内不变，并且可以和其他对象比较是否相等。int、str、元素都可哈希的 tuple 可以作字典的键和集合元素，list、dict、set 不行。',
    example: '{[1, 2]: "x"}  # TypeError: unhashable type: \'list\'',
    lessonId: 'py-dict-set',
  },
  {
    id: 'py-term-path',
    subjectId: 'python',
    term: '路径',
    aliases: ['path', '文件路径', 'Path'],
    analogy: '文件的门牌地址：“data/reports/2026-12-14.csv”就是“data 小区、reports 楼里的那个文件”。',
    definition:
      '描述文件或目录位置的字符串。相对路径相对于当前工作目录，绝对路径从根目录或盘符开始。pathlib.Path 用 / 运算符拼接路径，自动使用当前系统的分隔符。',
    example: 'Path("data") / "reports"',
    lessonId: 'py-pathlib-files',
  },
  {
    id: 'py-term-encoding',
    subjectId: 'python',
    term: '编码',
    aliases: ['encoding', 'UTF-8', '字符编码'],
    analogy: '发电报用的密码本：发报和收报必须用同一本，否则“上海”收到之后就成了一串看不懂的乱码。',
    definition:
      '把字符转换成字节的规则。读写文本文件时应显式指定编码，现代项目统一用 UTF-8；中文 Windows 的默认编码可能是 GBK，不指定时容易出现 UnicodeDecodeError。',
    example: 'path.read_text(encoding="utf-8")',
    lessonId: 'py-pathlib-files',
  },
  {
    id: 'py-term-with',
    subjectId: 'python',
    term: 'with 语句',
    aliases: ['上下文管理器', 'context manager'],
    analogy: '图书馆的自动还书：进门时登记借书，不管是看完了还是中途被叫走，出门时一定替你把书还上。',
    definition:
      '上下文管理器语法。with open(...) as f: 在代码块结束时（包括发生异常时）自动执行收尾操作，保证文件被关闭。',
    example: 'with open("a.txt", encoding="utf-8") as f:',
    lessonId: 'py-pathlib-files',
  },
  {
    id: 'py-term-function',
    subjectId: 'python',
    term: '函数',
    aliases: ['function', 'def'],
    analogy: '榨汁机：放进水果（参数），按下开关，出来果汁（返回值）；同一台机器可以反复使用。',
    definition:
      '用 def 定义、可以被重复调用的代码块。它接收参数，用 return 返回结果；没有执行到 return 时返回 None。',
    example: 'def total(price, qty):\n    return price * qty',
    lessonId: 'py-functions',
  },
  {
    id: 'py-term-exception',
    subjectId: 'python',
    term: '异常',
    aliases: ['exception', '报错', '错误'],
    analogy:
      '工作中途遇到的“意外情况报告单”：没人处理就一层层往上报，报到最上层还没人管，整个流程就停下来，并把报告打印出来。',
    definition:
      '程序运行出错时抛出的对象，例如 FileNotFoundError、ValueError。没有被 try / except 捕获时，程序终止并打印 Traceback。',
    example: 'int("abc")  # ValueError',
    lessonId: 'py-exceptions',
  },
  {
    id: 'py-term-traceback',
    subjectId: 'python',
    term: 'Traceback',
    aliases: ['调用栈', '报错信息'],
    analogy: '快递的物流轨迹：从发货站一路记到出问题的那一站，最后一行写着“在哪里、因为什么”出了问题。',
    definition:
      '异常没有被捕获时打印的调用栈：从最外层调用到出错位置依次列出文件、行号和代码，最后一行是异常类型和说明。阅读时从最后一行往上看。',
    lessonId: 'py-exceptions',
  },
  {
    id: 'py-term-repl',
    subjectId: 'python',
    term: '交互式解释器',
    aliases: ['REPL', '>>>', 'Python Shell'],
    analogy:
      '像计算器：按一个键就立刻看到结果，适合随手算一算；但关掉之后，算过的步骤一条也留不下来。',
    definition:
      'REPL（读取—求值—打印循环）逐行执行输入的代码，并自动显示表达式的值。适合试验想法、查看函数返回值；正式的程序应写进 .py 脚本文件。',
    example: 'uv run python',
    lessonId: 'py-first-script',
  },
  {
    id: 'py-term-breakpoint',
    subjectId: 'python',
    term: '断点',
    aliases: ['breakpoint', 'pdb', '调试器'],
    analogy:
      '看录像时按下暂停键：画面停在这一帧，你可以慢慢看清每个人站在哪里，再一帧一帧往后放。',
    definition:
      '让程序运行到指定位置时暂停的标记。暂停后可以查看变量的值、逐行执行。在代码中写 breakpoint() 会进入 Python 自带的调试器 pdb，编辑器中点击行号左侧也能设置断点。',
    example: 'breakpoint()',
    lessonId: 'py-first-script',
  },
  {
    id: 'py-term-tuple',
    subjectId: 'python',
    term: '元组',
    aliases: ['tuple'],
    analogy:
      '一张填好的快递单：收件人、电话、地址各占一个固定位置，写好之后就不该再改。',
    definition:
      '有序、不可变的序列（tuple），用逗号创建，常用圆括号括起来。适合表示一条结构固定的记录；只有一个元素时必须写成 (x,)。',
    example: 'point = (3, 4)',
    lessonId: 'py-list-tuple',
  },
  {
    id: 'py-term-unpacking',
    subjectId: 'python',
    term: '解包',
    aliases: ['unpacking', '多重赋值'],
    analogy:
      '拆快递：一个包裹里装着三样东西，拆开后分别放到三个固定的位置上。',
    definition:
      '把序列中的元素按位置一次性赋值给多个变量，例如 a, b = (1, 2)；变量个数必须与元素个数一致，带星号的变量（*rest）可以接收剩余的所有元素。',
    example: 'order_id, city, amount = record',
    lessonId: 'py-list-tuple',
  },
  {
    id: 'py-term-comprehension',
    subjectId: 'python',
    term: '推导式',
    aliases: ['列表推导式', 'comprehension'],
    analogy:
      '给工人一句完整的指令：“把这筐苹果里的好果子都削好皮放进盘子”，而不是一步一步地交代拿起、检查、削皮、放下。',
    definition:
      '由一个可迭代对象生成新列表、字典或集合的简洁写法：[表达式 for 变量 in 可迭代对象 if 条件]。适合一个 for、最多一个 if 的简单变换。',
    example: '[p for p in prices if p < 100]',
    lessonId: 'py-comprehensions',
  },
  {
    id: 'py-term-generator-expression',
    subjectId: 'python',
    term: '生成器表达式',
    aliases: ['生成器', 'generator expression'],
    analogy:
      '现点现做的面馆：客人点一碗才煮一碗，而不是提前把一百碗都煮好摆在桌上。',
    definition:
      '形如 (表达式 for 变量 in 可迭代对象) 的写法，按需逐个产生值，不会一次性占用大量内存；只能遍历一次。作为函数唯一参数时可以省略外层括号，如 sum(x for x in data)。',
    example: 'sum(o["amount"] for o in orders)',
    lessonId: 'py-comprehensions',
  },
  {
    id: 'py-term-return',
    subjectId: 'python',
    term: '返回值',
    aliases: ['return'],
    analogy:
      '去洗衣店送衣服，店员洗好后把衣服交还到你手上，你才能拿回家继续用；只在店里展示一下给你看，衣服还是到不了你手里。',
    definition:
      '函数通过 return 把结果交还给调用方，同时结束函数的执行。调用表达式的值就是返回值；没有执行到 return 的函数返回 None。',
    example: 'return round(total, 2)',
    lessonId: 'py-functions',
  },
  {
    id: 'py-term-parameter',
    subjectId: 'python',
    term: '参数',
    aliases: ['形参', '实参', 'parameter', 'argument'],
    analogy:
      '菜谱上写着“盐适量、糖两勺”，这是形参；真正做菜时你放进锅里的那一勺具体的糖，才是实参。',
    definition:
      '定义函数时括号里的名字叫形参，调用时传入的具体值叫实参。实参可以按位置传入，也可以用“名字=值”的形式按名字传入。',
    example: 'def total_price(prices, discount):',
    lessonId: 'py-functions',
  },
  {
    id: 'py-term-local-variable',
    subjectId: 'python',
    term: '局部变量',
    aliases: ['作用域', 'scope', 'local'],
    analogy:
      '酒店房间里的物品：只在你住的这一次里可用，退房后就被收走，也不会和隔壁房间的同名物品混在一起。',
    definition:
      '在函数内部赋值的变量只在这次调用中存在，函数结束即消失。函数可以读取模块顶层的变量，但一旦在函数中给某个名字赋值，它就被当作局部变量。',
    lessonId: 'py-functions',
  },
  {
    id: 'py-term-keyword-argument',
    subjectId: 'python',
    term: '关键字参数',
    aliases: ['keyword argument', '仅限关键字参数'],
    analogy:
      '填表时在每个格子前写上栏目名：“姓名：张三，电话：……”，顺序写乱了也不会填错位置。',
    definition:
      '调用函数时以“参数名=值”形式传入的参数，与顺序无关。定义函数时，单独的 * 之后的参数只能用这种方式传入，称为仅限关键字参数。',
    example: 'export_report("a.csv", overwrite=True)',
    lessonId: 'py-function-params',
  },
  {
    id: 'py-term-default-argument',
    subjectId: 'python',
    term: '默认参数',
    aliases: ['默认值', 'default argument'],
    analogy:
      '奶茶店的默认甜度：不特别说明就是七分糖，想要别的甜度再告诉店员。',
    definition:
      '定义函数时为参数指定的默认值，调用时不传就使用它。默认值在 def 执行时只计算一次，因此不能用列表、字典等可变对象作默认值。',
    example: 'def total_price(prices, discount=1.0):',
    lessonId: 'py-function-params',
  },
  {
    id: 'py-term-args-kwargs',
    subjectId: 'python',
    term: '*args 与 **kwargs',
    aliases: ['可变参数', 'args', 'kwargs'],
    analogy:
      '一个敞口的收纳箱：不管客人带来几件行李都能放进去，按位置放的进一个箱子，贴了标签的进另一个箱子。',
    definition:
      '*args 把多余的位置参数收集成元组，**kwargs 把多余的关键字参数收集成字典。调用时，*列表 和 **字典 可以反过来把容器拆成多个参数。',
    example: 'def log(message, *values, **context):',
    lessonId: 'py-function-params',
  },
  {
    id: 'py-term-module',
    subjectId: 'python',
    term: '模块',
    aliases: ['module', 'import'],
    analogy:
      '工具箱里的一个抽屉：螺丝刀都放在这一格，需要时拉开这一格取用，不用每次都重新造一把。',
    definition:
      '一个 .py 文件就是一个模块。用 import 模块名 导入后即可使用其中的函数和变量；模块的顶层代码只在第一次导入时执行一次。',
    example: 'import pricing',
    lessonId: 'py-modules-imports',
  },
  {
    id: 'py-term-package',
    subjectId: 'python',
    term: '包',
    aliases: ['package', '__init__.py'],
    analogy:
      '一整个工具柜：每个抽屉是一个模块，柜子把相关的抽屉收在一起，还贴上了总的名字。',
    definition:
      '包含 __init__.py 文件的文件夹，用来把多个相关模块组织在一起。通过“包名.模块名”导入，例如 from shop.pricing import with_tax。',
    example: 'from shop.cart import cart_total',
    lessonId: 'py-modules-imports',
  },
  {
    id: 'py-term-stdlib',
    subjectId: 'python',
    term: '标准库',
    aliases: ['standard library', '内置模块'],
    analogy:
      '新房交付时自带的一套基础工具：锤子、尺子、螺丝刀都在，不用另外去买。',
    definition:
      '随 Python 一起安装的模块集合，例如 pathlib、csv、json、datetime、collections，import 即可使用，不需要 uv add。',
    example: 'from collections import Counter',
    lessonId: 'py-modules-imports',
  },
  {
    id: 'py-term-type-hint',
    subjectId: 'python',
    term: '类型标注',
    aliases: ['类型注解', 'type hint', 'annotation'],
    analogy:
      '药瓶上的标签：“每次两片，饭后服用”。标签不会阻止你吃错，但医生和药剂师一眼就能看出有没有用错。',
    definition:
      '在参数后写“: 类型”、在函数后写“-> 类型”，说明期望的输入输出类型。Python 运行时不检查它，编辑器和 mypy、pyright 等工具会据此提前发现类型错误。',
    example: 'def fee(amount: float) -> float:',
    lessonId: 'py-minimal-verification',
  },
  {
    id: 'py-term-assert',
    subjectId: 'python',
    term: '断言',
    aliases: ['assert'],
    analogy:
      '出厂前的质检章：检查合格才放行；一旦发现不合格，立刻拦下并写明原因。',
    definition:
      'assert 条件, 说明：条件为真时什么也不做，为假时抛出 AssertionError。用于测试和开发期的自检；以 python -O 运行时所有 assert 都会被跳过，不能用来校验用户输入。',
    example: 'assert fee(99) == 0.0',
    lessonId: 'py-minimal-verification',
  },
  {
    id: 'py-term-unit-test',
    subjectId: 'python',
    term: '单元测试',
    aliases: ['pytest', '自动化测试', 'unit test'],
    analogy:
      '给每个零件配一张检验单：每次修改零件后，按单子逐项检查一遍，几秒钟就知道有没有改坏。',
    definition:
      '针对一个函数或一小段逻辑编写的自动化检查。pytest 会自动发现 test_ 开头的文件与函数并逐个运行，报告哪些通过、哪些失败。',
    example: 'uv run pytest -q',
    lessonId: 'py-minimal-verification',
  },
  {
    id: 'py-term-csv',
    subjectId: 'python',
    term: 'CSV',
    aliases: ['逗号分隔值', 'csv'],
    analogy:
      '最朴素的表格：每行一条记录，各栏目之间用逗号隔开，第一行写栏目名。记事本就能打开。',
    definition:
      '以纯文本存储表格数据的格式。字段中含逗号或换行时用双引号括起来。Python 的 csv 模块负责读写，读到的所有值都是字符串。',
    example: 'csv.DictReader(f)',
    lessonId: 'py-csv-json',
  },
  {
    id: 'py-term-json',
    subjectId: 'python',
    term: 'JSON',
    aliases: ['json', '序列化'],
    analogy:
      '通用的打包规格：不管发货的是什么程序，都按同一套格式装箱，收货的程序按同一套格式拆箱。',
    definition:
      '一种用文本表示嵌套数据的格式，和 Python 的字典、列表一一对应。json.dumps / json.loads 在 Python 对象与字符串之间转换，json.dump / json.load 读写文件。',
    example: 'json.dumps(order, ensure_ascii=False)',
    lessonId: 'py-csv-json',
  },
  {
    id: 'py-term-class',
    subjectId: 'python',
    term: '类',
    aliases: ['class', '面向对象'],
    analogy:
      '汽车的设计图纸：规定了车有几个座位、能做哪些动作；按图纸生产出来的每一辆车才是真正能开的东西。',
    definition:
      '用 class 定义的模板，描述一类对象拥有哪些数据（属性）和操作（方法）。调用类会创建一个新的实例，并自动执行 __init__ 进行初始化。',
    example: 'class MemberCard:',
    lessonId: 'py-classes-objects',
  },
  {
    id: 'py-term-instance',
    subjectId: 'python',
    term: '实例',
    aliases: ['对象', 'object', 'instance'],
    analogy:
      '按同一张图纸造出来的每一辆车：型号相同，但各自有自己的里程数和油量。',
    definition:
      '根据类创建出来的具体对象。每个实例有自己的属性值，互不影响；isinstance(对象, 类) 可以判断某个对象是不是这个类的实例。',
    example: 'ada = MemberCard("Ada")',
    lessonId: 'py-classes-objects',
  },
  {
    id: 'py-term-self',
    subjectId: 'python',
    term: 'self',
    aliases: ['实例方法'],
    analogy:
      '每张会员卡上印着的“本卡”二字：操作说明里写“本卡积分加 10”，指的永远是你手里正在用的这一张。',
    definition:
      '实例方法的第一个参数，代表调用这个方法的实例本身。ada.earn(10) 在执行时等价于 MemberCard.earn(ada, 10)，self 就是 ada。',
    example: 'self.points += amount',
    lessonId: 'py-classes-objects',
  },
  {
    id: 'py-term-decorator',
    subjectId: 'python',
    term: '装饰器',
    aliases: ['decorator', '@'],
    analogy:
      '给礼物套上包装盒：礼物本身没变，但多了提手、贺卡这些额外的功能。',
    definition:
      '写在 def 或 class 上方、以 @ 开头的语法，用一个函数对下面定义的函数或类进行加工，例如 @property、@dataclass。',
    example: '@dataclass',
    lessonId: 'py-dataclasses',
  },
  {
    id: 'py-term-dataclass',
    subjectId: 'python',
    term: 'dataclass',
    aliases: ['数据类', '@dataclass'],
    analogy:
      '标准化的登记表模板：列好栏目后，打印、比较、复印这些杂事都由模板自动完成，你只管填内容。',
    definition:
      '用 @dataclass 装饰的类会根据类型标注自动生成 __init__、__repr__ 与 __eq__，适合主要用来存放数据的类；可变默认值要写成 field(default_factory=list)。',
    example: '@dataclass(frozen=True)',
    lessonId: 'py-dataclasses',
  },
  {
    id: 'py-term-http-request',
    subjectId: 'python',
    term: 'HTTP 请求',
    aliases: ['API', '接口', 'GET', 'POST'],
    analogy:
      '去银行柜台办业务：填好业务单（方法和参数）递进窗口，柜员处理后把回执（状态码和结果）递出来。',
    definition:
      '程序与网络服务通信的方式：客户端发送包含方法、URL、请求头、请求体的请求，服务器返回状态码、响应头和响应体。GET 用于读取，POST 用于提交。',
    example: 'requests.get(url, params=..., timeout=10)',
    lessonId: 'py-requests-api',
  },
  {
    id: 'py-term-status-code',
    subjectId: 'python',
    term: '状态码',
    aliases: ['HTTP 状态码', '200', '404', '500'],
    analogy:
      '快递单上的派送状态：“已签收”“地址错误”“网点故障”，不打开包裹也能知道这一单的结果。',
    definition:
      '服务器在响应中返回的三位数字：2xx 表示成功，4xx 表示调用方的请求有问题（如 404 不存在、429 请求过于频繁），5xx 表示服务器出错。',
    example: 'resp.raise_for_status()',
    lessonId: 'py-requests-api',
  },
  {
    id: 'py-term-timeout',
    subjectId: 'python',
    term: '超时',
    aliases: ['timeout'],
    analogy:
      '打电话约定好“响十声没人接就挂断”，而不是举着电话无限期地等下去。',
    definition:
      '等待网络操作完成的最长时间。requests 默认不设超时，对方无响应时程序会一直卡住；应为每个请求显式传入 timeout，如 timeout=10 或 timeout=(3, 10)。',
    example: 'timeout=(3, 10)',
    lessonId: 'py-requests-api',
  },
  {
    id: 'py-term-dataframe',
    subjectId: 'python',
    term: 'DataFrame',
    aliases: ['数据框', 'pandas', 'Series'],
    analogy:
      '程序里的一张 Excel 工作表：有表头、有行号，每一列装同一类数据，还能整列一起计算。',
    definition:
      'pandas 中的二维表格类型，由多列（每列是一个 Series）组成，带有行索引和列名。支持筛选、分组、排序、合并等表格操作。',
    example: 'pd.read_csv("orders.csv")',
    lessonId: 'py-pandas-basics',
  },
  {
    id: 'py-term-vectorization',
    subjectId: 'python',
    term: '向量化',
    aliases: ['向量化运算', 'vectorization'],
    analogy:
      '用印章一次盖满一整排格子，而不是拿笔一格一格地写。',
    definition:
      '对整列数据一次性执行运算，而不是用 for 循环逐个处理元素。pandas 和 NumPy 在底层用 C 语言完成循环，速度比 Python 逐行处理快得多。',
    example: 'orders["amount"] * 1.06',
    lessonId: 'py-pandas-basics',
  },
  {
    id: 'py-term-boolean-indexing',
    subjectId: 'python',
    term: '布尔索引',
    aliases: ['boolean indexing', '条件筛选'],
    analogy:
      '给名单上每个人旁边打勾或打叉，最后只把打勾的人抄到新名单上。',
    definition:
      '用一列真假值去筛选行：df[df["status"] == "paid"] 只保留条件为真的行。多个条件用 &、|、~ 组合，每个条件都要加括号。',
    example: 'orders[orders["amount"] >= 100]',
    lessonId: 'py-pandas-basics',
  },
  {
    id: 'py-term-nan',
    subjectId: 'python',
    term: 'NaN',
    aliases: ['缺失值', 'missing value', 'None'],
    analogy:
      '问卷上没有作答的那一格：它不是 0 分，而是“不知道”，算平均分时要先想清楚怎么对待它。',
    definition:
      'pandas 中表示缺失值的特殊浮点数（Not a Number）。NaN 与任何值比较都不相等，连 NaN == NaN 也是 False，判断缺失只能用 isna()。',
    example: 'df["amount"].isna().sum()',
    lessonId: 'py-pandas-cleaning',
  },
  {
    id: 'py-term-data-cleaning',
    subjectId: 'python',
    term: '数据清洗',
    aliases: ['data cleaning', '数据预处理'],
    analogy:
      '做菜前的择菜洗菜：去掉黄叶、洗掉泥沙、切成统一的大小，之后才能下锅。',
    definition:
      '把原始数据整理成可分析的状态：统一文本写法、转换数据类型、处理缺失值、删除重复记录。应写成可重复执行的代码，而不是手工修改表格。',
    example: 'df.drop_duplicates()',
    lessonId: 'py-pandas-cleaning',
  },
];

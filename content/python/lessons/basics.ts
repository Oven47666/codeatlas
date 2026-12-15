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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '变量像贴在箱子上的标签：箱子里装着数据，标签上写着名字。同一个箱子可以贴两张标签；把标签撕下来贴到别的箱子上，原来的箱子不受影响。箱子里装的是数字还是文字，决定了能对它做什么。',
      definition: '变量是绑定到对象的名字，类型属于对象而不属于变量。基础类型包括 int、float、str、bool 和 None；从键盘、文件读到的数据都是 str，参与计算前要显式转换。',
    },
    keyTerms: ['py-term-variable', 'py-term-type', 'py-term-float', 'py-term-fstring'],
    depthGuide: [
      { topic: '五种基础类型及其用途', depth: 'master', note: '看到一个值能说出它的类型' },
      { topic: 'int()、float()、str() 显式转换', depth: 'master', note: '处理任何外部输入都要用' },
      { topic: '用 is None 判断“没有值”', depth: 'master' },
      { topic: '浮点数的二进制误差', depth: 'understand', note: '知道金额不能直接用 float 累加，并能讲清原因' },
      { topic: 'f-string 的格式说明符', depth: 'lookup', note: '如 :.2f、:>8，用时查速查表' },
      { topic: '把金额计算改写成 Decimal', depth: 'delegate', note: '让 AI 改写后，用 0.1 + 0.2 这类边界值验证结果' },
    ],
    connections: {
      buildsOn: [{ lessonId: 'py-uv-venv', relation: '在上一阶段建好的项目里，用 uv run 运行本课的示例脚本' }],
      usedIn: [
        { scenario: '字符串的切片与清洗方法，都作用在 str 类型的值上', lessonId: 'py-strings' },
        { scenario: 'if 条件里比较运算的结果就是 bool 类型', lessonId: 'py-control-flow' },
        { scenario: '解析 CSV 时每个字段读进来都是字符串，要先转换类型再计算', lessonId: 'py-csv-json' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 30,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['变量', '数据类型', '类型转换', 'f-string', 'None'],
    prerequisites: ['py-uv-venv'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-variables-types.md',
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
            lineNotes: [
              {
                line: 1,
                endLine: 2,
                why: '创建两个数字：19.9 是浮点数，3 是整数。行尾的 # 注释写明类型，Python 不会执行注释。',
                ifRemoved: '第 7 行报 NameError：price 或 quantity 未定义。',
              },
              {
                line: 3,
                why: '用引号创建字符串，作为商品名在第 9 行显示。',
                ifRemoved: '第 9 行报 NameError: name \'name\' is not defined。',
              },
              {
                line: 4,
                why: 'True 是布尔值，只有 True 和 False 两种取值，用来表示“是否”。',
                ifRemoved: '程序照常运行：后面没有用到 in_stock，这一行只是演示 bool 类型。',
              },
              {
                line: 5,
                why: 'None 表示“还没有值”，例如顾客没有使用优惠券。',
                ifRemoved: '第 10 行报 NameError: name \'coupon\' is not defined。',
              },
              {
                line: 7,
                why: 'float 乘以 int，结果是 float；把结果存进 total，后面两行都要用。',
                ifRemoved: '第 8、9 行报 NameError: name \'total\' is not defined。',
              },
              {
                line: 8,
                why: '打印 total 的类型和原始值，59.699999999999996 暴露了浮点数的二进制误差。',
                ifRemoved: '看不到这个误差，容易误以为 19.9 × 3 恰好等于 59.7。',
              },
              {
                line: 9,
                why: 'f-string 把变量填进文本，:.2f 保留两位小数。误差只是在显示时被隐藏，total 本身没有变。',
                ifRemoved: '少了面向用户的那一行输出，程序只剩调试信息。',
              },
              {
                line: 10,
                why: '判断“有没有值”用 is None，而不是 == None 或 not coupon（0 和空字符串也会被当成“没有”）。',
                ifRemoved: '少了这一行检查，无法从输出确认 coupon 是 None。',
              },
            ],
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
    aiGuidance: {
      specPrompt:
        '请编写一个解析订单表单原始字符串（单价、数量、是否启用优惠开关）的 Python 函数：1) 金额计算必须使用 decimal.Decimal（以字符串构造，禁止传入 float）或整数“分”；2) 布尔开关字符串必须按显式真值集合解析，禁止写 bool(raw_str)；3) 可选空值判断统一使用 is None。',
      commonAiTraps: [
        'AI 常写 bool(os.getenv("DEBUG", "False"))，导致配置了 "False" 字符串反而算出 True 开启了线上调试模式',
        'AI 常写 Decimal(19.9) 把 float 字面量直接传进 Decimal，将二进制浮点误差带入财务计算',
      ],
      reviewChecklist: [
        '检查所有 Decimal(...) 构造参数是否为字符串或整数，绝无 float 直接传入',
        '检查是否存在 bool(str_var) 解析配置开关的错误写法',
        '检查空值判断全部使用 is None / is not None，且未用 or 误覆盖合法的 0 值',
      ],
    },
    debugChallenge: {
      title: '找出这段环境变量开关与金额计算里的两处经典类型暗坑',
      language: 'python',
      buggyCode: code`
        from decimal import Decimal

        raw_dry_run = "false"
        raw_price = 19.9

        is_dry_run = bool(raw_dry_run)
        total = Decimal(raw_price) * 3
        print(is_dry_run, total)
      `,
      hint: '1) 非空字符串 "false" 传给 bool() 返回什么？2) Decimal(19.9) 接到的 19.9 在传入前就已经失真了吗？',
      fixedCode: code`
        from decimal import Decimal

        raw_dry_run = "false"
        raw_price = "19.9"

        is_dry_run = raw_dry_run.strip().lower() in {"1", "true", "yes", "on"}
        total = Decimal(raw_price) * 3
        print(is_dry_run, f"{total:.2f}")
      `,
      explanation:
        '第一处：Python 中任何长度大于 0 的字符串转 bool 都是 True，bool("false") 居然等于 True！第二处：Decimal(19.9) 会把 19.9 的二进制近似值 19.8999999999999985789... 原样精确保存下来，算金额必须从字符串 Decimal("19.9") 或整数分构造。',
    },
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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '字符串像一串珠子，每颗珠子是一个字符并且有编号，可以按编号取出一颗或一段。珠串做好就不能改，想“去掉两头的空珠子”只能照着做一串新的，所以每次修改都要用变量接住新的那一串。',
      definition: 'str 是不可变的字符序列：索引和切片按位置取子串，strip、split、replace 等方法返回新字符串，f-string 负责把变量按格式填进文本。',
    },
    keyTerms: ['py-term-string', 'py-term-index-slice', 'py-term-method', 'py-term-fstring'],
    depthGuide: [
      { topic: '方法返回新字符串，必须接住返回值', depth: 'master' },
      { topic: 'strip、split、replace、startswith 四个清洗方法', depth: 'master', note: '处理任何文本数据都离不开它们' },
      { topic: '用 f-string 把变量填进文本', depth: 'master' },
      { topic: '切片的左闭右开与负索引', depth: 'understand', note: '能读懂 s[-4:]、s[:3] 的含义' },
      { topic: '对齐、千分位等格式说明符', depth: 'lookup', note: '需要排版输出时查速查表' },
      { topic: '复杂文本的正则表达式', depth: 'delegate', note: '让 AI 写正则时，同时给出 3 条应该匹配和 3 条不该匹配的样例来验收' },
    ],
    connections: {
      buildsOn: [{ lessonId: 'py-variables-types', relation: '字符串是五种基础类型之一；从外部读到的数据都是 str，本课学习怎样把它清洗干净' }],
      usedIn: [
        { scenario: '统计工单关键词之前，先用 strip、split 把文本整理干净', caseId: 'py-case-ticket-keywords' },
        { scenario: '读写 CSV 文件时按分隔符拆分与拼接字段', lessonId: 'py-csv-json' },
        { scenario: 'pandas 的 .str 方法批量清洗整列文本，用法与本课的字符串方法一一对应', lessonId: 'py-pandas-cleaning' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['字符串', '切片', 'split', 'join', 'strip', 'f-string'],
    prerequisites: ['py-variables-types'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-strings.md',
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
            lineNotes: [
              {
                line: 1,
                why: '模拟从导出文件读到的一行文本：两头有空格，字段之间用“ | ”分隔，每个字段是“名称:值”。',
                ifRemoved: '后面所有代码都没有数据可处理，第 3 行报 NameError。',
              },
              {
                line: 3,
                why: '先用 strip 去掉两头的空格，再按“ | ”切成列表。方法可以连着写，前一个方法的返回值就是后一个方法的输入。',
                ifRemoved: 'parts 不存在，第 4、6、7 行都报 NameError。',
              },
              {
                line: 4,
                why: '切完先打印出来看一眼：确认切成了 3 段、每段内容符合预期，再写下一步。',
                ifRemoved: '程序照常运行，但如果切分结果不对，要等到后面报错才会发现。',
              },
              {
                line: 6,
                why: '第 0 段是“订单号:A1024”，按冒号再切一次，取下标 1 的部分就是订单号。',
                ifRemoved: '第 8、9 行报 NameError: name \'order_id\' is not defined。',
              },
              {
                line: 7,
                why: 'removeprefix 去掉固定前缀得到 "59.90"，它仍然是字符串，用 float() 转成数字后才能做数字格式化。',
                ifRemoved: '第 8、9 行报 NameError；如果只删掉 float()，第 9 行按数字格式输出字符串会报 ValueError。',
              },
              {
                line: 8,
                why: '负索引切片 [-4:] 取最后 4 个字符；amount 打印成 59.9，说明 float 不保留末尾的 0。',
                ifRemoved: '少了一次核对，看不到切片结果和转换后的数值。',
              },
              {
                line: 9,
                why: ':>8 表示右对齐占 8 格；:>10,.2f 表示右对齐占 10 格、加千分位、保留两位小数，适合打印对齐的报表。',
                ifRemoved: '只剩未格式化的输出，金额显示为 59.9 而不是 59.90。',
              },
            ],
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
    aiGuidance: {
      specPrompt:
        '请编写一个清洗日志文件名与文本行的 Python 函数：1) 剥离固定前缀与扩展名必须使用 str.removeprefix / str.removesuffix（Python 3.9+），严禁误用 strip/lstrip/rstrip 剥离单词前后缀；2) 多段文本拼接统一使用 str.join 或 f-string；3) 切分键值对时使用 split(":", maxsplit=1) 防止值本身包含冒号时切碎报错。',
      commonAiTraps: [
        'AI 常写 filename.rstrip(".log") 去扩展名，结果把 "catalog.log" 剥成了 "cata"（把末尾的 l、o、g 字符全误删了）！',
        'AI 常对时间戳日志行写 line.split(":")，当日志正文或时间 "12:30:00" 里也有冒号时解包直接报 ValueError: too many values to unpack',
      ],
      reviewChecklist: [
        '确认剥离固定词头/词尾全部使用 removeprefix / removesuffix，绝无 strip("prefix")',
        '确认按分隔符提取“键:值”时带有 maxsplit=1（或使用 partition）',
        '确认所有字符串清洗方法的返回值都已被变量重新接收',
      ],
    },
    debugChallenge: {
      title: '找出这段备份文件名清理代码为什么把 "report_log.bak" 的名字啃坏了',
      language: 'python',
      buggyCode: code`
        def clean_backup_name(filename: str) -> str:
            # 期望：去掉开头的 "bak_" 前缀和结尾的 ".bak" 扩展名
            name = filename.lstrip("bak_").rstrip(".bak")
            return name

        print(clean_backup_name("bak_banana_report_ka.bak"))
      `,
      hint: 'lstrip("bak_") 剥掉的是字符串 "bak_"，还是集合 {\'b\', \'a\', \'k\', \'_\'} 里的所有连续字符？看看 "banana" 开头的 b-a 和末尾 "_ka" 的 k-a！',
      fixedCode: code`
        def clean_backup_name(filename: str) -> str:
            return filename.removeprefix("bak_").removesuffix(".bak")

        print(clean_backup_name("bak_banana_report_ka.bak"))
      `,
      explanation:
        'lstrip / rstrip 参数是“字符集”而非固定子串！原代码会把 banana 开头的 "ba" 以及末尾的 "ka" 一并吞掉，只剩 "nana_report_"。剥离精确前缀和后缀必须用 removeprefix 与 removesuffix。',
    },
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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: 'if 像路口的一排指示牌：按顺序看，符合第一个就拐进去，后面的牌子不再看。for 像流水线：传送带把零件一个个送到你面前，你对每个零件做同样的事。',
      definition: 'if / elif / else 从上到下判断条件，只执行第一个为真的分支；for 依次取出集合中的每个元素执行循环体，while 在条件为真时重复执行；break 提前结束循环，continue 跳过本轮剩下的代码。',
    },
    keyTerms: ['py-term-bool', 'py-term-indent', 'py-term-loop', 'py-term-list'],
    depthGuide: [
      { topic: 'if / elif / else 的判断顺序与边界值', depth: 'master' },
      { topic: '用 for 遍历列表，用 enumerate 同时取序号', depth: 'master' },
      { topic: '累加器模式：循环前初始化，循环中累加', depth: 'master', note: '统计、求和、计数都靠它' },
      { topic: 'while 与 break、continue', depth: 'understand', note: '读得懂即可，日常遍历优先用 for' },
      { topic: 'zip、range 的参数细节', depth: 'lookup' },
      { topic: '把多层嵌套的 if 重构得更扁平', depth: 'delegate', note: '让 AI 重构后，用每个分支的边界值逐一核对输出没有变化' },
    ],
    connections: {
      buildsOn: [{ lessonId: 'py-variables-types', relation: '条件判断的结果是 bool 值，比较运算作用在数字和字符串上' }],
      usedIn: [
        { scenario: '阶段综合实战：遍历订单列表，按状态分类统计', caseId: 'py-case-order-summary' },
        { scenario: '推导式是“for 循环 + if 条件”的压缩写法', lessonId: 'py-comprehensions' },
        { scenario: '遍历目录里的每个文件，按文件名决定怎么处理', lessonId: 'py-pathlib-files' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['if', 'for', 'while', 'enumerate', 'break', 'continue'],
    prerequisites: ['py-variables-types'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-control-flow.md',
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
            lineNotes: [
              {
                line: 1,
                why: '把要分级的成绩放进列表。95、82、60、41 分别落在四个档位，60 正好是边界值。',
                ifRemoved: '第 3 行报 NameError: name \'scores\' is not defined。',
              },
              {
                line: 3,
                why: '依次取出每个成绩交给下面缩进的代码处理，循环体一共执行 4 次。',
                ifRemoved: '下面的代码失去所属的循环，运行前就报 IndentationError: unexpected indent。',
              },
              {
                line: 4,
                endLine: 5,
                why: '最严格的条件放在最前面：先判断是否达到 90 分。',
                ifRemoved: '第 6 行的 elif 前面没有 if，运行前就报 SyntaxError。',
              },
              {
                line: 6,
                endLine: 7,
                why: '只有前面的条件不成立才会检查这里，所以这里已经隐含“小于 90”，不用写成 75 <= score < 90。',
                ifRemoved: '82 分会落到下一个分支，被评为 C。',
              },
              { line: 8, endLine: 9, why: '60 正好等于边界，用 >= 才能把它包含进 C 档。', ifRemoved: '60 分会落到 else，被评为 D。' },
              {
                line: 10,
                endLine: 11,
                why: '兜底分支：前面的条件都不成立时执行，保证每个成绩都有等级。',
                ifRemoved: '41 分时 level 没有被重新赋值，第 12 行打印的是上一轮留下的 C。程序不报错，结果却悄悄错了。',
              },
              { line: 12, why: '和 if 对齐，属于循环体但不属于任何分支，每一轮都会执行一次。', ifRemoved: '程序照常分级，但什么也不显示。' },
            ],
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
    aiGuidance: {
      specPrompt:
        '请使用 Python 控制流编写批量记录过滤与阶梯分档逻辑：1) 阶梯阈值严格按单调顺序排列，明确核对每个临界值（>= vs >）；2) 遍历序列需要序号时使用 enumerate(..., start=1)，并行遍历两个序列使用 zip(..., strict=True)；3) 严禁在 for 遍历列表期间原地调用 remove / pop 修改该列表；4) 任何 while 循环必须附带最大步数上限防死循环。',
      commonAiTraps: [
        'AI 常在 for item in items: 循环中直接写 items.remove(item)，导致相邻的两个待删元素第二个被静默漏过',
        'AI 常在 zip(keys, values) 时不加 strict=True，当上游数据少了一列时静默截断丢数据而不报警',
      ],
      reviewChecklist: [
        '核对每个 if / elif 的临界等号（恰好等于阈值时落入哪一档）',
        '确认不存在遍历同一列表时原地 remove / pop / insert 的代码',
        '确认所有 while 循环在异常分支下也能推进退出条件或触发 max_steps 上限',
      ],
    },
    debugChallenge: {
      title: '找出这段“清理连续违规订单”循环漏删相邻违规单的暗坑',
      language: 'python',
      buggyCode: code`
        orders = [
            {"id": "A1", "flagged": False},
            {"id": "A2", "flagged": True},
            {"id": "A3", "flagged": True},
            {"id": "A4", "flagged": False},
        ]

        for order in orders:
            if order["flagged"]:
                orders.remove(order)

        print([o["id"] for o in orders])
      `,
      hint: '当下标 1 的 A2 被 remove 后，原本在下标 2 的 A3 滑到了下标 1，而 for 循环下一轮去读下标 2 了！',
      fixedCode: code`
        orders = [
            {"id": "A1", "flagged": False},
            {"id": "A2", "flagged": True},
            {"id": "A3", "flagged": True},
            {"id": "A4", "flagged": False},
        ]

        clean_orders = [order for order in orders if not order["flagged"]]
        print([o["id"] for o in clean_orders])
      `,
      explanation:
        '原地 remove 改变了列表长度与后续元素下标，导致紧跟在 A2 后面的违规单 A3 被直接跨过（输出 [\'A1\', \'A3\', \'A4\']）！过滤序列应始终生成新列表（列表推导式或新列表 append），彻底杜绝迭代游标错位。',
    },
    checklist: [
      { id: 'choose-loop', text: '能根据场景选择 for 或 while' },
      { id: 'use-enumerate', text: '能用 enumerate 同时拿到序号与元素' },
      { id: 'break-vs-continue', text: '能说出 break 与 continue 的区别' },
    ],
  },
];

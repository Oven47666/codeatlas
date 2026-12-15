import { code, type ILesson } from '@/types';

export const filesLessons: ILesson[] = [
  {
    id: 'py-pathlib-files',
    slug: 'pathlib-files',
    subjectId: 'python',
    moduleId: 'py-mod-files',
    order: 1,
    title: 'pathlib：路径处理与文件读写',
    summary: '用 Path 对象拼接路径、创建目录、遍历与匹配文件；用 with 语句读写文本，并始终显式指定编码。',
    keyTakeaway:
      '路径用 Path 的 / 运算符拼接，不要手写斜杠；读写文本文件一律写 encoding="utf-8"，用 with 语句保证文件一定会被关闭。',
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '路径像快递地址，Path 是熟悉各地写法的快递员：你只说“data 小区的 reports 楼”，它会按当地格式写好地址，Windows 用反斜杠，macOS 用斜杠。with 语句像图书馆的自动还书：用完一定替你把文件“还回去”。',
      definition: 'pathlib.Path 用 / 运算符拼接路径，提供 name、suffix、parent 等属性和 mkdir、glob、read_text、write_text 等方法。打开文本文件时显式写 encoding="utf-8"，并用 with 保证文件被关闭。',
    },
    keyTerms: ['py-term-path', 'py-term-encoding', 'py-term-with'],
    depthGuide: [
      { topic: '用 / 拼接路径，不手写斜杠', depth: 'master' },
      { topic: 'read_text / write_text 与 encoding="utf-8"', depth: 'master' },
      { topic: '用 with open(...) 逐行读写', depth: 'master' },
      { topic: '相对路径相对的是“当前工作目录”，不是脚本所在的目录', depth: 'understand' },
      { topic: 'glob 的通配写法与 mkdir 的参数', depth: 'lookup' },
      { topic: '批量重命名、移动文件的脚本', depth: 'delegate', note: '先让 AI 写只打印计划、不真正改动的“演练版”，确认无误再执行' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-modules-imports', relation: 'from pathlib import Path 就是从标准库模块中导入一个类' },
        { lessonId: 'py-strings', relation: '文件内容读出来是字符串，按行切分和清洗都用前面学过的字符串方法' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：按月份把历史日志归档到不同目录', caseId: 'py-case-log-archive' },
        { scenario: '读写 CSV 与 JSON 文件', lessonId: 'py-csv-json' },
        { scenario: 'pandas 读取文件时可以直接传入 Path 对象', lessonId: 'py-pandas-basics' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 45,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['pathlib', 'Path', '文件读写', 'encoding', 'glob'],
    prerequisites: ['py-modules-imports'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-pathlib-files.md',
    codeSnippets: [
      {
        id: 'py-path-basics',
        title: '创建目录、写入文件并查找',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'paths.py',
            kind: 'neutral',
            lineNotes: [
              {
                line: 1,
                why: '从标准库导入 Path 类，后面所有路径操作都通过它完成。',
                ifRemoved: '第 3 行报 NameError: name \'Path\' is not defined。',
              },
              {
                line: 3,
                why: '用 / 拼接出 data/reports 目录的路径；在 Windows 上会自动变成 data\\reports，不用手写分隔符。',
                ifRemoved: '后面用到 reports 的每一行都报 NameError。',
              },
              {
                line: 4,
                why: 'parents=True 连同不存在的上级目录 data 一起创建；exist_ok=True 让目录已存在时不报错，脚本可以反复运行。',
                ifRemoved: '第一次运行时目录不存在，第 7 行写文件报 FileNotFoundError。',
              },
              {
                line: 6,
                why: '在目录路径后面再拼上文件名，得到要写入的文件路径。此时文件还不存在，Path 只是描述一个位置。',
                ifRemoved: '第 7 行报 NameError: name \'target\' is not defined。',
              },
              {
                line: 7,
                why: '一次性写入整段文本（会覆盖已有内容），并显式使用 UTF-8 编码，保证中文在任何系统上都能正确读回。',
                ifRemoved: '文件不会被创建：第 10 行的 exists() 输出 False，第 11 行输出空列表 []。',
              },
              { line: 9, why: '路径对象直接提供文件名、去掉后缀的文件名和后缀，不需要自己切字符串。', ifRemoved: '少一行输出，程序其余部分不受影响。' },
              { line: 10, why: 'parent 是文件所在的目录；exists() 检查文件是否真的写到了磁盘上。', ifRemoved: '少了“文件确实存在”这一步核对。' },
              {
                line: 11,
                why: 'glob("*.csv") 找出目录下所有 CSV 文件，配合列表推导式只取文件名。',
                ifRemoved: '少一行输出，看不到目录里有哪些 CSV 文件。',
              },
            ],
            language: 'python',
            filename: 'paths.py',
            code: code`
              from pathlib import Path

              reports = Path("data") / "reports"
              reports.mkdir(parents=True, exist_ok=True)

              target = reports / "2026-12-14.csv"
              target.write_text("city,amount\n上海,120\n", encoding="utf-8")

              print(target.name, target.stem, target.suffix)
              print(target.parent.name, target.exists())
              print([p.name for p in reports.glob("*.csv")])
            `,
            highlightLines: [3, 4],
            explanation:
              'mkdir(parents=True, exist_ok=True) 会逐级创建缺失的目录，目录已存在也不报错；glob("*.csv") 只匹配当前目录，rglob 会递归查找所有子目录。',
            preset: { status: 'success', stdout: "2026-12-14.csv 2026-12-14 .csv\nreports True\n['2026-12-14.csv']\n" },
          },
        ],
        tags: ['Path', 'mkdir', 'glob'],
      },
      {
        id: 'py-file-with',
        title: '写入并逐行读取文本文件',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '手动 open / close',
            kind: 'bad',
            language: 'python',
            code: code`
              f = open("notes.txt", "w")   # 没有指定编码，取决于操作系统设置
              f.write("第一行\n")
              f.close()                    # 前面一旦出错，这一行就不会执行
            `,
            explanation:
              '中文 Windows 默认按 GBK 写入，同一个文件拿到 macOS 或 Linux 上按 UTF-8 读取就会报 UnicodeDecodeError；写入中途出错时文件不会被关闭，缓冲区里的内容可能丢失。',
          },
          {
            id: 'good',
            label: 'with + encoding',
            kind: 'good',
            language: 'python',
            code: code`
              from pathlib import Path

              path = Path("notes.txt")
              with path.open("w", encoding="utf-8") as f:
                  f.write("第一行\n")
                  f.write("第二行\n")

              with path.open(encoding="utf-8") as f:
                  for line_no, line in enumerate(f, start=1):
                      print(line_no, line.rstrip("\n"))
            `,
            explanation: '离开 with 块时文件自动关闭，即使中途抛出异常也一样；逐行遍历文件对象不会一次性把大文件读进内存。',
            preset: { status: 'success', stdout: '1 第一行\n2 第二行\n' },
          },
        ],
        tags: ['with', 'encoding'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-files', focus: '完整观看' },
      { resourceId: 'res-py-video-heima-files', focus: '文件的读取与写入章节' },
    ],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '标准库 pathlib 模块文档与教程 7.2 节「读写文件」' },
      { resourceId: 'res-realpython', focus: '在站内搜索 Python pathlib 专题' },
    ],
    caseIds: ['py-case-log-archive'],
    pitfalls: [
      {
        title: '读写文本文件不指定编码',
        description: 'open() 的默认编码取决于操作系统区域设置：同一份脚本在 Windows 和 Linux 上读写同一个文件，结果可能不同甚至报错。',
        fix: '读写文本时总是写 encoding="utf-8"；读取 Excel 导出的带 BOM 文件时使用 encoding="utf-8-sig"。',
      },
      {
        title: '手动拼接路径字符串',
        description: '"data/" + name 或 "data\\\\" + name 在另一个操作系统上可能失效，漏写或多写斜杠也很常见。',
        fix: '用 Path("data") / name 拼接，pathlib 会按当前系统使用正确的分隔符。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请使用 Python pathlib.Path 编写一个跨平台的文件批处理函数：1) 文本读写必须显式传入 encoding="utf-8"；2) 接受外部传入的相对文件名时，必须用 resolve() + is_relative_to() 校验目标仍在允许的基础目录内；3) 涉及移动、覆盖或删除文件时，函数必须默认 dry_run: bool = True 先打印预演清单。',
      commonAiTraps: [
        'AI 常漏写 read_text / write_text / open 的 encoding="utf-8"，导致脚本在中文 Windows 上默认按 GBK 读写直接乱码崩溃',
        'AI 常直接用 base_dir / user_input 接收外部路径，当 user_input 为 "/etc/passwd" 或 "../../.env" 时触发路径穿越',
      ],
      reviewChecklist: [
        '全文检索 open / read_text / write_text，确认 100% 显式声明了 encoding',
        '确认外部输入参与路径拼接时有 resolve() 与 is_relative_to() 边界拦截',
        '确认批量改名或删除操作默认开启 dry_run=True 且用 sorted() 保证遍历顺序可复现',
      ],
    },
    debugChallenge: {
      title: '找出这段附件读取函数里的路径穿越与跨平台编码隐患',
      language: 'python',
      buggyCode: code`
        from pathlib import Path

        UPLOAD_ROOT = Path("uploads")

        def load_note(user_filename: str) -> str:
            target = UPLOAD_ROOT / user_filename
            return target.read_text()
      `,
      hint: '1) 如果 user_filename 传入 "../.env" 或 "/etc/hosts"，target 指向哪里？2) 在中文 Windows 上 read_text() 默认用什么编码？',
      fixedCode: code`
        from pathlib import Path

        UPLOAD_ROOT = Path("uploads")

        def load_note(user_filename: str) -> str:
            root = UPLOAD_ROOT.resolve()
            target = (root / user_filename).resolve()
            if not target.is_relative_to(root):
                raise ValueError(f"非法越界路径: {user_filename!r}")
            return target.read_text(encoding="utf-8")
      `,
      explanation:
        'Path("uploads") / "/etc/hosts" 在 pathlib 中会直接丢弃左侧相对路径变成 Path("/etc/hosts")，"../.env" 也会越出目录；必须先 resolve() 成规范绝对路径并用 is_relative_to(root) 锁死沙盒边界，同时显式指定 encoding="utf-8"。',
    },
    checklist: [
      { id: 'path-join', text: '能用 Path 与 / 拼接路径，并取出文件名与扩展名' },
      { id: 'read-write', text: '能用 with 语句按 UTF-8 读写文本文件' },
      { id: 'glob', text: '能用 glob / rglob 查找目录中的文件' },
    ],
  },
  {
    id: 'py-csv-json',
    slug: 'csv-json',
    subjectId: 'python',
    moduleId: 'py-mod-files',
    order: 2,
    title: '读写 CSV 与 JSON',
    summary: '用标准库 csv 模块按列名读写表格数据，用 json 模块在 Python 对象与 JSON 文本之间转换。',
    keyTakeaway:
      'CSV 用 csv.DictReader / DictWriter 按列名处理，open 时传 newline=""；JSON 用 json.load / json.dump，写入中文时加 ensure_ascii=False。',
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: 'CSV 像最朴素的表格：每行一条记录，栏目之间用逗号隔开，记事本就能打开。JSON 像通用的打包规格：任何程序都按同一套格式装箱、拆箱，箱子里还能套箱子。',
      definition: 'csv 模块的 DictReader / DictWriter 按列名读写表格，读到的值全是字符串，打开文件时要传 newline=""；json 模块在 Python 对象与 JSON 文本之间转换，dumps / loads 处理字符串，dump / load 处理文件，写入中文时加 ensure_ascii=False。',
    },
    keyTerms: ['py-term-csv', 'py-term-json', 'py-term-encoding', 'py-term-dict'],
    depthGuide: [
      { topic: 'DictReader 读 CSV，并把数值转换为数字', depth: 'master' },
      { topic: 'json.dump / json.load 读写文件，ensure_ascii=False', depth: 'master' },
      { topic: 'newline="" 与 encoding 的选择', depth: 'master' },
      { topic: 'JSON 与 Python 类型的对应关系与丢失的信息', depth: 'understand' },
      { topic: 'csv 的方言参数与 json 的 default、indent 等参数', depth: 'lookup' },
      { topic: '解析结构复杂、嵌套很深的 JSON', depth: 'delegate', note: '让 AI 写解析代码后，挑两三条真实数据打印中间结果核对' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-pathlib-files', relation: '用 Path 和 open 打开文件' },
        { lessonId: 'py-dict-set', relation: 'DictReader 读出的每一行是字典，JSON 对应字典与列表' },
      ],
      usedIn: [
        { scenario: '读文件时处理文件不存在、格式错误', lessonId: 'py-exceptions' },
        { scenario: '接口返回的数据就是 JSON', lessonId: 'py-requests-api' },
        { scenario: 'pd.read_csv 一次读完整张表并推断类型', lessonId: 'py-pandas-basics' },
        { scenario: '天气接口返回 JSON，日报按城市逐行输出', caseId: 'py-case-weather-report' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['csv', 'json', 'DictReader', 'ensure_ascii', '序列化'],
    prerequisites: ['py-pathlib-files', 'py-dict-set'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-csv-json.md',
    codeSnippets: [
      {
        id: 'py-csv-dict',
        title: '按城市汇总 CSV 中的金额',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'city_totals.py',
            kind: 'neutral',
            lineNotes: [
              {
                line: 1,
                endLine: 2,
                why: '导入 csv 模块和 Path 类。',
                ifRemoved: '删掉第 1 行，第 8 行报 NameError: name \'csv\' is not defined；删掉第 2 行，第 4 行报 NameError: name \'Path\' is not defined。',
              },
              {
                line: 4,
                why: '为了让示例能独立运行，先写出一个三行的 orders.csv。',
                ifRemoved: '当前目录没有 orders.csv 时，第 7 行报 FileNotFoundError。',
              },
              {
                line: 6,
                why: '准备按城市累加金额的空字典。',
                ifRemoved: '第 9 行报 NameError: name \'totals\' is not defined。',
              },
              {
                line: 7,
                why: '以 newline="" 和 UTF-8 编码打开文件，with 保证读完自动关闭。',
                ifRemoved: '下面的循环失去所属的代码块，运行前就报 IndentationError: unexpected indent。',
              },
              {
                line: 8,
                why: 'DictReader 把每一行读成以表头为键的字典。',
                ifRemoved: '第 9 行报 NameError: name \'row\' is not defined。',
              },
              {
                line: 9,
                why: '金额是字符串，先 float() 再累加；get(键, 0) 让第一次出现的城市从 0 开始。',
                ifRemoved: 'for 语句没有了循环体，运行前就报 IndentationError。',
              },
              {
                line: 11,
                why: '以写入模式打开输出文件，同样传 newline=""，避免 Windows 上出现空行。',
                ifRemoved: '下面的写入代码被并入上一个 with 块，往只读打开的 orders.csv 里写，报 io.UnsupportedOperation: not writable。',
              },
              {
                line: 12,
                why: 'DictWriter 需要事先知道列名和顺序。',
                ifRemoved: '第 13 行报 NameError: name \'writer\' is not defined。',
              },
              { line: 13, why: '写出表头行 city,total。', ifRemoved: '输出文件没有表头，下游按列名读取时会把第一行数据当成表头。' },
              { line: 14, endLine: 15, why: '逐个城市写出一行，字典的键必须与 fieldnames 一致。', ifRemoved: '输出文件只有表头，没有数据行。' },
              { line: 17, why: '打印汇总字典。', ifRemoved: '少了第一行输出。' },
              { line: 18, why: '读回刚写出的文件确认内容；end="" 避免多打印一个空行。', ifRemoved: '少了文件内容的输出。' },
            ],
            language: 'python',
            filename: 'city_totals.py',
            code: code`
              import csv
              from pathlib import Path

              Path("orders.csv").write_text("id,city,amount\nA1,上海,120\nA2,北京,85.5\nA3,上海,60\n", encoding="utf-8")

              totals = {}
              with open("orders.csv", newline="", encoding="utf-8") as f:
                  for row in csv.DictReader(f):
                      totals[row["city"]] = totals.get(row["city"], 0) + float(row["amount"])

              with open("city_totals.csv", "w", newline="", encoding="utf-8") as f:
                  writer = csv.DictWriter(f, fieldnames=["city", "total"])
                  writer.writeheader()
                  for city, total in totals.items():
                      writer.writerow({"city": city, "total": total})

              print(totals)
              print(Path("city_totals.csv").read_text(encoding="utf-8"), end="")
            `,
            highlightLines: [7, 8],
            explanation: 'DictReader 把每一行读成以表头为键的字典，值全部是字符串，金额要用 float() 转换后再累加。',
            preset: { status: 'success', stdout: "{'上海': 180.0, '北京': 85.5}\ncity,total\n上海,180.0\n北京,85.5\n" },
          },
        ],
        tags: ['DictReader', 'DictWriter'],
      },
      {
        id: 'py-json-ensure-ascii',
        title: '把订单写成 JSON',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '默认参数',
            kind: 'bad',
            language: 'python',
            code: code`
              import json

              order = {"id": "A1", "city": "上海", "items": ["键盘", "鼠标"]}
              print(json.dumps(order))
            `,
            explanation: '默认 ensure_ascii=True，中文被转义成 \\uXXXX：数据没有错，但文件对人几乎不可读。',
            preset: {
              status: 'success',
              stdout: '{"id": "A1", "city": "\\u4e0a\\u6d77", "items": ["\\u952e\\u76d8", "\\u9f20\\u6807"]}\n',
            },
          },
          {
            id: 'good',
            label: 'ensure_ascii=False',
            kind: 'good',
            language: 'python',
            code: code`
              import json
              from pathlib import Path

              order = {"id": "A1", "city": "上海", "items": ["键盘", "鼠标"]}
              text = json.dumps(order, ensure_ascii=False, indent=2)
              Path("order.json").write_text(text, encoding="utf-8")

              loaded = json.loads(Path("order.json").read_text(encoding="utf-8"))
              print(loaded["city"], loaded == order)
            `,
            explanation: 'ensure_ascii=False 保留中文原文，indent=2 让输出带缩进便于阅读；读回后得到与原来相等的字典。',
            preset: { status: 'success', stdout: '上海 True\n' },
          },
        ],
        tags: ['json', 'ensure_ascii'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-csv', focus: '完整观看' },
      { resourceId: 'res-py-video-corey-json', focus: '完整观看' },
    ],
    references: [{ resourceId: 'res-py-docs-zh', focus: '标准库 csv 与 json 模块文档' }],
    caseIds: [],
    pitfalls: [
      {
        title: 'Windows 上写出的 CSV 每行之间多一个空行',
        description: 'csv 模块自己写入 \\r\\n 换行，文本模式又把 \\n 转换成 \\r\\n，结果变成 \\r\\r\\n，用 Excel 打开时每行之间出现空行。',
        fix: '用于 csv 模块读写的文件，open 时一律传 newline=""。',
      },
      {
        title: 'Excel 打开 UTF-8 CSV 中文乱码',
        description: 'Excel 在没有 BOM 时会按系统编码（中文 Windows 上是 GBK）解析 CSV，UTF-8 写入的中文显示为乱码。',
        fix: '需要给 Excel 用户直接打开的 CSV，写入时使用 encoding="utf-8-sig"。',
      },
    ],
    aiGuidance: {
      specPrompt: '请用 Python 标准库读取 orders.csv（列：id, city, amount, status），只统计 status 为 paid 的订单，按城市汇总金额，结果写成 city_totals.csv（给 Excel 用户打开）和 city_totals.json。要求：用 csv.DictReader / DictWriter；open 时传 newline=""；CSV 用 utf-8-sig，JSON 用 ensure_ascii=False 和 indent=2；金额转换失败的行打印行号后跳过。',
      commonAiTraps: ['AI 用 line.split(",") 解析 CSV，字段里带逗号、带引号时整行错位', 'AI 忘记把金额从字符串转成数字，按字符串比较大小或排序，"99.9" 被排在 "120" 前面'],
      reviewChecklist: [
        '检查 open 是否都带了 newline="" 和明确的 encoding',
        '检查数值字段在计算、比较、排序之前是否已转换类型',
        '检查写出的 JSON 是否带 ensure_ascii=False，CSV 是否按用途选择了编码',
      ],
    },
    debugChallenge: {
      title: '找出为什么“金额最高的订单”选成了 99.9 元的那一笔',
      language: 'python',
      buggyCode: code`
        import csv
        import io

        text = "id,amount\nA1,120\nA2,85.5\nA3,99.9\n"
        rows = list(csv.DictReader(io.StringIO(text)))

        top = max(rows, key=lambda r: r["amount"])
        print("金额最高的订单：", top["id"])
      `,
      hint: 'csv 读出来的 amount 是什么类型？两个字符串比较大小时，比较的是什么？',
      fixedCode: code`
        import csv
        import io

        text = "id,amount\nA1,120\nA2,85.5\nA3,99.9\n"
        rows = list(csv.DictReader(io.StringIO(text)))

        top = max(rows, key=lambda r: float(r["amount"]))
        print("金额最高的订单：", top["id"])
      `,
      explanation:
        'csv 模块读到的所有值都是字符串，字符串按字符逐个比较：\'9\' 大于 \'8\' 又大于 \'1\'，所以 "99.9" > "85.5" > "120"，程序不报错却选出了 A3。在 key 中先 float() 转换，比较的才是数值大小，正确答案是 120 元的 A1。',
    },
    checklist: [
      { id: 'dictreader', text: '能用 DictReader 按列名读取 CSV 并转换数值类型' },
      { id: 'json-roundtrip', text: '能把字典写成 JSON 文件并原样读回' },
      { id: 'excel-friendly', text: '知道给 Excel 用户的 CSV 应使用 utf-8-sig 编码' },
    ],
  },
  {
    id: 'py-exceptions',
    slug: 'exceptions',
    subjectId: 'python',
    moduleId: 'py-mod-files',
    order: 3,
    title: '异常处理：try / except / else / finally',
    summary: '用 try 包住可能出错的代码并按具体类型捕获；else 放成功后的逻辑，finally 放清理逻辑；用 raise 主动报告非法输入。',
    keyTakeaway:
      '只捕获你知道如何处理的具体异常，不要用裸 except 吞掉错误；处理不了就让异常继续向上抛出，并附上能帮助定位问题的上下文信息。',
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '异常像工作中的“意外情况报告单”：能当场处理的就处理掉，比如配置文件不存在就改用默认配置；处理不了的就原样往上交，并写清楚发生了什么。最怕的是把报告单揉成一团扔掉：问题还在，只是没人知道了。',
      definition: '异常是程序运行出错时抛出的对象。try 包住可能出错的代码，except 只捕获知道如何处理的具体异常类型，else 在没有异常时执行，finally 无论如何都会执行；处理不了的异常应继续向上抛出。',
    },
    keyTerms: ['py-term-exception', 'py-term-traceback', 'py-term-function'],
    depthGuide: [
      { topic: '从最后一行开始读 Traceback', depth: 'master' },
      { topic: '只捕获具体的异常类型，不写裸 except', depth: 'master' },
      { topic: '用 raise 主动报告错误，并写清原因', depth: 'master' },
      { topic: 'else 与 finally 的执行时机', depth: 'understand' },
      { topic: '内置异常的完整层级', depth: 'lookup' },
      { topic: '为现有脚本补上错误处理', depth: 'delegate', note: '要求 AI 列出它捕获了哪些异常、为什么捕获，逐条确认没有把真正的错误吞掉' },
    ],
    connections: {
      buildsOn: [
        { lessonId: 'py-functions', relation: '异常会沿着函数调用一层层向上传递，在哪一层处理，取决于哪一层知道怎么补救' },
        { lessonId: 'py-pathlib-files', relation: '读写文件是最常见的出错场景：文件不存在、没有权限、编码不对' },
      ],
      usedIn: [
        { scenario: '阶段综合实战：归档日志时遇到日期无法解析的文件，提示后跳过而不是让整个脚本中断', caseId: 'py-case-log-archive' },
        { scenario: '调用网络接口时处理超时与错误状态码', lessonId: 'py-requests-api' },
        { scenario: '用日志记录异常发生时的上下文，方便事后排查', lessonId: 'py-logging' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 40,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['异常', 'try', 'except', 'raise', 'finally'],
    prerequisites: ['py-functions'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-exceptions.md',
    codeSnippets: [
      {
        id: 'py-except-specific',
        title: '把文本解析成金额',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '裸 except',
            kind: 'bad',
            language: 'python',
            code: code`
              def parse_amount(text):
                  try:
                      return float(text)
                  except:
                      return 0

              print(parse_amount("12.5"), parse_amount("十二"), parse_amount(None))
            `,
            explanation:
              '格式错误的 "十二" 和本应暴露的程序错误（传入 None）都被悄悄变成 0，汇总结果出错却没有任何提示；裸 except 连 Ctrl+C 产生的 KeyboardInterrupt 也会吞掉。',
            preset: { status: 'success', stdout: '12.5 0 0\n' },
          },
          {
            id: 'good',
            label: '捕获具体异常',
            kind: 'good',
            language: 'python',
            code: code`
              def parse_amount(text):
                  try:
                      return float(text)
                  except ValueError:
                      raise ValueError(f"金额格式不正确：{text!r}") from None

              print(parse_amount("12.5"))
              try:
                  parse_amount("十二")
              except ValueError as error:
                  print("跳过这一行：", error)
            `,
            explanation:
              '只处理格式错误（ValueError），并换成带原始文本的错误信息；传入 None 产生的 TypeError 不会被捕获，程序错误能立即暴露出来。',
            preset: { status: 'success', stdout: "12.5\n跳过这一行： 金额格式不正确：'十二'\n" },
          },
        ],
        tags: ['ValueError', 'raise'],
      },
      {
        id: 'py-try-else-finally',
        title: 'else 与 finally 的执行时机',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'load_config.py',
            kind: 'neutral',
            lineNotes: [
              {
                line: 1,
                why: '把“读取配置”包装成函数，path 是要读取的文件路径。',
                ifRemoved: '下面的代码失去所属的 def，运行前就报 IndentationError；第 14 行也找不到 load_config。',
              },
              { line: 2, why: '标记函数开始执行，方便对照输出看清执行顺序。', ifRemoved: '输出少了第一行，执行顺序不那么直观。' },
              {
                line: 3,
                endLine: 4,
                why: '只把可能出错的那一句（打开文件）放进 try。范围越小，越不容易误捕获别处的错误。',
                ifRemoved: '第 5 行的 except 前面没有 try，运行前就报 SyntaxError。',
              },
              {
                line: 5,
                endLine: 7,
                why: '只处理“文件不存在”这一种已知情况：提示后返回空配置。没有读取权限等其他错误不会在这里被吞掉。',
                ifRemoved: 'try 后面只剩 else 和 finally；Python 规定写了 else 就必须有 except，运行前就报 SyntaxError。',
              },
              {
                line: 8,
                endLine: 10,
                why: '只有 try 没出错时才执行：文件打开成功后在 with 中读取，读完自动关闭。读取放在 else 而不是 try 里，读取时出的错就不会被误当成“文件不存在”。',
                ifRemoved: '文件存在时函数什么也不读，直接返回 None，打开的文件也一直没有关闭。',
              },
              {
                line: 11,
                endLine: 12,
                why: '无论走 except 的 return 还是 else 的 return，finally 都会在函数真正返回之前执行，适合放清理和收尾工作。',
                ifRemoved: '输出少了“load_config 结束”这一行，函数的返回值不变。',
              },
              {
                line: 14,
                why: '用一个不存在的文件调用：依次输出“读取”、走 except 提示、执行 finally，最后打印返回的空字典 {}。',
                ifRemoved: '函数只定义不调用，运行后什么也不输出。',
              },
            ],
            language: 'python',
            filename: 'load_config.py',
            code: code`
              def load_config(path):
                  print(f"读取 {path}")
                  try:
                      f = open(path, encoding="utf-8")
                  except FileNotFoundError:
                      print("配置文件不存在，使用默认配置")
                      return {}
                  else:
                      with f:
                          return {"raw": f.read()}
                  finally:
                      print("load_config 结束")

              print(load_config("missing.toml"))
            `,
            highlightLines: [8, 11],
            explanation: 'else 只在 try 中没有发生异常时执行；finally 无论成功、失败还是中途 return 都会执行，适合放释放资源、记录日志等收尾逻辑。',
            preset: { status: 'success', stdout: '读取 missing.toml\n配置文件不存在，使用默认配置\nload_config 结束\n{}\n' },
          },
        ],
        tags: ['else', 'finally'],
      },
      {
        id: 'py-custom-exception',
        title: '自定义业务异常',
        description: 'class 的写法会在面向对象模块详细讲解，这里只需知道自定义异常要继承 Exception。',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'stock.py',
            kind: 'neutral',
            language: 'python',
            filename: 'stock.py',
            code: code`
              class InsufficientStockError(Exception):
                  """库存不足：携带商品编号与缺口数量，方便调用方决定如何处理。"""

                  def __init__(self, sku, missing):
                      super().__init__(f"{sku} 库存不足，还差 {missing} 件")
                      self.sku = sku
                      self.missing = missing

              def reserve(stock, sku, quantity):
                  available = stock.get(sku, 0)
                  if available < quantity:
                      raise InsufficientStockError(sku, quantity - available)
                  stock[sku] = available - quantity

              stock = {"K-01": 3}
              try:
                  reserve(stock, "K-01", 5)
              except InsufficientStockError as error:
                  print(error, error.missing)
            `,
            explanation: '业务错误用专门的异常类型表达，调用方可以只捕获它、按缺口数量决定是补货还是拆单，而不必解析错误字符串。',
            preset: { status: 'success', stdout: 'K-01 库存不足，还差 2 件 2\n' },
          },
        ],
        tags: ['自定义异常'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-exceptions', focus: '完整观看' },
      { resourceId: 'res-py-video-heima-files', focus: '异常的捕获与传递章节' },
    ],
    references: [{ resourceId: 'res-py-docs-zh', focus: '教程第 8 章「错误和异常」' }],
    caseIds: ['py-case-log-archive'],
    pitfalls: [
      {
        title: '用裸 except 或 except Exception 吞掉错误',
        description: '所有错误都被同样处理：程序 bug 被掩盖，数据悄悄出错，排查时也找不到最初的异常信息。',
        fix: '只捕获预期的具体异常；确实需要兜底时记录完整的异常信息（logging.exception）后再继续或重新抛出。',
      },
      {
        title: 'try 块包得太大',
        description: '把几十行代码都放进同一个 try，出错时不知道是哪一行引发的，也可能误捕获了别处的同类异常。',
        fix: 'try 中只放可能抛出该异常的最少代码，成功之后的逻辑写进 else 块。',
      },
    ],
    aiGuidance: {
      specPrompt:
        '请为这段数据解析与落盘流程添加符合生产规范的异常处理：1) try 块只包裹最小可能出错语句，成功分支放入 else；2) 仅捕获明确可处理的异常类型（如 ValueError、FileNotFoundError），严禁写裸 except 或静默 pass；3) 重新抛出业务异常时使用 raise ... from err 保留原始异常链并附带行号/记录 ID 上下文。',
      commonAiTraps: [
        'AI 极喜欢生成 try: ... except Exception: return None 或 pass 来“消除报错”，导致线上脏数据静默产出错账且无从排查',
        'AI 常在 finally 块里写 return 语句，这会直接吞掉 try 块中尚未处理完的异常！',
      ],
      reviewChecklist: [
        '确认不存在任何裸 except: 或无日志记录的 except Exception: pass',
        '确认 finally 块中只做资源释放，绝对不包含 return / break / continue',
        '确认批处理跳过坏行时会汇总打印或记录失败条数与具体原因',
      ],
    },
    debugChallenge: {
      title: '找出这段 finally 代码为什么把致命的除零异常彻底“吞没”了',
      language: 'python',
      buggyCode: code`
        def compute_unit_cost(total_cost: float, count: int) -> float:
            result = 0.0
            try:
                result = total_cost / count
            finally:
                return result  # 即使 count=0 抛出了 ZeroDivisionError，也会被 finally 中的 return 吞掉！

        print("单件成本:", compute_unit_cost(500.0, 0))
      `,
      hint: 'Python 中如果 finally 子句执行了 return，try 块里刚抛出的 ZeroDivisionError 还会向外传播吗？',
      fixedCode: code`
        def compute_unit_cost(total_cost: float, count: int) -> float:
            if count <= 0:
                raise ValueError(f"数量必须为正整数，收到: {count}")
            try:
                return round(total_cost / count, 2)
            finally:
                # finally 只做清理动作，绝不写 return 劫持异常传播
                pass
      `,
      explanation:
        'Python 语言规范规定：如果 finally 块执行了 return、break 或 continue，未捕获的异常会被当场丢弃！调用方静默拿到 0.0 元成本却收不到任何报错，造成严重财务事故。',
    },
    checklist: [
      { id: 'specific-except', text: '能按具体类型捕获异常，而不是使用裸 except' },
      { id: 'else-finally', text: '能说明 else 与 finally 分别在什么时候执行' },
      { id: 'raise-context', text: '能用 raise 抛出带有上下文信息的异常' },
    ],
  },
];

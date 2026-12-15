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
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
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
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    tags: ['csv', 'json', 'DictReader', 'ensure_ascii', '序列化'],
    prerequisites: ['py-pathlib-files', 'py-dict-set'],
    contentStatus: 'planned',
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
    difficulty: 'beginner',
    estimatedMinutes: 40,
    priority: 'core',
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
    checklist: [
      { id: 'specific-except', text: '能按具体类型捕获异常，而不是使用裸 except' },
      { id: 'else-finally', text: '能说明 else 与 finally 分别在什么时候执行' },
      { id: 'raise-context', text: '能用 raise 抛出带有上下文信息的异常' },
    ],
  },
];

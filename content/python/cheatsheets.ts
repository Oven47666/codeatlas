import { code, type ICheatsheetSection } from '@/types';

export const cheatsheets: ICheatsheetSection[] = [
  {
    id: 'py-cs-safety',
    subjectId: 'python',
    order: 0,
    title: 'Python 工程安全与 AI 协作保命红线',
    description: '日常写自动化脚本与使用 AI 生成 Python 代码时的五条保命红线：密钥隔离、批处理 dry_run 演练、路径穿越防护、锁文件最小权限与小步 Git Diff 审查。',
    entries: [
      {
        id: 'py-cs-secret-env-guard',
        title: '红线 1：.env 密钥绝不入库，严禁硬编码或粘贴给外部模型',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '硬编码密钥（高危泄露）',
            kind: 'bad',
            language: 'python',
            code: code`
              # 一旦 git commit 推送，即使后续删掉该行，密钥仍永久留在 Git 历史记录中
              API_KEY = "sk-live-98a7f6..."
            `,
            explanation: '公开仓库里的硬编码密钥通常在几分钟内就会被自动化扫描爬虫盗刷。',
          },
          {
            id: 'good',
            label: '环境变量读取 + 启动强校验',
            kind: 'good',
            language: 'python',
            code: code`
              import os
              from dotenv import load_dotenv

              load_dotenv()  # 本地读取 .env（必须列入 .gitignore，仓库只提交 .env.example）
              api_key = os.environ.get("OPENAI_API_KEY")
              if not api_key:
                  raise RuntimeError("缺少环境变量 OPENAI_API_KEY，请参照 .env.example 配置")
            `,
            explanation: '代码与配置彻底分离，排错发给 AI 时也只发脱敏代码与 .env.example，绝不带真实密钥。',
          },
        ],
        tags: ['.env', '密钥安全', '环境变量'],
        priority: 'core',
        relatedLessonIds: ['py-uv-venv', 'py-env-secrets'],
      },
      {
        id: 'py-cs-dry-run-batch',
        title: '红线 2：文件批处理、重命名与删除默认开启 dry_run=True',
        description: 'AI 写的批量脚本一旦路径匹配过宽（如 rglob("*")），1 秒就能删空目录；必须先在 dry_run 演练模式核对清单。',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'safe_cleanup.py',
            kind: 'good',
            language: 'python',
            filename: 'safe_cleanup.py',
            code: code`
              from pathlib import Path

              def remove_temp_logs(log_dir: Path, *, dry_run: bool = True) -> list[Path]:
                  targets = sorted(log_dir.glob("app-*.tmp.log"))
                  for path in targets:
                      if dry_run:
                          print(f"[DRY-RUN 预演] 将删除: {path}")
                      else:
                          path.unlink()
                  return targets

              # 第 1 步：默认预演，肉眼核对将受影响的文件数量与路径
              remove_temp_logs(Path("logs"))
              # 第 2 步：确认无误后，才显式传入 dry_run=False 真正执行
              # remove_temp_logs(Path("logs"), dry_run=False)
            `,
          },
        ],
        tags: ['dry_run', '批处理安全', '防误删'],
        priority: 'core',
        relatedLessonIds: ['py-pathlib-files', 'py-function-params'],
      },
      {
        id: 'py-cs-path-traversal-guard',
        title: '红线 3：pathlib 路径穿越防护（resolve + is_relative_to）',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '直接拼接外部文件名',
            kind: 'bad',
            language: 'python',
            code: code`
              from pathlib import Path

              def read_upload(filename: str) -> str:
                  # 传入 "../../.env" 或 "/etc/passwd" 时会越过 uploads 目录读取敏感文件！
                  return (Path("uploads") / filename).read_text(encoding="utf-8")
            `,
            explanation: 'Path("/") / "/etc/passwd" 会直接丢弃左侧基础路径；含 .. 的相对路径也会逃逸出工作目录。',
          },
          {
            id: 'good',
            label: '解析绝对路径并校验边界',
            kind: 'good',
            language: 'python',
            code: code`
              from pathlib import Path

              def read_upload(filename: str, base_dir: Path = Path("uploads")) -> str:
                  root = base_dir.resolve()
                  target = (root / filename).resolve()
                  if not target.is_relative_to(root):
                      raise ValueError(f"拒绝越界路径访问: {filename!r}")
                  return target.read_text(encoding="utf-8")
            `,
            explanation: 'resolve() 消解全部 .. 与符号链接，is_relative_to(root) 强制目标必须位于沙盒根目录内部。',
          },
        ],
        tags: ['pathlib', '路径穿越', 'is_relative_to', '安全'],
        priority: 'core',
        relatedLessonIds: ['py-pathlib-files', 'py-exceptions'],
      },
      {
        id: 'py-cs-lockfile-and-ai-diff',
        title: '红线 4 & 5：锁文件防篡改、最小权限与小步 Git Commit 审查 AI Diff',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'ai-safe-workflow.sh',
            kind: 'neutral',
            language: 'bash',
            code: code`
              # 1. 让 AI 大改前先提交干净快照，随时可一键 git checkout 回退
              git status && git add -A && git commit -m "chore: AI 修改前的基线快照"

              # 2. 部署与 CI 一律按 uv.lock 严格还原，警惕 AI 幻觉拼错包名（供应链投毒）
              uv sync --frozen

              # 3. 逐行审查 AI 产出的变更并跑通测试，确认无误再做小步提交
              git diff
              uv run pytest
            `,
            explanation: 'AI 常编造看似合理但实为恶意的第三方包名（Slopsquatting）：添加新包前先在 PyPI 官网核实维护者与下载量。',
          },
        ],
        tags: ['uv.lock', 'Git Diff', '供应链安全', 'AI 协作'],
        priority: 'core',
        relatedLessonIds: ['py-uv-venv', 'py-dependency-management'],
      },
    ],
  },
  {
    id: 'py-cs-env',
    subjectId: 'python',
    order: 1,
    title: '环境与依赖',
    description: 'uv 与 venv + pip 两套方案的高频命令：安装 Python、管理依赖、在项目环境中运行。',
    entries: [
      {
        id: 'py-cs-uv-commands',
        title: 'uv 常用命令',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'uv',
            kind: 'neutral',
            language: 'bash',
            code: code`
              uv python install 3.13      # 安装指定版本的 Python
              uv init my-project          # 新建项目
              uv add requests             # 添加依赖并更新 uv.lock
              uv add --dev pytest ruff    # 添加开发依赖
              uv remove requests          # 移除依赖
              uv sync                     # 按 uv.lock 还原环境
              uv run python main.py       # 在项目环境中运行命令
            `,
          },
        ],
        tags: ['uv'],
        priority: 'core',
        relatedLessonIds: ['py-uv-venv'],
      },
      {
        id: 'py-cs-venv-pip',
        title: 'venv + pip（不使用 uv 时）',
        layout: 'tabs',
        variants: [
          {
            id: 'windows',
            label: 'Windows PowerShell',
            kind: 'dialect',
            language: 'powershell',
            code: code`
              py -m venv .venv                              # 创建虚拟环境
              .venv\Scripts\Activate.ps1                    # 激活（提示符前出现 (.venv)）
              python -m pip install -r requirements.txt     # 安装依赖
              python -m pip freeze > requirements.txt       # 导出当前环境的依赖
              deactivate                                    # 退出虚拟环境
            `,
            explanation: '提示“禁止运行脚本”时，执行一次 Set-ExecutionPolicy -Scope CurrentUser RemoteSigned。',
          },
          {
            id: 'unix',
            label: 'macOS / Linux',
            kind: 'dialect',
            language: 'bash',
            code: code`
              python3 -m venv .venv
              source .venv/bin/activate
              python -m pip install -r requirements.txt
              python -m pip freeze > requirements.txt
              deactivate
            `,
          },
        ],
        tags: ['venv', 'pip'],
        priority: 'core',
        relatedLessonIds: ['py-uv-venv', 'py-dependency-management'],
      },
    ],
  },
  {
    id: 'py-cs-strings',
    subjectId: 'python',
    order: 2,
    title: '字符串',
    description: 'f-string 格式说明符与最常用的字符串方法，注释中是对应的结果。',
    entries: [
      {
        id: 'py-cs-fstring',
        title: 'f-string 格式化',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'f-string',
            kind: 'neutral',
            language: 'python',
            code: code`
              price = 1234.5678
              name = "键盘"

              f"{price:.2f}"      # '1234.57'      保留两位小数
              f"{price:,.2f}"     # '1,234.57'     千分位
              f"{0.256:.1%}"      # '25.6%'        百分比
              f"{42:05d}"         # '00042'        宽度 5，不足补 0
              f"{name:>6}"        # '    键盘'     右对齐，宽度 6
              f"{price=}"         # 'price=1234.5678'  调试输出（3.8+）
            `,
          },
        ],
        tags: ['f-string', '格式化'],
        priority: 'core',
        relatedLessonIds: ['py-strings'],
      },
      {
        id: 'py-cs-str-methods',
        title: '常用字符串方法',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'str',
            kind: 'neutral',
            language: 'python',
            code: code`
              "  Hello  ".strip()                     # 'Hello'          去掉首尾空白
              "Hello".lower(), "Hello".upper()        # ('hello', 'HELLO')
              "a,b,,c".split(",")                     # ['a', 'b', '', 'c']
              "-".join(["2026", "12", "14"])          # '2026-12-14'
              "report.csv".endswith(".csv")           # True
              "A-001".replace("A-", "B-")             # 'B-001'
              "sql" in "learn sql"                    # True
              "2026-12-14".removeprefix("2026-")      # '12-14'（3.9+）
              "订单".center(8, "*")                    # '***订单***'
            `,
            explanation: '字符串不可变：所有方法都返回新字符串，原字符串不会改变。',
          },
        ],
        tags: ['str', '字符串方法'],
        priority: 'core',
        relatedLessonIds: ['py-strings'],
      },
    ],
  },
  {
    id: 'py-cs-loops',
    subjectId: 'python',
    order: 3,
    title: '循环与推导式',
    description: '遍历时同时拿到序号、并行遍历多个序列，以及三种推导式写法。',
    entries: [
      {
        id: 'py-cs-iterate',
        title: '三种常用遍历方式',
        layout: 'tabs',
        variants: [
          {
            id: 'enumerate',
            label: 'enumerate',
            kind: 'neutral',
            language: 'python',
            code: code`
              for no, name in enumerate(["张三", "李四"], start=1):
                  print(no, name)
            `,
          },
          {
            id: 'zip',
            label: 'zip',
            kind: 'neutral',
            language: 'python',
            code: code`
              names = ["张三", "李四"]
              scores = [88, 95]
              for name, score in zip(names, scores, strict=True):
                  print(name, score)
            `,
            explanation: 'strict=True（Python 3.10+）在两个序列长度不一致时抛出 ValueError，避免数据被悄悄截断。',
          },
          {
            id: 'dict-items',
            label: 'dict.items()',
            kind: 'neutral',
            language: 'python',
            code: code`
              stock = {"苹果": 12, "香蕉": 0}
              for fruit, count in stock.items():
                  print(fruit, count)
            `,
          },
        ],
        tags: ['for', 'enumerate', 'zip'],
        priority: 'core',
        relatedLessonIds: ['py-control-flow'],
      },
      {
        id: 'py-cs-comprehensions',
        title: '推导式与生成器表达式',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '推导式',
            kind: 'neutral',
            language: 'python',
            code: code`
              evens = [x for x in range(10) if x % 2 == 0]        # 列表推导式
              lengths = {word: len(word) for word in ["ab", "cde"]}  # 字典推导式
              unique = {x % 3 for x in range(10)}                  # 集合推导式
              total = sum(x * x for x in range(10))                # 生成器表达式，不建中间列表
            `,
          },
        ],
        tags: ['推导式', '生成器'],
        priority: 'advanced',
        relatedLessonIds: ['py-comprehensions', 'py-generators'],
      },
    ],
  },
  {
    id: 'py-cs-collections',
    subjectId: 'python',
    order: 4,
    title: '列表、字典与排序',
    description: '容器的增删改查、按指定规则排序，以及 collections 模块中的三个常用工具。',
    entries: [
      {
        id: 'py-cs-list-dict-ops',
        title: '列表与字典常用操作',
        layout: 'tabs',
        variants: [
          {
            id: 'list',
            label: 'list',
            kind: 'neutral',
            language: 'python',
            code: code`
              nums = [3, 1, 2]
              nums.append(4)        # [3, 1, 2, 4]
              nums.extend([5, 6])   # [3, 1, 2, 4, 5, 6]
              nums.insert(0, 0)     # [0, 3, 1, 2, 4, 5, 6]
              last = nums.pop()     # last = 6，列表变为 [0, 3, 1, 2, 4, 5]
              nums[1:3]             # [3, 1]          切片：含起点，不含终点
              nums[::-1]            # [5, 4, 2, 1, 3, 0]  反转后的新列表
              len(nums), 4 in nums  # (6, True)
            `,
          },
          {
            id: 'dict',
            label: 'dict',
            kind: 'neutral',
            language: 'python',
            code: code`
              stock = {"苹果": 12}
              stock["香蕉"] = 5             # 新增或修改
              stock.get("梨", 0)            # 0       键不存在时返回默认值，不抛 KeyError
              stock.setdefault("梨", 0)     # 0       键不存在时插入默认值
              stock |= {"苹果": 10}         # 合并字典，后者覆盖前者（3.9+）
              removed = stock.pop("梨")     # 删除并返回值
              list(stock.items())           # [('苹果', 10), ('香蕉', 5)]
            `,
          },
        ],
        tags: ['list', 'dict', '切片'],
        priority: 'core',
        relatedLessonIds: ['py-list-tuple', 'py-dict-set'],
      },
      {
        id: 'py-cs-sort-key',
        title: '按指定规则排序',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'sorted / key',
            kind: 'neutral',
            language: 'python',
            code: code`
              orders = [
                  {"id": 1, "amount": 120.0},
                  {"id": 2, "amount": 85.5},
                  {"id": 3, "amount": 120.0},
              ]
              sorted(orders, key=lambda o: o["amount"], reverse=True)   # 金额降序
              sorted(orders, key=lambda o: (-o["amount"], o["id"]))     # 金额降序，金额相同按 id 升序
              max(orders, key=lambda o: o["amount"])                     # 金额最大的一笔（并列时取第一个）
              sorted(["bob", "Alice", "carol"], key=str.lower)          # 忽略大小写：['Alice', 'bob', 'carol']
            `,
            explanation: 'sorted 返回新列表，list.sort() 原地排序并返回 None；两者都是稳定排序，相等元素保持原有顺序。',
          },
        ],
        tags: ['sorted', 'key', 'lambda'],
        priority: 'core',
        relatedLessonIds: ['py-list-tuple', 'py-functions'],
      },
      {
        id: 'py-cs-collections-module',
        title: 'Counter、defaultdict 与 deque',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'collections',
            kind: 'neutral',
            language: 'python',
            code: code`
              from collections import Counter, defaultdict, deque

              Counter("mississippi").most_common(2)   # [('i', 4), ('s', 4)]

              groups = defaultdict(list)
              for city, order_id in [("上海", 1), ("北京", 2), ("上海", 3)]:
                  groups[city].append(order_id)       # 键不存在时自动创建空列表
              dict(groups)                            # {'上海': [1, 3], '北京': [2]}

              recent = deque(maxlen=3)                # 只保留最近 3 个元素
              for n in range(5):
                  recent.append(n)
              recent                                  # deque([2, 3, 4], maxlen=3)
            `,
          },
        ],
        tags: ['Counter', 'defaultdict', 'deque'],
        priority: 'advanced',
        relatedLessonIds: ['py-dict-set'],
      },
    ],
  },
  {
    id: 'py-cs-functions',
    subjectId: 'python',
    order: 5,
    title: '函数、类与类型注解',
    description: '参数的几种写法、数据类，以及常用的类型注解。',
    entries: [
      {
        id: 'py-cs-params',
        title: '函数参数',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '参数',
            kind: 'neutral',
            language: 'python',
            code: code`
              def export(path, *columns, sep=",", **options):
                  """path：位置参数；columns：收集多余的位置参数；sep：只能按关键字传入；options：收集其余关键字参数。"""
                  print(path, columns, sep, options)

              export("a.csv", "id", "name", sep=";", encoding="utf-8")
              # a.csv ('id', 'name') ; {'encoding': 'utf-8'}

              def add_tag(tag, tags=None):   # 不要用可变对象（如 []）作为默认值
                  if tags is None:
                      tags = []
                  tags.append(tag)
                  return tags
            `,
          },
        ],
        tags: ['*args', '**kwargs', '默认参数'],
        priority: 'core',
        relatedLessonIds: ['py-function-params'],
      },
      {
        id: 'py-cs-dataclass',
        title: 'dataclass',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'dataclass',
            kind: 'neutral',
            language: 'python',
            code: code`
              from dataclasses import dataclass, field

              @dataclass(frozen=True, slots=True)   # frozen：创建后不可修改；slots：更省内存（3.10+）
              class Order:
                  id: int
                  city: str
                  amount: float = 0.0
                  tags: list[str] = field(default_factory=list)   # 可变默认值用 default_factory

              order = Order(1, "上海", 120.0)
              print(order)   # Order(id=1, city='上海', amount=120.0, tags=[])
            `,
          },
        ],
        tags: ['dataclass'],
        priority: 'core',
        relatedLessonIds: ['py-dataclasses'],
      },
      {
        id: 'py-cs-typing',
        title: '常用类型注解',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'typing',
            kind: 'neutral',
            language: 'python',
            code: code`
              from collections.abc import Iterable
              from typing import Literal, TypedDict

              Status = Literal["paid", "cancelled", "refunded"]

              class OrderRow(TypedDict):
                  id: int
                  status: Status
                  amount: float

              def total(rows: Iterable[OrderRow], status: Status = "paid") -> float:
                  return sum(r["amount"] for r in rows if r["status"] == status)

              def first_paid(rows: list[OrderRow]) -> OrderRow | None:   # 可能返回 None（3.10+ 写法）
                  return next((r for r in rows if r["status"] == "paid"), None)
            `,
            explanation: '类型注解不影响运行，需要用 mypy 等工具检查：uv run mypy .',
          },
        ],
        tags: ['类型注解', 'Literal', 'TypedDict'],
        priority: 'advanced',
        relatedLessonIds: ['py-typing'],
      },
    ],
  },
  {
    id: 'py-cs-files-errors',
    subjectId: 'python',
    order: 6,
    title: '文件与异常',
    description: '用 pathlib 处理路径与文本文件、读写 CSV 与 JSON，以及异常处理的完整结构。',
    entries: [
      {
        id: 'py-cs-pathlib',
        title: 'pathlib 路径与文件',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'pathlib',
            kind: 'neutral',
            language: 'python',
            code: code`
              from pathlib import Path

              base = Path(__file__).parent                # 当前脚本所在目录
              data = base / "data" / "orders.csv"         # 用 / 拼接路径，自动适配操作系统
              data.parent.mkdir(parents=True, exist_ok=True)
              data.write_text("id,amount\n1,120\n", encoding="utf-8")
              text = data.read_text(encoding="utf-8")
              data.exists(), data.suffix, data.stem       # (True, '.csv', 'orders')
              for p in base.glob("**/*.csv"):             # 递归查找所有 CSV
                  print(p.relative_to(base))
            `,
            explanation: '读写文本时总是显式指定 encoding="utf-8"，Windows 的默认编码不是 UTF-8。',
          },
        ],
        tags: ['pathlib', '文件'],
        priority: 'core',
        relatedLessonIds: ['py-pathlib-files'],
      },
      {
        id: 'py-cs-csv-json',
        title: 'CSV 与 JSON',
        layout: 'tabs',
        variants: [
          {
            id: 'csv',
            label: 'csv',
            kind: 'neutral',
            language: 'python',
            code: code`
              import csv

              with open("orders.csv", encoding="utf-8", newline="") as f:
                  rows = list(csv.DictReader(f))           # 每行一个 dict，值都是字符串

              with open("out.csv", "w", encoding="utf-8", newline="") as f:
                  writer = csv.DictWriter(f, fieldnames=["id", "amount"], extrasaction="ignore")
                  writer.writeheader()
                  writer.writerows(rows)
            `,
            explanation: 'newline="" 交给 csv 模块处理换行，否则 Windows 上会多出空行；要让 Excel 正确识别中文，写入时改用 encoding="utf-8-sig"。',
          },
          {
            id: 'json',
            label: 'json',
            kind: 'neutral',
            language: 'python',
            code: code`
              import json

              data = json.loads('{"city": "上海", "amount": 120}')        # 字符串 → 对象
              text = json.dumps(data, ensure_ascii=False, indent=2)       # 对象 → 字符串，中文不转义

              with open("data.json", "w", encoding="utf-8") as f:
                  json.dump(data, f, ensure_ascii=False, indent=2)       # 直接写入文件
              with open("data.json", encoding="utf-8") as f:
                  loaded = json.load(f)
            `,
          },
        ],
        tags: ['csv', 'json'],
        priority: 'core',
        relatedLessonIds: ['py-csv-json'],
      },
      {
        id: 'py-cs-try-except',
        title: '异常处理的完整结构',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'try / except',
            kind: 'neutral',
            language: 'python',
            code: code`
              class AmountError(ValueError):
                  """业务异常：继承合适的内置异常，方便调用方按类型捕获。"""

              def parse_amount(text: str) -> float:
                  try:
                      value = float(text)
                  except ValueError as exc:               # 只捕获预期的异常类型
                      raise AmountError(f"金额格式不正确: {text!r}") from exc   # 保留原始异常链
                  else:
                      return value                        # try 中没有异常时执行
                  finally:
                      print("解析结束")                    # 无论是否出错都会执行，适合释放资源
            `,
          },
        ],
        tags: ['异常', 'try', 'raise from'],
        priority: 'core',
        relatedLessonIds: ['py-exceptions'],
      },
    ],
  },
  {
    id: 'py-cs-pandas',
    subjectId: 'python',
    order: 7,
    title: 'pandas',
    description: '读取与查看数据、选择与筛选、分组聚合、合并与透视的高频写法。',
    entries: [
      {
        id: 'py-cs-pandas-inspect',
        title: '读取与查看数据',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '查看',
            kind: 'neutral',
            language: 'python',
            code: code`
              import pandas as pd

              df = pd.read_csv("orders.csv", parse_dates=["order_date"])
              df.head()                     # 前 5 行
              df.info()                     # 列名、类型与非空数量
              df.describe()                 # 数值列的统计摘要
              df.shape                      # (行数, 列数)
              df["city"].value_counts()     # 各取值出现的次数
              df.isna().sum()               # 每列缺失值数量
            `,
          },
        ],
        tags: ['read_csv', 'info', 'describe'],
        priority: 'core',
        relatedLessonIds: ['py-pandas-basics'],
      },
      {
        id: 'py-cs-pandas-select',
        title: '选择、筛选与排序',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '筛选',
            kind: 'neutral',
            language: 'python',
            code: code`
              df[["id", "amount"]]                                   # 选择多列
              df.loc[df["status"] == "paid", ["id", "amount"]]       # 按条件选行、按名称选列
              df.iloc[0:3]                                           # 按位置选前三行
              df[(df["city"] == "上海") & (df["amount"] >= 100)]     # 多个条件用 & 与 |，每个条件加括号
              df[df["city"].isin(["北京", "上海"])]                  # 相当于 SQL 的 IN
              df.query("status == 'paid' and amount >= 100")         # 用字符串表达条件
              df.sort_values(["city", "amount"], ascending=[True, False])
              df.assign(amount_k=df["amount"] / 1000)                # 新增列，返回新的 DataFrame
            `,
          },
        ],
        tags: ['loc', 'iloc', 'query'],
        priority: 'core',
        relatedLessonIds: ['py-pandas-basics'],
      },
      {
        id: 'py-cs-pandas-groupby',
        title: '清洗与分组聚合',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '清洗与聚合',
            kind: 'neutral',
            language: 'python',
            code: code`
              clean = (
                  df.drop_duplicates(subset=["id"])
                    .dropna(subset=["amount"])
                    .assign(city=lambda d: d["city"].str.strip())
              )

              summary = (
                  clean[clean["status"] == "paid"]
                  .groupby("city", as_index=False)
                  .agg(order_count=("id", "count"), total=("amount", "sum"), avg=("amount", "mean"))
                  .sort_values("total", ascending=False)
              )
            `,
            explanation: 'agg 的“新列名=(原列, 聚合函数)”写法叫命名聚合，结果列名清晰，不会出现多级列索引。',
          },
        ],
        tags: ['groupby', 'agg', '清洗'],
        priority: 'core',
        relatedLessonIds: ['py-pandas-cleaning'],
      },
      {
        id: 'py-cs-pandas-merge',
        title: '合并、拼接与透视',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'merge / pivot',
            kind: 'neutral',
            language: 'python',
            code: code`
              merged = orders.merge(
                  customers,
                  left_on="customer_id",
                  right_on="id",
                  how="left",                       # 相当于 SQL 的 LEFT JOIN
                  suffixes=("", "_customer"),
                  validate="many_to_one",           # 右表键不唯一时直接报错，防止行数放大
              )
              all_months = pd.concat([df_oct, df_nov], ignore_index=True)   # 上下拼接
              pivot = df.pivot_table(index="city", columns="status", values="amount",
                                     aggfunc="sum", fill_value=0)          # 行转列
            `,
          },
        ],
        tags: ['merge', 'concat', 'pivot_table'],
        priority: 'ecosystem',
        relatedLessonIds: ['py-pandas-merge-pivot'],
      },
    ],
  },
  {
    id: 'py-cs-http',
    subjectId: 'python',
    order: 8,
    title: 'HTTP 请求',
    description: 'requests 的标准写法，以及 httpx 的并发请求。',
    entries: [
      {
        id: 'py-cs-requests',
        title: 'requests 标准写法',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'requests',
            kind: 'neutral',
            language: 'python',
            code: code`
              import requests

              resp = requests.get(
                  "https://api.open-meteo.com/v1/forecast",
                  params={"latitude": 31.23, "longitude": 121.47, "current": "temperature_2m"},
                  timeout=10,                         # 一定要设置超时，否则可能永远等待
              )
              resp.raise_for_status()                 # 4xx / 5xx 时抛出 HTTPError
              data = resp.json()

              with requests.Session() as session:     # 复用连接、统一设置请求头
                  session.headers["User-Agent"] = "codeatlas-demo/1.0"
                  r = session.post("https://httpbin.org/post", json={"name": "张三"}, timeout=10)
            `,
          },
        ],
        tags: ['requests', 'timeout'],
        priority: 'core',
        relatedLessonIds: ['py-requests-api'],
      },
      {
        id: 'py-cs-httpx-async',
        title: 'httpx 并发请求',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'httpx',
            kind: 'neutral',
            language: 'python',
            code: code`
              import asyncio

              import httpx

              async def fetch_status(urls: list[str]) -> list[int]:
                  async with httpx.AsyncClient(timeout=10, follow_redirects=True) as client:
                      responses = await asyncio.gather(*(client.get(url) for url in urls))
                  return [r.status_code for r in responses]

              print(asyncio.run(fetch_status(["https://www.python.org/", "https://docs.python.org/3/"])))
            `,
            explanation: 'httpx 默认不跟随重定向，需要时显式传入 follow_redirects=True。',
          },
        ],
        tags: ['httpx', 'asyncio'],
        priority: 'ecosystem',
        relatedLessonIds: ['py-httpx', 'py-asyncio'],
      },
    ],
  },
  {
    id: 'py-cs-engineering',
    subjectId: 'python',
    order: 9,
    title: '工程化',
    description: '测试、代码检查、日志与配置读取的常用命令和写法。',
    entries: [
      {
        id: 'py-cs-pytest',
        title: 'pytest 常用命令',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'pytest',
            kind: 'neutral',
            language: 'bash',
            code: code`
              uv run pytest                                    # 运行全部测试
              uv run pytest tests/test_orders.py::test_total   # 只运行一个用例
              uv run pytest -k "total and not slow"            # 按名称表达式筛选
              uv run pytest -x                                 # 遇到第一个失败就停止
              uv run pytest --lf                               # 只重跑上次失败的用例
              uv run pytest --cov=src                          # 覆盖率（需先 uv add --dev pytest-cov）
            `,
          },
        ],
        tags: ['pytest'],
        priority: 'ecosystem',
        relatedLessonIds: ['py-pytest'],
      },
      {
        id: 'py-cs-ruff',
        title: 'Ruff 检查与格式化',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'ruff',
            kind: 'neutral',
            language: 'bash',
            code: code`
              uv run ruff check .            # 代码检查
              uv run ruff check . --fix      # 自动修复可以安全修复的问题
              uv run ruff format .           # 格式化
              uv run ruff format --check .   # 只检查格式不修改，适合在 CI 中使用
            `,
          },
        ],
        tags: ['ruff', 'lint'],
        priority: 'ecosystem',
        relatedLessonIds: ['py-ruff'],
      },
      {
        id: 'py-cs-logging',
        title: 'logging 基本配置',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'logging',
            kind: 'neutral',
            language: 'python',
            code: code`
              import logging

              logging.basicConfig(
                  level=logging.INFO,
                  format="%(asctime)s %(levelname)s %(name)s: %(message)s",
              )
              logger = logging.getLogger(__name__)

              logger.info("导入完成：%d 行", 128)    # 用 % 占位符传参，级别不够时不会格式化字符串
              try:
                  1 / 0
              except ZeroDivisionError:
                  logger.exception("计算失败")        # 自动附带完整的 traceback
            `,
          },
        ],
        tags: ['logging'],
        priority: 'advanced',
        relatedLessonIds: ['py-logging'],
      },
      {
        id: 'py-cs-dotenv',
        title: '从 .env 读取配置',
        layout: 'tabs',
        variants: [
          {
            id: 'env-file',
            label: '.env',
            kind: 'neutral',
            language: 'dotenv',
            filename: '.env',
            code: code`
              # 本地开发配置，加入 .gitignore，不要提交到仓库
              API_KEY=dev-only-key
              DEBUG=true
            `,
          },
          {
            id: 'settings',
            label: 'settings.py',
            kind: 'neutral',
            language: 'python',
            filename: 'settings.py',
            code: code`
              import os

              from dotenv import load_dotenv

              load_dotenv()                                          # 读取 .env；已存在的环境变量不会被覆盖
              API_KEY = os.environ["API_KEY"]                        # 必填项：缺失时立即报 KeyError
              DEBUG = os.getenv("DEBUG", "false").lower() == "true"  # 选填项：给出默认值
            `,
          },
        ],
        tags: ['dotenv', '环境变量'],
        priority: 'advanced',
        relatedLessonIds: ['py-env-secrets'],
      },
    ],
  },
];

import { code, type ILesson } from '@/types';

export const advancedLessons: ILesson[] = [
  {
    id: 'py-generators',
    slug: 'generators',
    subjectId: 'python',
    moduleId: 'py-mod-advanced',
    order: 1,
    title: '迭代器与生成器',
    summary: '理解可迭代对象与迭代器协议，用 yield 写出按需产出数据的生成器，让处理大文件时的内存占用保持恒定。',
    keyTakeaway: '生成器把“一次性算完全部结果”变成“要一个算一个”：数据量越大，越应该用生成器表达式或 yield 代替列表。',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    priority: 'advanced',
    tags: ['迭代器', '生成器', 'yield', '惰性求值'],
    prerequisites: ['py-comprehensions', 'py-functions'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-gen-yield',
        title: '生成器函数的执行时机',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'countdown.py',
            kind: 'neutral',
            language: 'python',
            filename: 'countdown.py',
            code: code`
              def countdown(n):
                  print("开始倒计时")
                  while n > 0:
                      yield n
                      n -= 1
                  print("结束")

              gen = countdown(3)   # 只创建生成器对象，函数体一行都还没执行
              print(next(gen))     # 执行到第一个 yield 暂停
              print(list(gen))     # 从暂停处继续，直到函数结束
            `,
            highlightLines: [4, 8],
            explanation: '“开始倒计时”在第一次 next() 时才打印；list(gen) 取走剩余的 2 和 1 后函数结束，所以“结束”出现在列表之前。',
            preset: { status: 'success', stdout: '开始倒计时\n3\n结束\n[2, 1]\n' },
          },
        ],
        tags: ['yield', 'next'],
      },
      {
        id: 'py-gen-memory',
        title: '对 100 万个数求平方和',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '列表推导式',
            kind: 'bad',
            language: 'python',
            code: code`
              # 先在内存中构造包含 100 万个元素的完整列表，再求和
              squares = [n * n for n in range(1_000_000)]
              print(sum(squares))
            `,
            explanation: '结果正确，但列表要同时保存 100 万个整数对象，仅指针数组就要约 8 MB；数据再大就可能耗尽内存。',
            preset: { status: 'success', stdout: '333332833333500000\n' },
          },
          {
            id: 'good',
            label: '生成器表达式',
            kind: 'good',
            language: 'python',
            code: code`
              # 生成器表达式：每次只产出一个值，内存占用与数据量无关
              total = sum(n * n for n in range(1_000_000))
              print(total)
            `,
            explanation: '把方括号换成圆括号就是生成器表达式；作为函数唯一参数时还可以省略外层括号。',
            preset: { status: 'success', stdout: '333332833333500000\n' },
          },
        ],
        tags: ['生成器表达式', '内存'],
      },
      {
        id: 'py-gen-log-filter',
        title: '逐行过滤超大日志文件',
        description: '文件对象本身就是迭代器，配合生成器可以构造“读取、过滤、处理”的流水线。',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'scan_log.py',
            kind: 'neutral',
            language: 'python',
            filename: 'scan_log.py',
            code: code`
              from pathlib import Path

              def error_lines(path: Path):
                  """逐行读取日志，只产出包含 ERROR 的行。文件再大，内存里也只有当前一行。"""
                  with path.open(encoding="utf-8") as f:
                      for line in f:
                          if "ERROR" in line:
                              yield line.rstrip("\n")

              for line in error_lines(Path("app.log")):
                  print(line)
            `,
          },
        ],
        tags: ['文件', '流水线'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-generators', focus: '完整观看' },
      { resourceId: 'res-py-video-heima-advanced', focus: '迭代器与生成器章节' },
    ],
    references: [{ resourceId: 'res-py-docs-zh', focus: '教程 9.8–9.10 节：迭代器、生成器与生成器表达式' }],
    caseIds: [],
    pitfalls: [
      {
        title: '生成器只能遍历一次',
        description: '生成器耗尽后再次遍历不会报错，而是什么都得不到，常导致第二次统计的结果为空。',
        fix: '需要多次遍历时先转换为列表保存，或重新调用生成器函数创建新的生成器对象。',
      },
      {
        title: '以为调用生成器函数会立即执行函数体',
        description: '调用 countdown(3) 只返回生成器对象，函数体里的参数检查要等到第一次 next() 或 for 循环开始才会执行。',
        fix: '需要立即生效的参数校验放进一个普通函数里先执行，再由它返回内部生成器。',
      },
    ],
    checklist: [
      { id: 'iter-protocol', text: '能说明可迭代对象、迭代器与生成器三者的关系' },
      { id: 'when-generator', text: '能判断何时用生成器表达式替代列表推导式' },
    ],
  },
  {
    id: 'py-decorators',
    slug: 'decorators',
    subjectId: 'python',
    moduleId: 'py-mod-advanced',
    order: 2,
    title: '装饰器：在不修改函数的前提下增强函数',
    summary: '理解函数是一等对象与闭包，写出带 functools.wraps 的计时装饰器，并看懂框架中 @app.get 这类写法。',
    keyTakeaway:
      '装饰器就是“接收函数、返回新函数”的函数，@decorator 只是 func = decorator(func) 的语法糖；编写装饰器时务必加上 functools.wraps。',
    difficulty: 'intermediate',
    estimatedMinutes: 45,
    priority: 'advanced',
    tags: ['装饰器', '闭包', 'functools.wraps', '高阶函数'],
    prerequisites: ['py-scope-closure'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-decorator-timer',
        title: '计时装饰器',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'timer.py',
            kind: 'neutral',
            language: 'python',
            filename: 'timer.py',
            code: code`
              import functools
              import time

              def timer(func):
                  @functools.wraps(func)
                  def wrapper(*args, **kwargs):
                      start = time.perf_counter()
                      result = func(*args, **kwargs)
                      elapsed = time.perf_counter() - start
                      print(f"{func.__name__} 耗时 {elapsed:.2f}s")
                      return result
                  return wrapper

              @timer
              def build_report(rows):
                  time.sleep(0.2)  # 模拟耗时的数据处理
                  return f"共 {rows} 行"

              print(build_report(1200))
              print(build_report.__name__)
            `,
            highlightLines: [5, 11, 14],
            explanation: '@timer 等价于 build_report = timer(build_report)；wrapper 用 *args 与 **kwargs 原样转发参数，最后必须 return result。',
            preset: { status: 'success', stdout: 'build_report 耗时 0.20s\n共 1200 行\nbuild_report\n' },
          },
        ],
        tags: ['装饰器', '计时'],
      },
      {
        id: 'py-decorator-wraps',
        title: '是否使用 functools.wraps',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '不加 wraps',
            kind: 'bad',
            language: 'python',
            code: code`
              def log_call(func):
                  def wrapper(*args, **kwargs):
                      print(f"调用 {func.__name__}")
                      return func(*args, **kwargs)
                  return wrapper

              @log_call
              def add(a, b):
                  """返回两数之和"""
                  return a + b

              print(add(2, 3))
              print(add.__name__, add.__doc__)
            `,
            explanation: '被装饰后 add 实际上是 wrapper：函数名、文档字符串和签名全部丢失，日志与调试信息都会出错。',
            preset: { status: 'success', stdout: '调用 add\n5\nwrapper None\n' },
          },
          {
            id: 'good',
            label: '加上 wraps',
            kind: 'good',
            language: 'python',
            code: code`
              import functools

              def log_call(func):
                  @functools.wraps(func)
                  def wrapper(*args, **kwargs):
                      print(f"调用 {func.__name__}")
                      return func(*args, **kwargs)
                  return wrapper

              @log_call
              def add(a, b):
                  """返回两数之和"""
                  return a + b

              print(add(2, 3))
              print(add.__name__, add.__doc__)
            `,
            explanation: 'functools.wraps 把原函数的 __name__、__doc__、__wrapped__ 等属性复制到 wrapper 上。',
            preset: { status: 'success', stdout: '调用 add\n5\nadd 返回两数之和\n' },
          },
        ],
        tags: ['functools.wraps', '元信息'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-decorators', focus: '完整观看' },
      { resourceId: 'res-py-video-heima-advanced', focus: '闭包与装饰器章节' },
    ],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '术语表 decorator 条目与 functools.wraps 文档' },
      { resourceId: 'res-realpython', focus: '在站内搜索 Primer on Python Decorators 专题' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: 'wrapper 忘记返回被装饰函数的结果',
        description: 'wrapper 里调用了 func(*args, **kwargs) 却没有 return，被装饰函数的返回值全部变成 None。',
        fix: '固定写法：result = func(*args, **kwargs)，处理完附加逻辑后 return result。',
      },
      {
        title: '丢失函数元信息',
        description: '不加 functools.wraps 时 __name__ 与 __doc__ 都变成 wrapper 的，依赖函数签名的框架（如 FastAPI 的依赖注入）也可能工作异常。',
        fix: '所有装饰器的内层函数都加上 @functools.wraps(func)。',
      },
    ],
    checklist: [
      { id: 'desugar', text: '能把 @decorator 写法改写为 func = decorator(func)' },
      { id: 'write-timer', text: '能独立写出保留函数元信息的计时装饰器' },
    ],
  },
  {
    id: 'py-context-managers',
    slug: 'context-managers',
    subjectId: 'python',
    moduleId: 'py-mod-advanced',
    order: 3,
    title: '上下文管理器：with 语句背后的协议',
    summary: 'with 语句保证“进入时准备、离开时清理”一定成对发生；用 __enter__ / __exit__ 或 contextlib.contextmanager 编写自己的上下文管理器。',
    keyTakeaway:
      '凡是“获取资源后必须释放”的场景（文件、锁、数据库连接、临时状态）都应该用 with 管理；自己写的 __exit__ 默认返回 False，不要随手吞掉异常。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'advanced',
    tags: ['with', '上下文管理器', '__enter__', '__exit__', 'contextlib'],
    prerequisites: ['py-exceptions', 'py-generators'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-ctx-transaction',
        title: '出错时自动回滚的“事务”',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'transaction.py',
            kind: 'neutral',
            language: 'python',
            filename: 'transaction.py',
            code: code`
              class Transaction:
                  """进入时保存快照，出错时把账户恢复到快照状态。"""

                  def __init__(self, account):
                      self.account = account

                  def __enter__(self):
                      self.snapshot = dict(self.account)
                      return self.account

                  def __exit__(self, exc_type, exc, tb):
                      if exc_type is not None:
                          self.account.clear()
                          self.account.update(self.snapshot)
                          print("已回滚：", exc)
                      return False          # 不吞掉异常，让调用方知道操作失败了

              account = {"balance": 100}
              try:
                  with Transaction(account) as acc:
                      acc["balance"] -= 30
                      if acc["balance"] < 80:
                          raise ValueError("单笔扣款超过限额")
              except ValueError:
                  pass
              print(account)
            `,
            highlightLines: [7, 11, 16],
            explanation:
              '__enter__ 的返回值绑定到 as 后的变量；无论 with 块正常结束还是抛出异常，__exit__ 都会被调用，并通过三个参数拿到异常信息。',
            preset: { status: 'success', stdout: "已回滚： 单笔扣款超过限额\n{'balance': 100}\n" },
          },
        ],
        tags: ['__enter__', '__exit__'],
      },
      {
        id: 'py-ctx-contextlib',
        title: 'contextlib 的两个常用工具',
        layout: 'tabs',
        variants: [
          {
            id: 'contextmanager',
            label: '@contextmanager',
            kind: 'neutral',
            language: 'python',
            filename: 'html_tag.py',
            code: code`
              from contextlib import contextmanager

              @contextmanager
              def tag(name):
                  print(f"<{name}>")
                  try:
                      yield                 # with 块在这里执行
                  finally:
                      print(f"</{name}>")   # 即使 with 块出错也会执行

              with tag("ul"):
                  with tag("li"):
                      print("第一项")
            `,
            explanation: 'yield 之前的代码相当于 __enter__，之后的代码相当于 __exit__；清理逻辑必须放进 finally，否则 with 块抛出异常时不会执行。',
            preset: { status: 'success', stdout: '<ul>\n<li>\n第一项\n</li>\n</ul>\n' },
          },
          {
            id: 'suppress',
            label: 'suppress',
            kind: 'neutral',
            language: 'python',
            filename: 'cleanup.py',
            code: code`
              from contextlib import suppress
              from pathlib import Path

              with suppress(FileNotFoundError):
                  Path("build.lock").unlink()     # 文件不存在也没关系
              print("清理完成")
            `,
            explanation: '明确表达“这个异常在这里是预期的，可以忽略”，比写一个空的 except 块更清楚。Path.unlink(missing_ok=True) 也能达到同样效果。',
            preset: { status: 'success', stdout: '清理完成\n' },
          },
        ],
        tags: ['contextmanager', 'suppress'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-corey-context-managers', focus: '完整观看' }],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '标准库 contextlib 模块文档与语言参考「with 语句」' },
      { resourceId: 'res-realpython', focus: '在站内搜索 Context Managers and the with Statement 专题' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '@contextmanager 中 yield 没有放在 try 里',
        description: 'with 块抛出异常时，异常会在 yield 处重新抛出，yield 之后的清理代码被跳过，锁没有释放、临时文件没有删除。',
        fix: '固定写法：try: yield ... finally: 清理代码。',
      },
      {
        title: '__exit__ 返回 True 吞掉了所有异常',
        description: '__exit__ 返回真值表示“异常已处理”，with 块里的任何错误（包括程序 bug）都会被静默忽略。',
        fix: '默认返回 False 或 None；只在明确需要抑制某类异常时判断 exc_type 后再返回 True。',
      },
    ],
    checklist: [
      { id: 'protocol', text: '能说明 __enter__ 与 __exit__ 的调用时机和参数' },
      { id: 'contextmanager', text: '能用 @contextmanager 写出带 finally 清理的上下文管理器' },
    ],
  },
  {
    id: 'py-typing',
    slug: 'typing',
    subjectId: 'python',
    moduleId: 'py-mod-advanced',
    order: 4,
    title: '类型标注与静态检查',
    summary: '为函数参数、返回值与数据结构写上类型标注，用 mypy 等工具在运行前发现类型错误；理解 X | None、泛型容器、TypedDict 与 Protocol。',
    keyTakeaway:
      '类型标注在运行时不做任何检查，它的价值来自静态检查器与编辑器：返回值可能为 None 时一定写成 X | None，迫使调用方先判断再使用。',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    priority: 'advanced',
    tags: ['类型标注', 'type hints', 'mypy', 'Optional', 'Protocol'],
    prerequisites: ['py-dataclasses'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-typing-basics',
        title: '为函数与数据结构标注类型',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'orders.py',
            kind: 'neutral',
            language: 'python',
            filename: 'orders.py',
            code: code`
              from dataclasses import dataclass

              @dataclass
              class Order:
                  order_id: str
                  amount: float
                  coupon: str | None = None

              def total_amount(orders: list[Order], *, min_amount: float = 0) -> float:
                  return sum(o.amount for o in orders if o.amount >= min_amount)

              def coupon_codes(orders: list[Order]) -> dict[str, str]:
                  return {o.order_id: o.coupon for o in orders if o.coupon is not None}

              orders = [Order("A1", 59.9), Order("A2", 128.0, coupon="NEW10")]
              print(total_amount(orders, min_amount=100))
              print(coupon_codes(orders))
            `,
            highlightLines: [7, 9, 12],
            explanation:
              'list[Order]、dict[str, str] 是内置容器的泛型写法（Python 3.9+）；str | None 表示“字符串或 None”（Python 3.10+），等价于旧写法 Optional[str]。',
            preset: { status: 'success', stdout: "128.0\n{'A2': 'NEW10'}\n" },
          },
        ],
        tags: ['泛型', 'X | None'],
      },
      {
        id: 'py-typing-optional',
        title: '返回值可能为 None',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '直接使用',
            kind: 'bad',
            language: 'python',
            filename: 'find_user.py',
            code: code`
              def find_user(users: dict[int, str], user_id: int) -> str | None:
                  return users.get(user_id)

              name = find_user({1: "ada"}, 2)
              print(name.upper())
            `,
            explanation:
              '运行到这一行才崩溃。而 mypy 在运行前就会报告：Item "None" of "str | None" has no attribute "upper"，提醒你漏掉了“找不到用户”的分支。',
            preset: {
              status: 'error',
              stderr: code`
                Traceback (most recent call last):
                  File "find_user.py", line 5, in <module>
                    print(name.upper())
                          ^^^^^^^^^^
                AttributeError: 'NoneType' object has no attribute 'upper'
              `,
            },
          },
          {
            id: 'good',
            label: '先收窄类型',
            kind: 'good',
            language: 'python',
            filename: 'find_user.py',
            code: code`
              def find_user(users: dict[int, str], user_id: int) -> str | None:
                  return users.get(user_id)

              name = find_user({1: "ada"}, 2)
              if name is None:
                  print("用户不存在")
              else:
                  print(name.upper())   # 检查器知道这里 name 一定是 str
            `,
            explanation: 'if name is None 之后，类型检查器会把 else 分支中的 name 收窄为 str，补全与检查都能正常工作。',
            preset: { status: 'success', stdout: '用户不存在\n' },
          },
        ],
        tags: ['None', '类型收窄', 'mypy'],
      },
      {
        id: 'py-typing-protocol',
        title: '用 Protocol 描述“长得像”的类型',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'notify.py',
            kind: 'neutral',
            language: 'python',
            filename: 'notify.py',
            code: code`
              from typing import Protocol

              class Notifier(Protocol):
                  def send(self, to: str, message: str) -> bool: ...

              class EmailNotifier:                   # 没有继承 Notifier
                  def send(self, to: str, message: str) -> bool:
                      print(f"邮件 -> {to}: {message}")
                      return True

              class SmsNotifier:
                  def send(self, to: str, message: str) -> bool:
                      print(f"短信 -> {to}: {message}")
                      return True

              def broadcast(notifiers: list[Notifier], to: str, message: str) -> int:
                  return sum(n.send(to, message) for n in notifiers)

              print(broadcast([EmailNotifier(), SmsNotifier()], "ada", "订单已发货"))
            `,
            explanation:
              'Protocol 描述“有 send 方法的对象”，任何结构匹配的类都满足它，不需要继承，适合为第三方类或测试替身声明接口。sum 对布尔值求和得到成功发送的数量。',
            preset: { status: 'success', stdout: '邮件 -> ada: 订单已发货\n短信 -> ada: 订单已发货\n2\n' },
          },
        ],
        tags: ['Protocol', '结构化类型'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-arjan-typing', focus: '完整观看' }],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '标准库 typing 模块文档' },
      { resourceId: 'res-mypy-docs', focus: 'Getting started 与 Type hints cheat sheet' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '以为标注了类型就会在运行时检查',
        description: 'total_amount("abc") 不会因为参数标注为 list[Order] 而立刻报错，错误会在更深的地方以奇怪的形式出现。',
        fix: '在开发流程中运行 mypy 或 pyright；对外部输入（接口请求、配置文件）使用 Pydantic 做运行时校验。',
      },
      {
        title: '滥用 Any 让检查形同虚设',
        description: '遇到报错就把类型写成 Any，检查器从此对这个值不再做任何检查，错误会沿着调用链扩散。',
        fix: '优先写出具体类型；确实无法确定时使用 object 并在使用前用 isinstance 收窄。',
      },
    ],
    checklist: [
      { id: 'annotate', text: '能为函数参数、返回值与容器写出正确的类型标注' },
      { id: 'optional', text: '能正确标注并处理可能为 None 的返回值' },
      { id: 'run-mypy', text: '能在项目中运行 mypy 并读懂常见报错' },
    ],
  },
  {
    id: 'py-asyncio',
    slug: 'asyncio',
    subjectId: 'python',
    moduleId: 'py-mod-advanced',
    order: 5,
    title: '异步编程：asyncio 与协程',
    summary: '用 async def 定义协程、await 等待 I/O，用 asyncio.gather 与 TaskGroup 并发执行多个任务，用 timeout 控制等待时间。',
    keyTakeaway:
      'asyncio 让单线程在等待网络与磁盘时切换去做别的事，只对 I/O 密集任务有效；协程里不能调用会阻塞的同步函数（如 time.sleep、requests.get）。',
    difficulty: 'advanced',
    estimatedMinutes: 50,
    priority: 'advanced',
    tags: ['asyncio', '协程', 'async', 'await', '并发'],
    prerequisites: ['py-generators', 'py-exceptions'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-asyncio-gather',
        title: '并发等待三个“网络请求”',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'gather.py',
            kind: 'neutral',
            language: 'python',
            filename: 'gather.py',
            code: code`
              import asyncio

              async def fetch(name, delay):
                  await asyncio.sleep(delay)      # 模拟网络等待，期间事件循环可以运行其他任务
                  return f"{name} 完成"

              async def main():
                  results = await asyncio.gather(
                      fetch("订单", 0.3),
                      fetch("库存", 0.1),
                      fetch("用户", 0.2),
                  )
                  print(results)

              asyncio.run(main())
            `,
            highlightLines: [4, 8],
            explanation:
              '三个等待同时进行，总耗时约 0.3 秒而不是 0.6 秒；尽管“库存”最先完成，gather 返回的结果仍按传入顺序排列。',
            preset: { status: 'success', stdout: "['订单 完成', '库存 完成', '用户 完成']\n" },
          },
        ],
        tags: ['gather', 'await'],
      },
      {
        id: 'py-asyncio-blocking',
        title: '在协程中等待',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: 'time.sleep',
            kind: 'bad',
            language: 'python',
            code: code`
              import asyncio
              import time

              async def fetch(name):
                  time.sleep(1)          # 同步阻塞：整个事件循环被卡住
                  return name

              async def main():
                  print(await asyncio.gather(fetch("A"), fetch("B"), fetch("C")))

              asyncio.run(main())
            `,
            explanation: '结果同样是 [\'A\', \'B\', \'C\']，但耗时约 3 秒：time.sleep 阻塞了唯一的线程，三个协程只能排队执行，异步写法失去了意义。',
          },
          {
            id: 'good',
            label: 'await asyncio.sleep / to_thread',
            kind: 'good',
            language: 'python',
            code: code`
              import asyncio
              import time

              def legacy_report(name):
                  time.sleep(1)          # 无法修改的同步函数
                  return name

              async def fetch(name):
                  await asyncio.sleep(1)                          # 异步等待
                  return await asyncio.to_thread(legacy_report, name)  # 同步函数放到线程中执行

              async def main():
                  print(await asyncio.gather(fetch("A"), fetch("B"), fetch("C")))

              asyncio.run(main())
            `,
            explanation: '异步代码中的等待都要使用可 await 的版本；必须调用阻塞函数时，用 asyncio.to_thread 交给线程池，总耗时约 2 秒。',
          },
        ],
        tags: ['阻塞', 'to_thread'],
      },
      {
        id: 'py-asyncio-taskgroup',
        title: 'TaskGroup 与超时控制',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'taskgroup.py',
            kind: 'neutral',
            language: 'python',
            filename: 'taskgroup.py',
            code: code`
              import asyncio

              async def job(n):
                  await asyncio.sleep(n / 10)
                  return n * n

              async def main():
                  async with asyncio.TaskGroup() as tg:
                      tasks = [tg.create_task(job(n)) for n in range(1, 4)]
                  print([t.result() for t in tasks])

                  try:
                      async with asyncio.timeout(0.05):
                          await job(5)
                  except TimeoutError:
                      print("超时，任务已取消")

              asyncio.run(main())
            `,
            explanation:
              'TaskGroup（Python 3.11+）在离开 async with 时等待所有任务完成；任一任务出错，其余任务会被自动取消。asyncio.timeout 超时后取消内部任务并抛出 TimeoutError。',
            preset: { status: 'success', stdout: '[1, 4, 9]\n超时，任务已取消\n' },
          },
        ],
        tags: ['TaskGroup', 'timeout'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-arjan-asyncio', focus: '完整观看' },
      { resourceId: 'res-py-video-heima-advanced', focus: '多任务与协程章节' },
    ],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '标准库 asyncio › 协程与任务' },
      { resourceId: 'res-realpython', focus: '在站内搜索 Async IO in Python 专题' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '调用协程函数却忘了 await',
        description: 'result = fetch("订单") 只得到一个协程对象，函数体根本没有执行，并在程序结束时出现 RuntimeWarning: coroutine was never awaited。',
        fix: '调用协程一定写 await fetch(...)，或者用 asyncio.create_task / TaskGroup 把它安排为任务。',
      },
      {
        title: '在协程中使用同步阻塞的库',
        description: '在 async def 中调用 requests.get、time.sleep 或同步数据库驱动，整个事件循环在等待期间完全停止。',
        fix: '换用异步库（httpx.AsyncClient、asyncpg 等），或用 asyncio.to_thread 把同步调用放到线程中执行。',
      },
    ],
    checklist: [
      { id: 'coroutine', text: '能说明协程、任务与事件循环之间的关系' },
      { id: 'gather-taskgroup', text: '能用 gather 或 TaskGroup 并发执行多个协程' },
      { id: 'no-blocking', text: '能识别并避免协程中的阻塞调用' },
    ],
  },
  {
    id: 'py-memory-gil',
    slug: 'memory-gil',
    subjectId: 'python',
    moduleId: 'py-mod-advanced',
    order: 6,
    title: '内存管理、垃圾回收与 GIL',
    summary: 'CPython 以引用计数为主、分代垃圾回收处理循环引用；GIL 让同一时刻只有一个线程执行 Python 字节码，决定了多线程与多进程的适用场景。',
    keyTakeaway:
      'I/O 密集任务用线程或 asyncio，CPU 密集任务用多进程（或 NumPy 等在 C 层释放 GIL 的库）；Python 3.13 起提供实验性的自由线程构建，3.14 起成为官方支持的可选构建。',
    difficulty: 'advanced',
    estimatedMinutes: 45,
    priority: 'advanced',
    tags: ['GIL', '引用计数', '垃圾回收', '多线程', '多进程'],
    prerequisites: ['py-mutability-copy', 'py-asyncio'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-gc-cycle',
        title: '循环引用需要垃圾回收器出场',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'cycle.py',
            kind: 'neutral',
            language: 'python',
            filename: 'cycle.py',
            code: code`
              import gc
              import weakref

              class Node:
                  def __init__(self):
                      self.peer = None

              a, b = Node(), Node()
              a.peer, b.peer = b, a          # 互相引用，形成循环
              probe = weakref.ref(a)          # 弱引用不增加引用计数，用来观察对象是否存活

              del a, b
              print(probe() is None)          # 引用计数无法归零，对象仍然存活
              gc.collect()
              print(probe() is None)          # 循环垃圾回收器清理了这对对象
            `,
            highlightLines: [9, 14],
            explanation:
              '没有循环引用的对象在最后一个引用消失时立即释放；互相引用的对象引用计数永远不为 0，只能等分代垃圾回收器周期性地检测并清理。',
            preset: { status: 'success', stdout: 'False\nTrue\n' },
          },
        ],
        tags: ['引用计数', 'gc', 'weakref'],
      },
      {
        id: 'py-gil-cpu-bound',
        title: 'CPU 密集任务：线程还是进程',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '线程池',
            kind: 'bad',
            language: 'python',
            filename: 'primes_threads.py',
            code: code`
              from concurrent.futures import ThreadPoolExecutor

              def count_primes(limit):
                  return sum(all(n % d for d in range(2, int(n ** 0.5) + 1)) for n in range(2, limit))

              with ThreadPoolExecutor(max_workers=4) as pool:
                  print(list(pool.map(count_primes, [20_000] * 4)))
            `,
            explanation: '结果正确，但在默认带 GIL 的解释器上，4 个线程轮流执行字节码，总耗时与串行计算 4 次几乎相同。',
            preset: { status: 'success', stdout: '[2262, 2262, 2262, 2262]\n' },
          },
          {
            id: 'good',
            label: '进程池',
            kind: 'good',
            language: 'python',
            filename: 'primes_processes.py',
            code: code`
              from concurrent.futures import ProcessPoolExecutor

              def count_primes(limit):
                  return sum(all(n % d for d in range(2, int(n ** 0.5) + 1)) for n in range(2, limit))

              if __name__ == "__main__":      # Windows / macOS 以 spawn 方式启动子进程，必须加这一行
                  with ProcessPoolExecutor(max_workers=4) as pool:
                      print(list(pool.map(count_primes, [20_000] * 4)))
            `,
            highlightLines: [6],
            explanation: '每个进程有自己的解释器和 GIL，可以真正利用多个 CPU 核心；代价是进程启动与参数传递（序列化）的开销，适合计算量大的任务。',
            preset: { status: 'success', stdout: '[2262, 2262, 2262, 2262]\n' },
          },
        ],
        tags: ['GIL', 'ProcessPoolExecutor'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-threading', focus: '完整观看' },
      { resourceId: 'res-py-video-corey-multiprocessing', focus: '完整观看' },
    ],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '标准库 gc、concurrent.futures 模块文档与术语表 GIL 条目' },
      { resourceId: 'res-realpython', focus: '在站内搜索 Python GIL 专题' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '用多线程加速纯 Python 计算',
        description: '把 CPU 密集的循环拆给多个线程，结果比单线程还慢：线程切换和争抢 GIL 都有额外开销。',
        fix: '纯计算任务改用 ProcessPoolExecutor，或者把计算交给 NumPy / pandas 等底层释放 GIL 的库。',
      },
      {
        title: '使用多进程时缺少 __main__ 保护',
        description: 'Windows 与 macOS 以 spawn 方式启动子进程，会重新导入主模块；没有 if __name__ == "__main__" 保护时，子进程会再次创建进程池并报 RuntimeError。',
        fix: '把创建进程池的代码全部放进 if __name__ == "__main__": 块中。',
      },
    ],
    checklist: [
      { id: 'refcount-gc', text: '能说明引用计数与分代垃圾回收各自负责什么' },
      { id: 'gil-choice', text: '能根据任务类型在线程、进程与 asyncio 之间做出选择' },
    ],
  },
];

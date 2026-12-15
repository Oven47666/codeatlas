## 异常是什么

程序运行中遇到无法继续的情况，例如除以零、打开不存在的文件、把 `"12a"` 转换成整数，Python 会创建一个:term[异常]{id=py-term-exception}对象，并把它“抛出”。异常沿着:term[函数]{id=py-term-function}调用链逐层向上传递：途中如果有代码捕获了它，程序按捕获处的逻辑继续运行；一直没有被捕获，程序就会终止，并打印一段 :term[Traceback]{id=py-term-traceback}（回溯信息）。

### 读懂 Traceback

```python
def average(values):
    return sum(values) / len(values)


def report(day_sales):
    return f"日均 {average(day_sales):.1f}"


print(report([]))
```

```text
Traceback (most recent call last):
  File "report.py", line 9, in <module>
    print(report([]))
          ~~~~~~^^^^
  File "report.py", line 6, in report
    return f"日均 {average(day_sales):.1f}"
                   ~~~~~~~^^^^^^^^^^^
  File "report.py", line 2, in average
    return sum(values) / len(values)
           ~~~~~~~~~~~~^~~~~~~~~~~~~
ZeroDivisionError: division by zero
```

实际输出中，`File` 后面是脚本的完整路径，这里简写为 `report.py`。

| 部分 | 含义 |
| --- | --- |
| `Traceback (most recent call last)` | 下面是调用链，**最近一次调用在最下面** |
| `File "...", line N, in 函数名` | 调用链中的一层：哪个文件、第几行、哪个函数 |
| `~~~^^^` 标记 | Python 3.11 起精确标出出错的表达式 |
| 最后一行 | 异常类型和说明 |

阅读顺序：**先看最后一行**，知道“出了什么错”；再从下往上找到第一个属于你自己代码的位置，知道“错在哪里”。上面的例子里，真正的问题不在第 2 行的除法，而在第 9 行传入了空列表，`average` 没有考虑这种情况。

### 常见的内置异常

| 异常 | 典型原因 | 例子 |
| --- | --- | --- |
| `ValueError` | 类型正确但值不合法 | `int("12a")` |
| `TypeError` | 类型不对 | `"总数：" + 3` |
| `KeyError` | 字典中没有这个键 | `config["port"]` |
| `IndexError` | 下标越界 | `[][0]` |
| `AttributeError` | 对象没有这个属性或方法，最常见的是对 `None` 调用方法 | `None.strip()` |
| `FileNotFoundError` | 文件或目录不存在 | `open("missing.txt")` |
| `ZeroDivisionError` | 除数为零 | `1 / 0` |
| `UnicodeDecodeError` | 用错误的编码读取文件 | 用 UTF-8 读取 GBK 编码的文件 |

把表里的八个例子逐个触发一遍，看看每种异常的类型名和说明文字到底长什么样。每个例子写成一个 `lambda`（列表与元组一课讲过的一行小函数），放进列表里，循环中逐个调用；`except Exception as error` 能接住所有常见异常，`type(error).__name__` 取出异常类型的名字：

```python
errors = [
    lambda: int("12a"),
    lambda: "总数：" + 3,
    lambda: {"host": "localhost"}["port"],
    lambda: [][0],
    lambda: None.strip(),
    lambda: open("missing.txt"),
    lambda: 1 / 0,
    lambda: "中文".encode("gbk").decode("utf-8"),
]
for make_error in errors:
    try:
        make_error()
    except Exception as error:
        print(type(error).__name__, "|", error)
```

```text
ValueError | invalid literal for int() with base 10: '12a'
TypeError | can only concatenate str (not "int") to str
KeyError | 'port'
IndexError | list index out of range
AttributeError | 'NoneType' object has no attribute 'strip'
FileNotFoundError | [Errno 2] No such file or directory: 'missing.txt'
ZeroDivisionError | division by zero
UnicodeDecodeError | 'utf-8' codec can't decode byte 0xd6 in position 0: invalid continuation byte
```

逐行翻译：`'12a'` 不是合法的十进制整数；字符串只能和字符串拼接；字典里没有键 `'port'`；空列表没有下标 0；`None` 这个值没有 `strip` 方法（通常是某个函数意外返回了 `None`）；找不到文件；除数为零；字节 `0xd6` 不是合法的 UTF-8（这串字节其实是 GBK 编码的“中”）。

`except Exception` 在这里只是为了一次演示八种异常。实际代码里应该写出具体的异常类型，原因见本节“常见坑”。

## try / except / else / finally

四个分支各自在什么时候执行：

| 情况 | `try` | `except` | `else` | `finally` |
| --- | --- | --- | --- | --- |
| 没有发生异常 | 全部执行 | 跳过 | 执行 | 执行 |
| 发生了被捕获的异常 | 执行到出错的那一行 | 执行匹配的分支 | 跳过 | 执行 |
| 发生了没有被捕获的异常 | 执行到出错的那一行 | 跳过 | 跳过 | 执行，之后异常继续向上抛出 |

“代码示例”区的 [else 与 finally 的执行时机](#snippet-py-try-else-finally) 演示了文件不存在时的执行顺序。实际写代码时记住三条：

1. `try` 中只放**可能抛出这个异常**的最少代码；
2. 成功之后才要做的事情放进 `else`，而不是继续堆在 `try` 里；
3. 无论成功失败都必须做的收尾（关闭连接、删除临时文件）放进 `finally`。文件、锁这类资源优先用 `with`，它在内部替你写好了 `finally`。

### 按类型分别处理

一个 `try` 可以跟多个 `except`，不同的异常用不同的方式处理。下面的函数读取 JSON 配置文件：文件不存在时使用默认配置，格式错误时报告具体的行号：

```python
import json
from pathlib import Path


def load_settings(path):
    try:
        text = Path(path).read_text(encoding="utf-8")
        settings = json.loads(text)
    except FileNotFoundError:
        print(f"{path} 不存在，使用默认设置")
        return {}
    except json.JSONDecodeError as error:
        raise ValueError(f"{path} 第 {error.lineno} 行格式错误：{error.msg}") from error
    else:
        print(f"已读取 {path}")
        return settings


Path("broken.json").write_text('{"port": 8080,}', encoding="utf-8")
Path("app.json").write_text('{"port": 8080}', encoding="utf-8")

print(load_settings("missing.json"))
print(load_settings("app.json"))
try:
    load_settings("broken.json")
except ValueError as error:
    print(error)
```

```text
missing.json 不存在，使用默认设置
{}
已读取 app.json
{'port': 8080}
broken.json 第 1 行格式错误：Illegal trailing comma before end of object
```

几个细节：

- `except 类型 as error` 把异常对象赋给 `error`，可以读取它的属性（这里的 `lineno`、`msg`）。
- 同样处理的几种异常可以写在一个元组里：`except (ValueError, TypeError):`，见下面的例子。
- Python 从上到下匹配 `except` 分支，**第一个匹配的分支执行后就不再看后面的分支**。子类必须写在父类前面：如果先写 `except OSError`，后面的 `except FileNotFoundError` 永远不会执行，因为 `FileNotFoundError` 是 `OSError` 的子类。

把任意输入转成金额时，文本不合法（`ValueError`）和传进来的是 `None`（`TypeError`）都应该返回 `None`，两种异常写进同一个元组即可：

```python
def to_amount(raw):
    try:
        return float(raw)
    except (ValueError, TypeError):
        return None

print(to_amount("12.5"), to_amount("十二"), to_amount(None))
```

```text
12.5 None None
```

## raise：主动报告错误

### 在函数入口检查参数

函数收到了无法处理的参数时，应该立即抛出异常，而不是返回一个“看起来正常”的值让错误流到下游：

```python
def apply_discount(price, rate):
    if not 0 < rate <= 1:
        raise ValueError(f"折扣率必须在 0 到 1 之间，收到 {rate!r}")
    return round(price * rate, 2)


print(apply_discount(199, 0.8))
try:
    apply_discount(199, 8)
except ValueError as error:
    print(error)
```

```text
159.2
折扣率必须在 0 到 1 之间，收到 8
```

错误信息里带上**实际收到的值**，排查时就不用再去猜“到底传进来了什么”。`{rate!r}` 使用 `repr` 格式，字符串会带上引号，`"8"` 和 `8` 一眼就能分清。

### 转换异常时保留原因

捕获一个底层异常、再抛出一个更容易理解的异常，是很常见的写法。区别在于原来的异常要不要保留：

| 写法 | Traceback 中显示 | 适用场景 |
| --- | --- | --- |
| 在 `except` 中直接 `raise 新异常(...)` | 两段 Traceback，中间是 “During handling of the above exception, another exception occurred” | 处理异常的过程中**意外地**又出错了 |
| `raise 新异常(...) from error` | 两段 Traceback，中间是 “The above exception was the direct cause of the following exception” | 有意把底层异常转换为业务异常，同时保留根本原因 |
| `raise 新异常(...) from None` | 只显示新异常 | 原异常没有更多有用的信息，新的错误信息已经完整描述了问题 |
| 在 `except` 中只写 `raise` | 原样重新抛出当前异常 | 记录日志或清理之后，把异常交给上层处理 |

上一节的 `load_settings` 用 `from error` 保留了 JSON 解析的原始异常，因为它包含列号等额外信息；“代码示例”区的 [把文本解析成金额](#snippet-py-except-specific) 用了 `from None`，因为 `float("十二")` 的原始报错已经被新信息完整覆盖。

Python 3.11 起，还可以用 `error.add_note("...")` 给异常追加说明，而不改变异常类型。例如批量处理文件时追加“正在处理哪个文件第几行”，Traceback 的最后会显示这行说明：

```python
def parse_amount(raw):
    return float(raw)

rows = ["12.5", "abc"]
for no, raw in enumerate(rows, start=1):
    try:
        parse_amount(raw)
    except ValueError as error:
        error.add_note(f"正在处理 orders.csv 第 {no} 行")
        raise
```

```text
Traceback (most recent call last):
  File "report.py", line 7, in <module>
    parse_amount(raw)
    ~~~~~~~~~~~~^^^^^
  File "report.py", line 2, in parse_amount
    return float(raw)
ValueError: could not convert string to float: 'abc'
正在处理 orders.csv 第 2 行
```

`except` 里单独写一个 `raise`，表示“把刚才接住的这个异常原样再抛出去”：异常类型和原始说明都不变，只是多了最后一行备注，一眼就能定位到具体是哪一行数据出的问题。

### 自定义异常

业务上有特定含义的错误，例如库存不足、余额不足，可以定义专门的异常类型，调用方只捕获它，并按其中携带的数据决定如何处理。写法见“代码示例”区的 [自定义业务异常](#snippet-py-custom-exception)。

## 在哪一层处理异常

“捕获异常”不等于“在出错的地方立即处理”。一个常见的分工方式：

| 位置 | 做法 |
| --- | --- |
| 底层函数（解析、读文件、调用接口） | 只负责发现问题并抛出带上下文的异常；不要打印一句提示后返回 `None` |
| 业务流程（循环处理一批记录） | 捕获**单条记录**的预期错误，记录下来后跳过，继续处理下一条 |
| 程序入口（`main` 函数、Web 框架） | 兜底捕获所有未处理的异常，用 [logging](/learn/python/logging) 记录完整的 Traceback，给用户一个友好的提示 |

批量处理是最典型的场景：一个文件名不规范，不应该让整个任务中断。

```python
from datetime import date

names = ["app-2026-11-02.log", "app-latest.log", "app-2026-13-01.log", "app-2026-12-01.log"]
parsed, skipped = [], []

for name in names:
    try:
        log_date = date.fromisoformat(name.removeprefix("app-").removesuffix(".log"))
    except ValueError as error:
        skipped.append(name)
        print(f"跳过 {name}：{error}")
    else:
        parsed.append(log_date)

print([d.isoformat() for d in parsed])
print(f"成功 {len(parsed)} 个，跳过 {len(skipped)} 个")
```

```text
跳过 app-latest.log：Invalid isoformat string: 'latest'
跳过 app-2026-13-01.log：month must be in 1..12, not 13
['2026-11-02', '2026-12-01']
成功 2 个，跳过 2 个
```

`try` 里只有解析日期这一行，`append` 放在 `else` 中。这样即使 `append` 出了意料之外的错误，也不会被误当成“日期格式不对”。

### 先检查，还是先尝试

| 风格 | 写法 | 适合 |
| --- | --- | --- |
| LBYL（先检查再操作） | `if "port" in config: port = config["port"]` | 失败是常态，或者检查的成本很低 |
| EAFP（先操作，出错再处理） | `try: port = config["port"]` 加 `except KeyError:` | 失败是少数情况，或者“检查”和“操作”之间状态可能发生变化 |

Python 社区更常用 EAFP。典型例子是文件：先用 `exists()` 检查、再打开，两步之间文件仍可能被别的程序删除；直接打开并捕获 `FileNotFoundError` 则不存在这个空档。对于字典，最简单的仍然是 `config.get("port", 8080)`。

:::warning{title="不要在 finally 中 return"}
`finally` 中的 `return`、`break` 或 `continue` 会悄悄吞掉正在传播的异常：调用方拿到一个正常的返回值，错误就此消失。Python 3.14 起，编译器会对这种写法给出 `SyntaxWarning: 'return' in a 'finally' block`（PEP 765）。`finally` 只用来做清理，返回值写在 `try` 或 `else` 中。
:::

:::deep-dive{title="异常的层级、传播与开销"}
**异常是有层级的类。** 所有异常都继承自 `BaseException`，下面列出最常用的一部分：

```text
BaseException
├── KeyboardInterrupt        用户按下 Ctrl+C
├── SystemExit               调用 sys.exit()
└── Exception                几乎所有“程序运行出错”都在这一支
    ├── ArithmeticError
    │   └── ZeroDivisionError
    ├── LookupError
    │   ├── IndexError
    │   └── KeyError
    ├── OSError
    │   ├── FileNotFoundError
    │   └── PermissionError
    ├── TypeError
    └── ValueError
        ├── UnicodeError
        │   └── UnicodeDecodeError
        └── json.JSONDecodeError
```

`except 父类` 会捕获它的所有子类，所以 `except LookupError` 同时捕获 `IndexError` 和 `KeyError`。`KeyboardInterrupt` 和 `SystemExit` 不在 `Exception` 之下，因此 `except Exception` 不会拦住用户按 Ctrl+C 或程序主动退出；而裸 `except:` 等价于 `except BaseException:`，连这两者都会吞掉，这是不应该使用裸 `except` 的根本原因。

**传播时会做什么。** 异常抛出后，Python 逐层退出函数调用：每退出一层，这一层中所有 `finally` 块都会执行，所有 `with` 块的 `__exit__` 都会被调用，然后才继续向上寻找匹配的 `except`。经过的每一层都会记录在异常对象的 `__traceback__` 中，这就是最后打印出来的 Traceback。

**异常链。** 在 `except` 块中抛出新异常时，原异常被自动保存到新异常的 `__context__` 属性；`raise ... from error` 则把原异常保存到 `__cause__`；`from None` 设置 `__suppress_context__ = True`，打印时不再显示原异常。前面表格中三种不同的 Traceback 提示，就来自这几个属性。

**开销。** CPython 3.11 起采用“零开销”异常：没有异常发生时，进入 `try` 块几乎不产生任何额外开销；真正抛出并捕获一次异常则要创建异常对象、记录调用链，比一次 `if` 判断昂贵得多。因此，失败是少数情况时 EAFP 很划算；如果失败是常态（例如大部分键都不存在），先检查会更快。

**同时发生多个异常。** 并发执行多个任务时，可能有好几个任务同时失败。Python 3.11 引入了 `ExceptionGroup` 把它们打包成一个异常，并用 `except*` 按类型分别处理组内的异常。[asyncio](/learn/python/asyncio) 的 `TaskGroup` 就是这样报告多个任务的失败的。
:::

## 在实战中练习

实战案例 [按月份归档历史日志](/projects/py-case-log-archive) 需要从文件名中解析日期：`date.fromisoformat` 遇到 `app-latest.log` 这类文件名会抛出 `ValueError`。按本节的做法，只把解析这一行放进 `try`，捕获 `ValueError` 后输出提示并跳过这个文件，其余文件照常归档。

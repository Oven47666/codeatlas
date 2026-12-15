## 为什么用 pathlib

早期的 Python 代码把:term[路径]{id=py-term-path}当作普通字符串，用 `os.path` 模块里的一组函数处理。`pathlib`（Python 3.4 起成为标准库）把路径变成了对象：拼接、拆分、判断、读写都是这个对象的方法，代码更短，也不容易在 Windows 和 macOS / Linux 之间出问题。

| 任务 | 字符串 + `os.path` | `pathlib` |
| --- | --- | --- |
| 拼接路径 | `os.path.join("data", "a.csv")` | `Path("data") / "a.csv"` |
| 取文件名 | `os.path.basename(p)` | `p.name` |
| 取扩展名 | `os.path.splitext(p)[1]` | `p.suffix` |
| 取上级目录 | `os.path.dirname(p)` | `p.parent` |
| 是否存在 | `os.path.exists(p)` | `p.exists()` |
| 创建多级目录 | `os.makedirs(p, exist_ok=True)` | `p.mkdir(parents=True, exist_ok=True)` |
| 读取整个文本文件 | `open(p, encoding="utf-8").read()` | `p.read_text(encoding="utf-8")` |
| 查找匹配的文件 | `glob.glob("data/*.csv")` | `Path("data").glob("*.csv")` |

新代码统一使用 `pathlib`。`open()`、`shutil`、`csv`、`pandas.read_csv` 等几乎所有接收路径的函数都可以直接传入 `Path` 对象。

表格右列的每一种写法，下文都会配可运行的例子逐个演示；左列的旧写法只需在读老代码时认得。用之前先 `from pathlib import Path` 导入，`Path("data")` 就把文本 `"data"` 变成一个路径对象，路径之间用 `/` 拼接（不管在哪个系统上都写 `/`）。

## 路径的组成部分

```python
from pathlib import Path

p = Path("logs") / "2026-12" / "app.log"
print(p.as_posix())
print(p.name, p.stem, p.suffix)
print(p.parent.as_posix(), p.parent.name)
print(p.with_suffix(".txt").name, p.with_name("error.log").as_posix())
print(Path("report.tar.gz").suffixes)
```

```text
logs/2026-12/app.log
app.log app .log
logs/2026-12 2026-12
app.txt logs/2026-12/error.log
['.tar', '.gz']
```

| 属性或方法 | 结果 | 说明 |
| --- | --- | --- |
| `p.name` | `app.log` | 最后一段，包含扩展名 |
| `p.stem` | `app` | 去掉最后一个扩展名的文件名 |
| `p.suffix` | `.log` | 最后一个扩展名，带点；`report.tar.gz` 的 `suffix` 只有 `.gz` |
| `p.suffixes` | `['.log']` | 全部扩展名组成的列表 |
| `p.parent` | `logs/2026-12` | 上一级路径，可以连续写 `p.parent.parent` |
| `p.with_suffix(".txt")` | `logs/2026-12/app.txt` | 换扩展名，返回新路径，不会改动磁盘上的文件 |
| `p.with_name("error.log")` | `logs/2026-12/error.log` | 换文件名 |

直接 `print(p)` 时，Windows 上显示的是反斜杠 `logs\2026-12\app.log`。示例里用 `as_posix()` 统一输出正斜杠，结果在所有系统上都一样。

### 相对路径相对的是哪里

`Path("data/orders.csv")` 这样的相对路径，是相对于**当前工作目录**（在哪个目录下执行的命令）解析的，而不是相对于脚本文件所在的目录。同一个脚本，在项目根目录执行 `python scripts/report.py` 能找到文件，换到 `scripts` 目录里执行 `python report.py` 就会报 `FileNotFoundError`。

需要“相对于脚本自身”定位文件时，从 `__file__` 出发：

```python
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent   # 脚本所在目录的绝对路径
DATA_DIR = BASE_DIR / "data"

print(BASE_DIR.is_absolute(), DATA_DIR.name, Path.cwd() == BASE_DIR)
```

```text
True data True
```

`resolve()` 把路径转换为绝对路径并解析其中的 `..` 与符号链接。示例在脚本所在目录中运行，所以最后一项是 `True`；换一个目录执行时，`Path.cwd()` 会变，`BASE_DIR` 不会变。

## 读写文本文件

### 两种写法

| 场景 | 推荐写法 |
| --- | --- |
| 小文件，一次读完或写完 | `path.read_text(encoding="utf-8")` / `path.write_text(text, encoding="utf-8")` |
| 大文件逐行处理，或边读边写 | `with path.open(encoding="utf-8") as f:` |
| 在文件末尾追加内容 | `with path.open("a", encoding="utf-8") as f:` |

先看最简单的一次读写：`write_text` 把整段文本写进文件（文件不存在就创建，已存在就整个覆盖），返回写入的字符数；`read_text` 把整个文件读成一个字符串：

```python
from pathlib import Path

note = Path("note.txt")
print(note.exists())
count = note.write_text("第一行\n第二行\n", encoding="utf-8")
print(count, note.exists())

text = note.read_text(encoding="utf-8")
print(repr(text))
print(text.splitlines())
```

```text
False
8 True
'第一行\n第二行\n'
['第一行', '第二行']
```

`exists()` 判断路径在磁盘上存不存在；`8` 是写入的字符数（6 个汉字加 2 个换行符）；`splitlines()` 是字符串方法，按行切成列表，并且自动去掉每行末尾的换行符。

`open()` 的第二个参数是打开模式，决定了文件不存在或已存在时会发生什么：

| 模式 | 含义 | 文件不存在 | 文件已存在 |
| --- | --- | --- | --- |
| `"r"`（默认） | 读 | 抛出 `FileNotFoundError` | 从头读 |
| `"w"` | 写 | 创建 | **先清空**再写 |
| `"a"` | 追加 | 创建 | 写到末尾 |
| `"x"` | 新建 | 创建 | 抛出 `FileExistsError`，防止误覆盖 |
| 加 `b`，如 `"rb"`、`"wb"` | 二进制 | 同上 | 读写 `bytes`，不能传 `encoding` |

`with path.open("w", encoding="utf-8") as f:` 读作“用写模式打开这个文件，交给变量 `f` 使用；下面缩进的代码执行完，自动关闭文件”。`f.write(文本)` 把文本写进去。用同一个文件依次试一遍 `"w"`、`"a"`、`"x"`：

```python
from pathlib import Path

path = Path("visits.log")
with path.open("w", encoding="utf-8") as f:
    f.write("第 1 次\n")
with path.open("a", encoding="utf-8") as f:
    f.write("第 2 次\n")
print(path.read_text(encoding="utf-8"), end="")

with path.open("w", encoding="utf-8") as f:
    f.write("重新开始\n")
print(path.read_text(encoding="utf-8"), end="")

try:
    with path.open("x", encoding="utf-8") as f:
        f.write("不会写入")
except FileExistsError as error:
    print("FileExistsError:", error)
```

```text
第 1 次
第 2 次
重新开始
FileExistsError: [Errno 17] File exists: 'visits.log'
```

`"a"` 接在原内容后面写，所以出现了两行；再用 `"w"` 打开时，原来的两行被清空，只剩“重新开始”；`"x"` 发现文件已存在，直接拒绝。写日志用 `"a"`，生成报表用 `"w"`，绝不能覆盖已有文件时用 `"x"`。

逐行读取时，文件对象本身就可以直接 `for` 循环，每次只读一行，几 GB 的日志文件也不会占满内存：

```python
from pathlib import Path

log = Path("app.log")
log.write_text("INFO 启动\nERROR 数据库连接失败\nINFO 重试\nERROR 超时\n", encoding="utf-8")

errors = 0
with log.open(encoding="utf-8") as f:
    for line in f:
        if line.startswith("ERROR"):
            errors += 1
            print(line.rstrip("\n"))
print(f"共 {errors} 条错误")
```

```text
ERROR 数据库连接失败
ERROR 超时
共 2 条错误
```

每一行末尾都带着换行符 `\n`，输出或比较之前通常要 `rstrip("\n")`。“代码示例”区的 [写入并逐行读取文本文件](#snippet-py-file-with) 对比了手动 `open` / `close` 与 `with` 写法的差别。

### 编码：始终写 encoding="utf-8"

磁盘上的文本文件保存的是字节，:term[编码]{id=py-term-encoding}规定了字符和字节之间如何转换。同一个字在不同编码下是完全不同的字节：

```python
data = "中文".encode("gbk")
print(data, "中文".encode("utf-8"))
try:
    data.decode("utf-8")
except UnicodeDecodeError as error:
    print("UnicodeDecodeError:", error)
print(data.decode("gbk"))
```

```text
b'\xd6\xd0\xce\xc4' b'\xe4\xb8\xad\xe6\x96\x87'
UnicodeDecodeError: 'utf-8' codec can't decode byte 0xd6 in position 0: invalid continuation byte
中文
```

用 GBK 写入、用 UTF-8 读取，就会得到上面的 `UnicodeDecodeError`；即使侥幸没有报错，读出来的也是乱码。`open()` 不传 `encoding` 时使用的是操作系统的区域设置：中文版 Windows 上常常是 GBK，macOS 和 Linux 上通常是 UTF-8。所以“在我电脑上好好的”脚本，换一台机器就可能出错。

| 编码 | 使用场景 |
| --- | --- |
| `utf-8` | 默认选择，所有新文件都用它 |
| `utf-8-sig` | 读取 Excel 导出的、带 BOM 的 UTF-8 CSV；写给 Excel 打开的 CSV 时也用它，避免中文乱码 |
| `gbk` / `gb18030` | 读取老旧系统或部分 Windows 软件导出的文件，`gb18030` 覆盖的字符更全 |

### 二进制文件

图片、压缩包、Excel 文件不是文本，要用二进制模式处理：`path.read_bytes()` / `path.write_bytes(data)`，或 `path.open("rb")`。复制和移动文件不需要自己读写内容：Python 3.14 起可以直接用 `path.copy(目标)` 与 `path.move(目标)`，两者都返回目标路径；更早的版本使用标准库的 `shutil.copy2` 与 `shutil.move`。

```python
from pathlib import Path

src = Path("logo.bin")
src.write_bytes(bytes([137, 80, 78, 71]))
data = src.read_bytes()
print(data, len(data))

copied = src.copy(Path("logo_copy.bin"))
print(copied.name, copied.read_bytes() == data)

moved = copied.move(Path("archive.bin"))
print(moved.name, copied.exists(), src.exists())
```

```text
b'\x89PNG' 4
logo_copy.bin True
archive.bin False True
```

逐行看：`bytes([137, 80, 78, 71])` 用 4 个 0–255 的整数造出 4 个字节（这正是 PNG 图片文件开头的 4 个字节，Python 把能对应上英文字母的字节显示成字母）；`read_bytes()` 原样读回；`copy` 之后两份内容完全相同；`move` 之后 `logo_copy.bin` 不在了，而原文件 `logo.bin` 仍在。

## 目录：创建、遍历与查找

| 操作 | 写法 |
| --- | --- |
| 创建多级目录 | `p.mkdir(parents=True, exist_ok=True)` |
| 列出目录直接包含的内容 | `p.iterdir()` |
| 在当前目录中按模式匹配 | `p.glob("*.csv")` |
| 递归匹配所有子目录 | `p.rglob("*.csv")`，等价于 `p.glob("**/*.csv")` |
| 判断类型 | `p.is_file()` / `p.is_dir()` |
| 文件大小与修改时间 | `p.stat().st_size` / `p.stat().st_mtime` |
| 删除文件 / 删除空目录 | `p.unlink(missing_ok=True)` / `p.rmdir()` |
| 重命名或移动 | `p.rename(目标)`；目标已存在也要覆盖时用 `p.replace(目标)` |

先用一个小目录把表里除查找之外的操作从上到下走一遍：

```python
from pathlib import Path

box = Path("demo_box")
box.mkdir(exist_ok=True)
(box / "a.txt").write_text("你好", encoding="utf-8")
(box / "sub").mkdir(exist_ok=True)

for p in sorted(box.iterdir()):
    print(p.name, p.is_file(), p.is_dir())

note = box / "a.txt"
print(note.stat().st_size, note.stat().st_mtime > 0)

new_note = note.rename(box / "b.txt")
print(note.exists(), new_note.name, new_note.exists())

new_note.unlink()
new_note.unlink(missing_ok=True)
(box / "sub").rmdir()
print(list(box.iterdir()))
```

```text
a.txt True False
sub False True
6 True
False b.txt True
[]
```

逐段看：

- `mkdir(exist_ok=True)`：创建目录，已经存在也不报错；要连同上级目录一起建时再加 `parents=True`；
- `iterdir()`：列出目录里**直接包含**的文件和子目录（不进子目录），配合 `sorted` 固定顺序；`is_file()` / `is_dir()` 判断是文件还是目录；
- `stat().st_size`：文件大小，单位是字节，两个汉字在 UTF-8 中占 6 字节；`st_mtime` 是最后修改时间（从 1970 年起的秒数），这里只演示它是个正数；
- `rename`：改名后返回新路径。原来的 `note` 仍指向 `a.txt`，那个文件已经不存在了；
- `unlink()` 删除文件，第二次删除时文件已经没了，`missing_ok=True` 让它不报错；`rmdir()` 只能删除**空**目录，最后目录被清空。

下面的例子先生成一个按月份分目录的导出文件夹，再分别用 `glob` 和 `rglob` 查找 CSV 文件：

```python
from pathlib import Path

root = Path("exports")
for name in ["2026-11/orders.csv", "2026-11/refunds.csv", "2026-12/orders.csv", "readme.md"]:
    path = root / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("id,amount\n1,100\n", encoding="utf-8")

csv_files = sorted(root.rglob("*.csv"))
for path in csv_files:
    rows = path.read_text(encoding="utf-8").splitlines()
    print(path.relative_to(root).as_posix(), f"{len(rows) - 1} 行数据")
print("顶层 *.csv:", len(list(root.glob("*.csv"))), "递归 *.csv:", len(csv_files))
```

```text
2026-11/orders.csv 1 行数据
2026-11/refunds.csv 1 行数据
2026-12/orders.csv 1 行数据
顶层 *.csv: 0 递归 *.csv: 3
```

`glob("*.csv")` 只看 `exports` 目录本身，那里只有 `readme.md`，所以结果是 0；`rglob` 会深入每一个子目录。模式里的 `*` 表示“任意多个任意字符”，`*.csv` 就是“所有以 `.csv` 结尾的名字”。`glob` 和 `rglob` 不会一次性返回列表，所以要计数时先用 `list(...)` 展开。`relative_to(root)` 去掉公共前缀 `exports/`，输出更简洁。

:::tip{title="遍历结果先排序"}
`glob`、`rglob` 与 `iterdir` 返回的顺序取决于文件系统，不同电脑、甚至同一台电脑的两次运行都可能不同。只要输出、处理顺序或测试结果依赖顺序，就先用 `sorted()` 排好再遍历。
:::

## 跨平台差异一览

本节“常见坑”中的两条（不指定编码、手写路径分隔符）本质上都是跨平台问题。把常见差异放在一起看：

| 差异 | Windows | macOS / Linux | 应对方法 |
| --- | --- | --- | --- |
| 路径分隔符 | `\` | `/` | 用 `/` 运算符拼接，pathlib 自动使用正确的分隔符；需要固定格式时用 `as_posix()` |
| 文件名大小写 | 不区分 | macOS 默认不区分，Linux 区分 | 代码中的文件名与磁盘上的保持完全一致 |
| 文本换行符 | 写入时 `\n` 转为 `\r\n` | 保持 `\n` | 读取时 Python 会统一转回 `\n`；写 CSV 时传 `newline=""` |
| 默认编码 | 取决于区域设置，中文系统常为 GBK | 通常为 UTF-8 | 读写文本一律显式传 `encoding` |
| 已存在的目标文件 | `rename` 抛出 `FileExistsError` | `rename` 直接覆盖 | 需要覆盖时用 `replace`，否则先检查 `exists()` |

:::deep-dive{title="with 语句与文本模式背后发生了什么"}
**文件对象有三层。** `open()` 以文本模式打开文件时返回一个 `TextIOWrapper`，它的内部还有两层：最底层的 `FileIO` 直接调用操作系统读写字节；中间的 `BufferedWriter`（或 `BufferedReader`）把很多次小的写入攒成一大块，减少系统调用的次数；最上层的 `TextIOWrapper` 负责编码转换（字符串 ↔ 字节）和换行符转换。

**数据先进缓冲区。** 因为有缓冲层，`f.write()` 返回时数据通常还在内存里，只有调用 `flush()`、`close()` 或缓冲区写满时才真正交给操作系统。这正是“代码示例”中手动 `open` / `close` 写法的风险：中途抛出异常时 `close()` 没有执行，缓冲区里的内容可能丢失，文件也一直被占用（Windows 上被占用的文件无法删除或移动）。

**:term[with]{id=py-term-with} 的保证。** `with` 语句与下面的 `try` / `finally` 等价：

```python
from pathlib import Path

path = Path("notes.txt")
f = path.open("w", encoding="utf-8")
try:
    f.write("第一行\n")
finally:
    f.close()
print(path.read_text(encoding="utf-8"), end="")
```

```text
第一行
```

文件对象实现了上下文管理器协议（`__enter__` 与 `__exit__`），离开 `with` 块时，无论是正常结束、`return` 还是抛出异常，`__exit__` 都会调用 `close()`。自己编写这类对象的方法见 [上下文管理器](/learn/python/context-managers)。

**换行符转换。** 文本模式写入时，`\n` 会被转换为当前系统的换行符（Windows 上是 `\r\n`）；读取时默认开启“通用换行”，`\r\n` 和 `\r` 都统一变成 `\n`。所以同一段代码写出的文件，在 Windows 上会比在 Linux 上大几个字节。`csv` 模块会自己处理换行，交给它的文件必须用 `newline=""` 打开，否则 Windows 上每行之间会多出一个空行，详见 [CSV 与 JSON](/learn/python/csv-json)。

**默认编码从哪里来。** 不传 `encoding` 时，Python 使用 `locale.getencoding()` 返回的区域编码。设置环境变量 `PYTHONUTF8=1` 或用 `python -X utf8` 启动，可以开启 UTF-8 模式，让默认编码变成 UTF-8；PEP 686 也计划把 UTF-8 模式改为默认行为。但脚本最终会运行在谁的电脑、哪个 Python 版本上并不可控，显式写 `encoding="utf-8"` 仍是唯一在所有环境下都可靠的做法。排查遗漏时，可以用 `python -X warn_default_encoding 脚本.py` 运行，Python 会对每一处没有指定编码的 `open()` 发出 `EncodingWarning`。
:::

## 在实战中练习

实战案例 [按月份归档历史日志](/projects/py-case-log-archive) 用到了本节的大部分内容：用 `glob("app-*.log")` 筛选文件，用 `stem` 取出日期部分，用 `mkdir(parents=True, exist_ok=True)` 按月份创建归档目录，最后用 `rename` 移动文件。文件名中的日期可能无法解析，处理方法会在本模块的 [异常处理](/learn/python/exceptions) 一节详细讲解。

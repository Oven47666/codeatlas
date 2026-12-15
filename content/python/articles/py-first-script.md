## 两种运行方式：REPL 与脚本

装好 Python 之后，代码有两种运行方式。:term[交互式解释器]{id=py-term-repl}（REPL，Read-Eval-Print Loop）是一问一答的对话框：输入一行，立刻看到结果；**脚本**是保存在 `.py` 文件里的完整程序，从第一行执行到最后一行。

| | 交互式解释器（REPL） | 脚本文件（`.py`） |
| --- | --- | --- |
| 怎么启动 | 项目目录中执行 `uv run python` | 项目目录中执行 `uv run 文件名.py` |
| 提示符 | `>>>`，多行语句的后续行是 `...` | 没有提示符，直接输出结果 |
| 表达式的值 | 自动显示 | 不显示，必须 `print()` |
| 代码能否保存 | 关闭窗口就没了 | 保存在文件里，可以反复运行、提交到 Git |
| 适合做什么 | 试一个函数返回什么、验证一个想法、查看对象有哪些方法 | 正式的程序逻辑、需要反复执行的任务 |

一句话：**REPL 用来试，脚本用来写。** 在 REPL 里试通了，再把代码整理进脚本。

“代码示例”区的 [同一段代码在 REPL 与脚本中的区别](#snippet-py-repl-vs-script) 展示了从 REPL 转到脚本时最常见的困惑：在 REPL 里输入 `name.upper()` 会显示 `'ADA'`，同样的一行写进脚本却没有任何输出。REPL 的 P（Print）会自动显示每个表达式的值，脚本没有这一步。

```shellsession
$ uv run python
>>> price = 199
>>> price * 0.85
169.15
>>> help(str.strip)
>>> exit()
```

几个在 REPL 里很实用的操作：

- `help(对象)`：查看说明文档，内容较长时按空格翻页、按 `q` 退出；
- `dir(对象)`：列出对象有哪些属性和方法，例如 `dir("abc")` 会列出字符串能用的全部方法；
- 方向键 ↑：调出上一条输入；
- `exit()` 或按 `Ctrl+D`（Windows 上是 `Ctrl+Z` 再回车）：退出 REPL。

`dir` 和 `help` 配合起来，就是“不知道有什么方法 → 找到它 → 看它干什么”的自助查询流程：

```shellsession
>>> len(dir("abc"))
81
>>> "upper" in dir("abc")
True
>>> help(str.upper)
Help on method descriptor upper:

upper(self, /) unbound builtins.str method
    Return a copy of the string converted to uppercase.

>>> "abc".upper()
'ABC'
```

逐行看：字符串一共有 81 个属性和方法（数字随 Python 版本略有变化，这里是 3.14）；确认其中有 `upper`；`help` 说明它“返回一个转成大写的副本”；最后实际调用一次验证。`dir` 的结果里以两个下划线开头的名字（如 `__len__`）是 Python 内部使用的，平时可以跳过。

用 `uv run python` 而不是直接输入 `python` 启动 REPL，是为了让它运行在 [项目的虚拟环境](/learn/python/uv-venv) 里，这样才能 `import` 项目中安装的第三方包。

## 运行一个脚本

在项目目录中新建 `hello.py`，写入下面的代码，然后在:term[终端]{id=py-term-terminal}执行 `uv run hello.py`：

```python
print("城市:", "上海")
print("合计", 305.4, sep="=")
print("第一行", end=" | ")
print("第二行")
```

```text
城市: 上海
合计=305.4
第一行 | 第二行
```

`print` 可以一次输出多个值，默认用一个空格隔开、最后换行。两个参数可以改变这一行为：

| 参数 | 默认值 | 作用 | 例子 |
| --- | --- | --- | --- |
| `sep` | `" "`（一个空格） | 多个值之间的分隔符 | `sep=","` 输出逗号分隔的一行 |
| `end` | `"\n"`（换行） | 输出完所有值之后追加的内容 | `end=""` 让下一次 `print` 接在同一行 |

运行脚本时，终端所在的目录很重要。`uv run hello.py` 会在**当前目录**里找 `hello.py`；如果终端停在别的文件夹，就会看到 `can't open file ... No such file or directory`。先用 `cd` 进入项目目录，或者写出脚本的完整路径。

:::warning{title="不要用库的名字给脚本命名"}
把脚本命名为 `random.py`、`json.py`、`csv.py` 或 `pandas.py`，是新手最容易踩、也最难查的坑：同一目录里的 `import random` 会导入你自己写的这个文件，而不是标准库，于是报出 `AttributeError: module 'random' has no attribute 'randint'` 这类莫名其妙的错误。给脚本起一个描述用途的名字，例如 `draw_lottery.py`；改名后把同目录下的 `__pycache__` 文件夹一起删掉。下面的“深入理解”解释了原因。
:::

## 读懂 Traceback：从最后一行往上看

程序出错时，Python 会打印一段以 `Traceback (most recent call last):` 开头的报错信息，然后停止运行。很多初学者看到一大段英文就慌了，其实它的结构非常固定：

```python
prices = {"苹果": 5.5, "香蕉": 3.0}
print(prices["香蕉"])
print(prices["橙子"])
```

```text
3.0
Traceback (most recent call last):
  File "C:\code\py-practice\fruit.py", line 3, in <module>
    print(prices["橙子"])
          ~~~~~~^^^^^^^^
KeyError: '橙子'
```

按下面四步阅读：

1. **看最后一行**：冒号前是异常类型 `KeyError`，冒号后是具体原因 `'橙子'`，合起来就是“字典里没有‘橙子’这个键”。
2. **看最后一个 `File` 行**：`fruit.py` 的第 3 行，这是真正出错的位置。
3. **看波浪线和尖角号**：Python 3.11 起会在出错的那部分代码下面画出 `~~~^^^`，尖角号指向出问题的具体操作。
4. **再往上看**：如果出错的代码在函数里，上面会按调用顺序列出经过的每一层函数，帮你还原“是谁调用了它”。“代码示例”区的 [读懂 Traceback](#snippet-py-read-traceback) 就是一个三层调用的例子。

注意第一行的 `3.0`：出错之前的代码已经正常执行了。Traceback 只说明程序在哪里**停下**，前面的输出照常有效。

最常见的几种异常，看到最后一行就能大致判断原因。下表第三列是能触发它的一行代码，第四列是这行代码在 Python 3.14 中运行后 Traceback 的**最后一行原文**，你可以在 REPL 里逐行输入亲自验证：

| 异常类型 | 通常意味着 | 触发它的一行代码 | 报错最后一行 |
| --- | --- | --- | --- |
| `NameError` | 用到了没定义的名字：拼错、忘了赋值、忘了 import | `print(totl)` | `NameError: name 'totl' is not defined` |
| `TypeError` | 类型不对：字符串加数字、参数个数不对 | `"3" + 4` | `TypeError: can only concatenate str (not "int") to str` |
| `ValueError` | 类型对，但值不合法 | `int("abc")` | `ValueError: invalid literal for int() with base 10: 'abc'` |
| `KeyError` | 字典里没有这个键 | `prices["橙子"]` | `KeyError: '橙子'` |
| `IndexError` | 下标超出范围 | `[1, 2][5]` | `IndexError: list index out of range` |
| `ZeroDivisionError` | 除数为 0 | `10 / len([])` | `ZeroDivisionError: division by zero` |
| `FileNotFoundError` | 文件路径写错或文件不存在 | `open("data.csv")` | `FileNotFoundError: [Errno 2] No such file or directory: 'data.csv'` |
| `ModuleNotFoundError` | 包没装，或者没在虚拟环境里运行 | `import requests` | `ModuleNotFoundError: No module named 'requests'` |

逐个翻译成中文：名字 `totl` 没有定义（其实是 `total` 拼错了）；字符串只能和字符串拼接，不能拼 `int`；`'abc'` 不是合法的十进制整数文本；字典里没有键 `'橙子'`；列表下标超出范围（`[1, 2]` 只有下标 0 和 1）；除数是 0（空列表的长度是 0）；没有这个文件或目录；没有名叫 `requests` 的模块。

### 语法错误：一行都不会执行

上面的错误都发生在**运行过程中**。还有一类错误在运行之前就被发现：Python 先把整个文件读一遍，语法不对就直接拒绝运行，一行输出也没有。

```python
total = 0
for n in [1, 2, 3]:
total += n
print(total)
```

```text
  File "C:\code\py-practice\broken.py", line 3
    total += n
    ^^^^^
IndentationError: expected an indented block after 'for' statement on line 2
```

最后一行说得很清楚：第 2 行的 `for` 后面需要一个缩进的代码块。`SyntaxError`（以及它的子类 `IndentationError`）没有 `Traceback (most recent call last)` 这一行，因为程序根本没有开始运行。修复方法是把第 3 行缩进 4 个空格。

:::tip{title="把报错交给 AI 之前，先自己读最后一行"}
把完整的 Traceback 贴给 AI 是个好办法，但先花 10 秒钟读一下最后一行和最后一个 `File` 行。很多时候答案就写在那里（键名拼错、文件不在当前目录）。自己先有判断，才能分辨 AI 给的修改是不是对症下药。
:::

## 用断点暂停程序

`print` 调试很直接，但要反复改代码、反复运行。**断点**可以让程序运行到某一行时暂停，这时你可以查看任何变量的值，再一行一行往下执行。

在代码中写一行 `breakpoint()`，运行后就会进入 Python 自带的命令行调试器 pdb（完整代码见“代码示例”区的 [用 breakpoint() 暂停程序](#snippet-py-breakpoint)）：

```shellsession
$ uv run discount.py
> c:\code\py-practice\discount.py(3)apply_discount()
-> breakpoint()  # 运行到这里暂停，进入调试器
(Pdb) p discounted
169.15
(Pdb) p price, rate
(199, 0.15)
(Pdb) n
> c:\code\py-practice\discount.py(4)apply_discount()
-> return round(discounted, 2)
(Pdb) c
169.15
```

`>` 开头的一行说明停在哪个文件的第几行、哪个函数里；`->` 后面是即将执行的代码。Python 3.13 起，程序会停在 `breakpoint()` 这一行本身；更早的版本停在它的下一行。

| pdb 命令 | 全称 | 作用 |
| --- | --- | --- |
| `p 表达式` | print | 打印变量或表达式的值 |
| `n` | next | 执行当前行，停在下一行（遇到函数调用时不进入函数内部） |
| `s` | step | 执行当前行，遇到函数调用时进入函数内部 |
| `l` | list | 显示当前位置附近的代码 |
| `c` | continue | 继续运行，直到下一个断点或程序结束 |
| `q` | quit | 退出调试器并终止程序 |

在 VS Code、PyCharm 这类编辑器里，点击行号左侧就能设置断点，再用“调试”方式运行，效果和 `breakpoint()` 相同，还能直接在侧边栏看到所有变量。两种方式都要掌握：服务器上没有图形界面时，`breakpoint()` 依然可用。

调试结束后记得删掉 `breakpoint()`，否则程序每次运行到这里都会停下来等待输入。

:::deep-dive{title="运行一个脚本时，Python 做了什么"}
执行 `uv run hello.py` 时，大致经历这几步：

1. **确定环境**：uv 找到项目的 `.venv`，用其中的解释器运行脚本，因此脚本能导入项目里安装的包。
2. **编译**：解释器把整个文件解析成语法树，再编译成**字节码**（一种比源代码更接近机器、但与操作系统无关的指令）。语法错误就是在这一步发现的，所以有语法错误的文件一行都不会执行。
3. **执行**：Python 虚拟机逐条执行字节码。运行到出错的地方时，创建一个异常对象，沿着函数调用链向上传递；一直没有被处理，就打印 Traceback 并退出。

被 `import` 的模块编译后的字节码会缓存到 `__pycache__/模块名.cpython-314.pyc` 中（文件名里的数字是解释器版本），下次导入时源码没变就直接使用缓存。直接运行的脚本本身不会生成缓存文件。

**为什么脚本不能和库同名？** 导入模块时，Python 按 `sys.path` 列表中的目录依次查找，而运行脚本时 `sys.path` 的第一项就是**脚本所在的目录**。你的 `random.py` 和标准库的 `random` 同名，前者所在的目录排在前面，于是 `import random` 拿到的是你的文件。这个查找顺序会在 [模块、包与导入](/learn/python/modules-imports) 一节详细讲解。
:::

## 在实战中练习

1. 在项目里打开 REPL，用 `dir("hello")` 找出字符串的一个方法，用 `help()` 查看它的说明，再试着调用一次。
2. 把“读懂 Traceback”一节的 `fruit.py` 中的 `prices["橙子"]` 改成 `prices.get("橙子", 0)`，运行确认不再报错（`get` 是字典的方法：键不存在时返回第二个参数 `0`，而不是报 `KeyError`，阶段 3 的 [字典与集合](/learn/python/dict-set) 细讲）；再故意删掉一个右括号，观察语法错误的提示有什么不同。
3. 在任意一个函数里加上 `breakpoint()`，用 `p`、`n`、`c` 三个命令把程序走完。

完成后去做本阶段的综合实战 [搭建自己的 Python 练习工作区](/projects/py-case-project-workspace)：用 uv 建好练习项目，写一个环境体检脚本，以后每一课的代码都可以放在这里运行。

## 模块：一个 .py 文件就是一个模块

函数写多了，一个文件会变得很长：计价、读文件、生成报表全挤在一起。更糟的是，另一个脚本也需要“计算含税价”时，只能把函数复制过去。

**:term[模块]{id=py-term-module}**解决的就是这个问题：每个 `.py` 文件都是一个模块，在别的文件里用 `import 模块名`（文件名去掉 `.py`）就能使用它里面的函数和变量。下面两个文件放在同一个文件夹里：

```python
# pricing.py
TAX_RATE = 0.06

def with_tax(amount):
    return round(amount * (1 + TAX_RATE), 2)

print("pricing 模块的顶层代码执行了，__name__ =", __name__)
```

```text
pricing 模块的顶层代码执行了，__name__ = __main__
```

```python
# main.py
import pricing
import pricing

print(pricing.with_tax(200), pricing.TAX_RATE)
```

```text
pricing 模块的顶层代码执行了，__name__ = pricing
212.0 0.06
```

这两次运行揭示了模块的三个关键特点：

1. **导入时会执行模块的顶层代码**。`import pricing` 时，`pricing.py` 从头到尾运行了一遍，所以那行 `print` 出现了。
2. **同一个模块只执行一次**。`main.py` 导入了两次，顶层代码只运行了一次。第一次导入后，模块对象被缓存起来，之后的 `import` 直接取用缓存。
3. **`__name__` 的值取决于怎么运行**。直接运行 `pricing.py` 时，它是 `"__main__"`；被别人导入时，它是模块名 `"pricing"`。

## import 的几种写法

| 写法 | 之后怎么用 | 适合 |
| --- | --- | --- |
| `import math` | `math.ceil(4.2)` | 默认首选：一看就知道 `ceil` 来自 `math` |
| `import datetime as dt` | `dt.date(2026, 12, 15)` | 模块名太长，或有约定俗成的简称（`import pandas as pd`） |
| `from statistics import mean, median` | `mean([1, 2, 6])` | 只用到模块里少数几个名字，而且名字本身足够清楚 |
| `from pricing import with_tax as tax` | `tax(100)` | 两个模块里有同名对象，需要改名区分 |
| `from os import *` | 直接用模块里的所有名字 | **不要用**，见下方说明 |

```python
import math
import datetime as dt
from statistics import mean, median
from collections import Counter

print(math.ceil(4.2), mean([1, 2, 6]), median([1, 2, 6]))
print(dt.date(2026, 12, 15).isoformat(), Counter("hello").most_common(1))
```

```text
5 3 2
2026-12-15 [('l', 2)]
```

通配导入 `from 模块 import *` 会把模块里所有公开的名字一股脑倒进当前文件，可能悄悄覆盖同名的函数。“代码示例”区的 [通配导入覆盖了内置函数](#snippet-py-import-star) 就是一个真实的例子：`os` 模块里也有一个 `open`，`from os import *` 之后，内置的 `open` 被它替换，写文件时报出一个令人摸不着头脑的 `TypeError`。

## if \_\_name\_\_ == "\_\_main\_\_"：区分直接运行与被导入

写一个模块时，常常想顺手放几行测试代码，直接运行这个文件就能看看效果。但这些代码不应该在别人导入它的时候也跑一遍。上一节的 `__name__` 正好可以用来区分：

```python
# pricing.py
TAX_RATE = 0.06

def with_tax(amount):
    return round(amount * (1 + TAX_RATE), 2)

if __name__ == "__main__":
    print("自测：", with_tax(100))
```

```text
自测： 106.0
```

```python
# main.py
from pricing import with_tax

print(with_tax(200))
```

```text
212.0
```

| 运行方式 | `pricing.py` 中 `__name__` 的值 | `if` 块里的代码 |
| --- | --- | --- |
| `uv run pricing.py`（直接运行） | `"__main__"` | 执行 |
| 在别的文件里 `import pricing` | `"pricing"` | 跳过 |

所以一个模块的标准结构是：**上面放导入和函数定义，最下面的 `if __name__ == "__main__":` 里放“直接运行时才做的事”**。“代码示例”区的 [把工具函数拆进独立模块](#snippet-py-module-main-guard) 就是这个结构。

## 包：把模块组织进文件夹

模块再多起来，就用文件夹分组。包含 `__init__.py` 文件的文件夹叫**包**（`__init__.py` 可以是空文件，它标记“这个文件夹是一个包”）。下面建一个名为 `shop` 的包：

```python
# shop/__init__.py
"""网店工具包。"""
```

```python
# shop/pricing.py
TAX_RATE = 0.06

def with_tax(amount):
    return round(amount * (1 + TAX_RATE), 2)
```

```python
# shop/cart.py
from .pricing import with_tax    # 相对导入：同一个包里的 pricing 模块

def cart_total(prices):
    return with_tax(sum(prices))
```

```text
ImportError: attempted relative import with no known parent package
```

`cart.py` 里的 `.pricing` 是**相对导入**，点号表示“当前包”。直接运行 `uv run shop/cart.py` 时，Python 把它当成一个独立的脚本，不知道它属于哪个包，于是报出上面的错误。包里的模块应该由包外的代码导入使用：

```python
# report.py
from shop.cart import cart_total
from shop import pricing

print(cart_total([100, 50]), pricing.TAX_RATE)
```

```text
159.0 0.06
```

确实需要直接运行包里的某个模块时，在包所在的目录执行 `uv run python -m shop.cart`：`-m` 表示“按模块名运行”，这样 Python 知道它属于 `shop` 包，相对导入就能正常工作。

| 导入方式 | 写法 | 说明 |
| --- | --- | --- |
| 绝对导入 | `from shop.pricing import with_tax` | 从包名开始写完整路径，任何位置都清楚，推荐 |
| 相对导入 | `from .pricing import with_tax` | 只能在包内部使用；包改名时不用改 |

正式的项目通常用 `uv init --package 项目名` 生成 `src` 布局，“代码示例”区的 [包的目录结构](#snippet-py-module-main-guard) 展示了它的样子：包放在 `src/包名/` 下，包名用下划线（`order_tool`），项目名可以用连字符（`order-tool`）。

## 导入时，Python 去哪里找

执行 `import pricing` 时，Python 按顺序在 `sys.path` 列出的目录中查找，找到第一个就停止：

1. **运行的脚本所在的目录**（在 REPL 中是当前目录）；
2. 环境变量 `PYTHONPATH` 中列出的目录（一般不设置）；
3. :term[标准库]{id=py-term-stdlib}所在的目录；
4. 当前虚拟环境的 `site-packages` 目录（`uv add` 安装的第三方包就在这里）。

第 1 条排在最前面，这就是 [脚本不能和库同名](/learn/python/first-script) 的原因。导入出错时，根据最后一行判断原因：

| 报错 | 常见原因 | 解决 |
| --- | --- | --- |
| `ModuleNotFoundError: No module named 'requests'` | 包没装；装在了别的环境；名字拼错 | `uv add requests`，并用 `uv run` 运行 |
| `ImportError: cannot import name 'with_tx' from 'pricing'` | 模块找到了，但里面没有这个名字：拼错，或者循环导入 | 检查拼写；按下方提示排查循环导入 |
| `AttributeError: module 'random' has no attribute 'randint'` | 导入的是你自己同名的文件，而不是标准库 | 给自己的文件改名，删除 `__pycache__` |
| `ImportError: attempted relative import with no known parent package` | 直接运行了包里使用相对导入的模块 | 从包外导入它，或用 `python -m 包名.模块名` 运行 |

:::warning{title="循环导入"}
`a.py` 在顶层 `import b`，`b.py` 又在顶层 `import a`：先运行的那个模块还没执行完，另一个模块就来找它要名字，结果报出 `ImportError: cannot import name ... (most likely due to a circular import)`。最根本的解决办法是把两边都要用的代码提取到第三个模块 `c.py`，让 `a` 和 `b` 都只导入 `c`。
:::

## 标准库：不用安装就能用

Python 自带了大量模块，统称**标准库**，`import` 即可使用，不需要 `uv add`。入门阶段最常用的有这些：

| 模块 | 用来做什么 | 本站讲解 |
| --- | --- | --- |
| `pathlib` | 路径拼接、遍历目录、读写文件 | [pathlib](/learn/python/pathlib-files) |
| `csv`、`json` | 读写表格和 JSON 数据 | [读写 CSV 与 JSON](/learn/python/csv-json) |
| `datetime` | 日期、时间与时间差 | |
| `collections` | `Counter` 计数、`defaultdict` 分组 | [字典与集合](/learn/python/dict-set) |
| `math`、`statistics` | 取整、开方；平均数、中位数 | |
| `random` | 随机数、随机抽样 | |
| `re` | 正则表达式 | |
| `logging` | 记录运行日志 | [日志](/learn/python/logging) |

写代码之前先想一想“标准库有没有现成的”，往往能省下几十行代码，也少引入一个第三方依赖。

:::deep-dive{title="import 背后发生了什么"}
`import pricing` 大致分三步：

1. **查缓存**：先在字典 `sys.modules` 中查找 `"pricing"`。找到了就直接使用，这就是同一个模块只执行一次的原因。
2. **查找与加载**：缓存里没有，就按 `sys.path` 的顺序找到 `pricing.py`，创建一个新的模块对象，把它**先放进 `sys.modules`**，再执行文件里的全部顶层代码，执行过程中定义的函数和变量都成为这个模块对象的属性。
3. **绑定名字**：在当前文件中把名字 `pricing` 绑定到这个模块对象。`from pricing import with_tax` 则是取出模块对象的 `with_tax` 属性，绑定到当前文件的名字 `with_tax` 上。

第 2 步“先放进缓存、再执行”解释了循环导入的报错：`a` 执行到一半去导入 `b`，`b` 再导入 `a` 时，从缓存里拿到的是一个**还没执行完**的 `a`，它要的名字可能还没定义出来。

编译后的字节码会缓存在 `__pycache__` 目录中，文件名带有解释器版本，例如 `pricing.cpython-314.pyc`。源文件修改后，Python 会发现时间戳变化并重新编译，所以这个目录可以随时删除，也不应该提交到 Git。

**为什么推荐 `src` 布局？** 包直接放在项目根目录时，在根目录运行测试会通过“当前目录”导入源码，即使包的安装配置写错了，测试也照样通过；放进 `src/` 之后，必须真正安装（uv 会自动以可编辑方式安装项目）才能导入，打包配置的问题能更早暴露出来。
:::

## 在实战中练习

1. 新建 `text_tools.py`，写一个函数 `clean(s)`：去掉两端空白并转成小写；在文件底部加上 `if __name__ == "__main__":` 自测。再新建 `main.py` 导入并使用它，确认自测代码没有执行。
2. 把上面两个模块改造成包：建文件夹 `tools/`，放入 `__init__.py` 和 `text_tools.py`，在包外的 `main.py` 中用 `from tools.text_tools import clean` 导入。
3. 在 REPL 中执行 `import sys`，然后打印 `sys.path`，找出第三方包所在的 `site-packages` 目录。

下一节 [最小验证习惯](/learn/python/minimal-verification) 会给这些模块配上自动化测试，之后就可以挑战阶段综合实战 [网店结算器](/projects/py-case-checkout-calculator)。

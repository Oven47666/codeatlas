## 参数的几种写法一览

上一节的函数只用到了最基本的参数：调用时按顺序传值。实际项目中的函数往往有很多参数，其中一些大多数时候取同一个值，一些必须让调用方写清楚名字，还有一些数量不固定。Python 用下面几种写法应对这些需求：

| 写法 | 定义处的样子 | 调用处的样子 | 用来解决 |
| --- | --- | --- | --- |
| 普通参数 | `def f(a, b)` | `f(1, 2)` 或 `f(b=2, a=1)` | 最常见的必填输入 |
| 默认参数 | `def f(a, b=10)` | `f(1)` 或 `f(1, b=20)` | 大多数时候取同一个值的参数 |
| 可变位置参数 | `def f(*args)` | `f(1, 2, 3)` | 数量不固定的一串值 |
| 仅限关键字参数 | `def f(a, *, flag=False)` | `f(1, flag=True)` | 必须写出名字，防止传错位置 |
| 可变关键字参数 | `def f(**kwargs)` | `f(city="上海", vip=True)` | 数量和名字都不固定的选项 |

几种写法可以组合，但在定义处必须按这个顺序出现：**普通参数 → 默认参数 → `*args` → 仅限:term[关键字参数]{id=py-term-keyword-argument} → `**kwargs`**。

## 默认参数

给参数写上:term[默认值]{id=py-term-default-argument}，调用方不传时就用默认值：

```python
def total_price(prices, discount=1.0, shipping=0.0):
    return round(sum(prices) * discount + shipping, 2)

print(total_price([100, 50]))
print(total_price([100, 50], 0.9))
print(total_price([100, 50], shipping=8))
```

```text
150.0
135.0
158.0
```

第三次调用跳过了 `discount`，直接用名字指定 `shipping`。参数一多，用名字传参既不容易传错位置，读代码的人也一眼就知道 `8` 是什么。

### 最经典的陷阱：可变对象作默认值

“代码示例”区的 [可变对象作默认参数](#snippet-py-mutable-default) 展示了一个让无数人掉坑的现象：`def add_tag(tag, tags=[])` 第一次调用返回 `['新品']`，第二次调用竟然返回 `['新品', '促销']`。原因是**默认值只在 `def` 执行时计算一次**，之后每次调用用的都是同一个列表对象。可以直接看到这个被共享的默认值：

```python
def add_tag(tag, tags=[]):
    tags.append(tag)
    return tags

add_tag("新品")
add_tag("促销")
print(add_tag.__defaults__)
```

```text
(['新品', '促销'],)
```

`__defaults__` 保存着函数的默认值，两次调用追加的内容都留在了里面。正确写法是用 `None` 作为“没有传值”的标记，在函数体内每次新建一个列表：

```python
def add_tag(tag, tags=None):
    if tags is None:
        tags = []
    tags.append(tag)
    return tags
```

| 默认值 | 是否安全 | 原因 |
| --- | --- | --- |
| `0`、`1.0`、`"utf-8"`、`True`、`None`、元组 | 安全 | 不可变对象，没有人能改动它 |
| `[]`、`{}`、`set()` | 危险 | 可变对象，在多次调用之间共享 |
| `datetime.now()`、`time.time()` | 危险 | 只在定义时计算一次，之后永远是程序启动那一刻的时间 |

第三行的坑同样可以亲眼看到。`time.time()` 返回“现在”的时间戳（从 1970 年起过了多少秒），`time.sleep(0.1)` 让程序暂停 0.1 秒：

```python
import time

def make_log(msg, at=time.time()):        # 错误：默认值只在 def 时算一次
    return at

def make_log_ok(msg, at=None):            # 正确：每次调用时再取当前时间
    if at is None:
        at = time.time()
    return at

first = make_log("开始")
first_ok = make_log_ok("开始")
time.sleep(0.1)
print(make_log("0.1 秒后") == first)
print(make_log_ok("0.1 秒后") == first_ok)
```

```text
True
False
```

隔了 0.1 秒，错误写法拿到的时间却和第一次一模一样，因为它用的一直是 `def` 那一刻算好的值；改用 `None` 哨兵后，每次调用都重新取当前时间。

## 关键字参数与仅限关键字参数

调用时写成 `名字=值` 的参数叫**关键字参数**。在定义处的参数列表里放一个单独的 `*`，它后面的参数就**只能**用关键字传入：

```python
def export_report(path, *, overwrite=False, encoding="utf-8"):
    mode = "覆盖" if overwrite else "新建"
    return f"{mode} {path}（{encoding}）"

print(export_report("report.csv", overwrite=True))

try:
    export_report("report.csv", True)
except TypeError as err:
    print("TypeError:", err)
```

```text
覆盖 report.csv（utf-8）
TypeError: export_report() takes 1 positional argument but 2 were given
```

为什么要这样限制？试想调用处写的是 `export_report("report.csv", True)`，读代码的人根本看不出这个 `True` 是什么意思。**布尔开关和容易混淆的参数放在 `*` 后面**，强迫调用方写成 `overwrite=True`，代码自己就把意图说清楚了。

### 传错参数时的三种报错

| 报错的最后一行 | 原因 | 例子（`def ship(order_id, city, express=False)`） |
| --- | --- | --- |
| `missing 1 required positional argument: 'city'` | 少传了必填参数 | `ship("A3")` |
| `got an unexpected keyword argument 'fast'` | 参数名拼错，或者函数根本没有这个参数 | `ship("A4", "深圳", fast=True)` |
| `got multiple values for argument 'city'` | 同一个参数既按位置传了、又按名字传了 | `ship("A5", "深圳", city="北京")` |

这三种都是 `TypeError`，读懂最后一行就能直接定位问题。

## \*args 与 \*\*kwargs：收集任意数量的参数

有些函数事先不知道会收到几个值，例如“把任意多个金额加起来”。参数名前加一个星号，多余的**位置参数**会被收集成一个**元组**；加两个星号，多余的**关键字参数**会被收集成一个**字典**：

```python
def describe(*args, **kwargs):
    print(type(args).__name__, args)
    print(type(kwargs).__name__, kwargs)

describe(1, 2, city="上海")
```

```text
tuple (1, 2)
dict {'city': '上海'}
```

`args` 和 `kwargs` 只是约定俗成的名字，真正起作用的是星号，所以可以起更有意义的名字：

```python
def total(*amounts, discount=1.0):
    return round(sum(amounts) * discount, 2)

print(total(59.9, 35.5), total(100, 50, discount=0.9), total())
```

```text
95.4 135.0 0.0
```

注意 `discount` 写在 `*amounts` 后面，自动成为仅限关键字参数：前面的位置参数全都被 `amounts` 收走了，`discount` 只能用名字传入。“代码示例”区的 [收集任意数量的参数](#snippet-py-args-kwargs) 把 `*values` 和 `**context` 组合起来，写了一个可以附带任意上下文字段的日志函数。

### 调用时用星号“拆包”

星号在调用处的作用正好相反：把一个列表或元组**拆开**成多个位置参数，把一个字典拆开成多个关键字参数。

```python
def ship(order_id, city, express=False):
    return f"{order_id} 发往 {city}，加急：{express}"

row = ["A6", "杭州"]
options = {"express": True}
print(ship(*row, **options))
```

```text
A6 发往 杭州，加急：True
```

从文件或接口读到的一行数据常常就是一个列表或字典，用这种写法可以直接传给函数。

:::warning{title="**kwargs 会吞掉拼错的参数名"}
函数带有 `**kwargs` 时，调用方把 `discount` 拼成 `dicount` 也不会报错，这个值只是安安静静地进了 `kwargs` 字典，然后被忽略。所以只有在确实需要接收“任意选项”（例如原样转发给另一个函数、记录额外的日志字段）时才使用 `**kwargs`；参数是固定的几个时，老老实实把它们一个个写出来。
:::

:::tip{title="Python 3.8+：斜杠之前的参数只能按位置传"}
你在文档里可能见过 `def len(obj, /)` 这样的签名。斜杠 `/` 前面的参数**只能按位置传入**，写成 `len(obj=[1, 2])` 会报 `TypeError`。这一般是库作者为了将来能自由修改参数名而设置的，自己写代码时很少需要，读文档时认得即可。
:::

:::deep-dive{title="Python 如何把实参分配给形参"}
调用函数时，Python 按固定的步骤把实参填进形参：

1. 位置实参从左到右依次填入普通参数；多出来的位置实参，有 `*args` 就收进元组，没有就报 `takes N positional arguments but M were given`。
2. 关键字实参按名字填入对应参数；名字已经被位置实参占用就报 `got multiple values`；找不到这个名字，有 `**kwargs` 就收进字典，没有就报 `unexpected keyword argument`。
3. 仍然空着的参数用默认值补上；没有默认值的就报 `missing ... required argument`。

默认值保存在函数对象上：普通参数的默认值在元组 `f.__defaults__` 里，仅限关键字参数的默认值在字典 `f.__kwdefaults__` 里。它们在 `def` 语句执行时求值一次，之后每次调用都直接取用，这正是可变默认值会被“记住”的根本原因。

需要在程序里查看一个函数的完整签名时，可以用标准库 `inspect`：

```python
import inspect

def export_report(path, *, overwrite=False, encoding="utf-8"):
    return path

def add_tag(tag, tags=None):
    return tags

print(inspect.signature(export_report))
print(add_tag.__defaults__, export_report.__kwdefaults__)
```

```text
(path, *, overwrite=False, encoding='utf-8')
(None,) {'overwrite': False, 'encoding': 'utf-8'}
```

很多框架（例如 [FastAPI](/learn/python/fastapi)）正是靠读取函数签名，自动把网络请求里的参数填进你的函数。
:::

## 在实战中练习

1. 写一个函数 `make_greeting(name, *, polite=False)`：`polite=True` 时返回“您好，某某”，否则返回“嗨，某某”。试一下按位置传入 `True` 会看到什么报错。
2. 写一个函数 `average(*scores)`，没有传入任何分数时返回 `None`，否则返回平均分。
3. 找一段带有 `def f(x, items=[])` 的代码（或者自己写一个），连续调用三次并打印 `f.__defaults__`，然后用 `None` 哨兵改写。

下一节 [模块、包与导入](/learn/python/modules-imports) 将把写好的函数拆到独立的文件里，供多个脚本复用。

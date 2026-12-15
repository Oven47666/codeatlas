## 为什么要写函数

写到这里，你的脚本里可能已经出现了好几段几乎一样的代码：算一次折后总价，换一批商品再算一次。复制粘贴的问题不在于多打几行字，而在于**改的时候**：折扣规则一变，每一处都要找出来改，漏掉一处就是一个 Bug。

:term[函数]{id=py-term-function}把一段逻辑打包起来、起一个名字。之后只要“喊名字、给材料”，就能拿到结果：

```python
def total_price(prices, discount):
    """计算折后总价，保留两位小数。"""
    return round(sum(prices) * discount, 2)

monday = total_price([59.9, 128.0], 0.9)
tuesday = total_price([35.5], 0.8)
print(monday, tuesday)
```

```text
169.11 28.4
```

| 组成部分 | 本例中 | 作用 |
| --- | --- | --- |
| `def` | `def` | 告诉 Python：下面要定义一个函数 |
| 函数名 | `total_price` | 调用时用的名字，通常是动词或“动词_名词”，小写加下划线 |
| 参数 | `prices, discount` | 函数需要的输入，调用时由调用方提供 |
| 文档字符串 | `"""计算折后总价……"""` | 紧跟在 `def` 下一行的字符串，说明函数做什么；`help(total_price)` 会显示它 |
| 函数体 | 缩进的代码 | 真正干活的逻辑 |
| `return` | `return round(...)` | 把结果交还给调用方，同时结束函数 |

`def` 这一段只是**定义**，不会执行函数体；`total_price([59.9, 128.0], 0.9)` 才是**调用**，这时括号里的值依次交给参数 `prices` 和 `discount`，函数体从头执行到 `return`。

函数体里的 `round(sum(prices) * discount, 2)` 从里往外读：`sum(prices)` 把列表里的价格加起来（`59.9 + 128.0 = 187.9`），乘以折扣 `0.9`，再用 `round(..., 2)` 四舍五入保留 2 位小数，得到 `169.11`。

文档字符串写好之后，`help(函数名)` 就能把它显示出来（`help` 在 [第一个脚本](/learn/python/first-script) 中用过），调用的人不用翻源码也知道怎么用：

```python
def total_price(prices, discount=1.0):
    """计算折后总价，保留两位小数。"""
    return round(sum(prices) * discount, 2)

help(total_price)
```

```text
Help on function total_price in module __main__:

total_price(prices, discount=1.0)
    计算折后总价，保留两位小数。
```

`in module __main__` 表示这个函数定义在当前直接运行的脚本里；第二段是函数的“签名”，列出了参数和默认值。

## return 与 print：函数的输出

初学者最常见的困惑是：函数里已经 `print` 出了结果，为什么还要 `return`？“代码示例”区的 [计算折后总价](#snippet-py-func-return) 给出了答案：只 `print` 的函数，调用方拿到的是 `None`，结果无法继续参与比较、写进文件或者传给下一个函数。

| | `print(x)` | `return x` |
| --- | --- | --- |
| 给谁看 | 给**人**看，显示在终端 | 交给**调用它的代码** |
| 调用方能拿到值吗 | 不能，拿到的是 `None` | 能，可以赋值给变量继续使用 |
| 函数会结束吗 | 不会，继续往下执行 | 会，`return` 之后的代码不再执行 |

所以分工很明确：**函数负责计算并 `return`，打印交给最外层的调用代码。**

`return` 会立即结束函数，可以用来提前处理特殊情况，让后面的主逻辑少一层缩进。没有执行到任何 `return` 的函数，返回值是 `None`：

```python
def grade(score):
    if score < 0 or score > 100:
        return None              # 提前结束：分数不合法
    if score >= 60:
        return "及格"
    return "不及格"

def greet(name):
    print(f"你好，{name}")

print(grade(75), grade(30), grade(120))
result = greet("小明")
print(result)
```

```text
及格 不及格 None
你好，小明
None
```

`greet` 没有 `return` 语句，所以 `result` 是 `None`。如果你在调试时发现某个变量莫名其妙是 `None`，第一件事就是检查给它赋值的函数有没有 `return`。

## 参数：调用方提供的输入

定义函数时写的是:term[形参]{id=py-term-parameter}（占位用的名字），调用时传入的是**实参**（具体的值）。传参有两种方式：

| 方式 | 写法 | 匹配规则 | 适合 |
| --- | --- | --- | --- |
| 位置参数 | `total_price([100], 0.9)` | 按顺序一一对应 | 参数少、顺序一目了然 |
| 关键字参数 | `total_price(prices=[100], discount=0.9)` | 按名字对应，顺序随意 | 参数多，或者光看值看不出含义（如 `True`、`0.9`） |
| 混用 | `total_price([100], discount=0.9)` | 位置参数必须写在关键字参数前面 | 最常见 |

定义时还可以给参数一个**默认值**，例如 `def total_price(prices, discount=1.0)`，调用时不传 `discount` 就按原价计算。下面把三种传参方式和默认值各调用一次，结果完全一致或符合预期：

```python
def total_price(prices, discount=1.0):
    return round(sum(prices) * discount, 2)

print(total_price([100, 50], 0.9))                     # 位置参数：按顺序对上
print(total_price(discount=0.9, prices=[100, 50]))     # 关键字参数：顺序随意
print(total_price([100, 50], discount=0.9))            # 混用：位置在前，关键字在后
print(total_price([100, 50]))                          # 不传 discount：用默认值 1.0
```

```text
135.0
135.0
135.0
150.0
```

把位置参数写在关键字参数后面，Python 在运行前就会拒绝：`total_price(discount=0.9, [100, 50])` 报 `SyntaxError: positional argument follows keyword argument`。默认值、`*args`、`**kwargs` 等更灵活的写法在下一节 [参数进阶](/learn/python/function-params) 中讲解。

参数传进函数的是**对象本身**，而不是一份拷贝。如果传入的是列表这样的可变对象，函数里对它的修改会影响调用方：

```python
def add_item(cart, item):
    cart.append(item)

my_cart = ["键盘"]
add_item(my_cart, "鼠标")
print(my_cart)
```

```text
['键盘', '鼠标']
```

这有时正是你想要的效果，有时却是意外。如果函数不应该改动传入的数据，就在函数内部先复制一份，或者构造一个新列表返回。背后的原理见 [可变性、引用与深浅拷贝](/learn/python/mutability-copy)。

## 返回多个值

需要同时返回几个结果时，用逗号隔开写在 `return` 后面，调用处用 [元组解包](/learn/python/list-tuple) 一次接住（见“代码示例”区的 [一次返回多个值](#snippet-py-func-multi-return)）。`return a, b, c` 实际返回的是一个元组 `(a, b, c)`：

```python
def summarize(amounts):
    total = sum(amounts)
    return total, total / len(amounts), max(amounts)

result = summarize([120, 80, 100])
print(result)

total, avg, top = summarize([120, 80, 100])
print(total, avg, top)
```

```text
(300, 100.0, 120)
300 100.0 120
```

第一次调用用一个变量接住，看到的是:term[元组]{id=py-term-tuple}；第二次左边写三个变量，元组里的三个值按位置依次交给 `total`、`avg`、`top`。`max(amounts)` 是内置函数，取出最大的那个数。返回值超过三四个时，调用方很难记住每个位置的含义，这时改为返回字典，或者使用后面要学的 [dataclass](/learn/python/dataclasses)。

## 局部变量：函数是一个独立的房间

在函数内部赋值的变量是:term[局部变量]{id=py-term-local-variable}，只在这次调用中存在，函数结束就消失，也不会和外面的同名变量冲突。函数可以**读取**外面（模块顶层）的变量，但只要在函数里对某个名字赋值，Python 就把它当成局部变量：

```python
count = 0

def bump():
    count += 1               # 对 count 赋值，count 就成了局部变量

try:
    bump()
except UnboundLocalError as err:
    print(type(err).__name__, err)
```

```text
UnboundLocalError cannot access local variable 'count' where it is not associated with a value
```

`count += 1` 要先读取局部变量 `count` 的值，而这个局部变量还没有被赋过值，于是报错。虽然用 `global count` 声明之后可以修改外面的变量，但更好的做法是**把数据作为参数传进来，把新结果 `return` 出去**：

```python
def bump(count):
    return count + 1

count = 0
count = bump(count)
count = bump(count)
print(count)
```

```text
2
```

这样函数的结果只取决于它的参数：同样的输入永远得到同样的输出，可以单独测试，也不怕调用顺序变化。

:::warning{title="函数里尽量不要读写全局变量"}
函数的结果依赖某个全局变量当前的值时，同一个调用在不同时刻可能得到不同结果，排查起来非常痛苦；修改全局变量的函数还会悄悄影响程序的其他部分。常量（例如 `TAX_RATE = 0.06`，名字全大写表示不应修改）可以放在模块顶层供函数读取，其余数据一律通过参数传入。
:::

## 写好函数的四个习惯

| 习惯 | 做法 | 好处 |
| --- | --- | --- |
| 一个函数只做一件事 | 函数名里出现“和”（如 `load_and_clean_and_save`）就该拆开 | 每个函数都短小，容易读懂、容易复用 |
| 名字说清做什么 | `calc_shipping_fee` 而不是 `f1`、`process` | 调用处不用跳进函数也能读懂 |
| 写文档字符串 | 一句话说明输入、输出和特殊情况 | 自己和同事、AI 都能读懂约定 |
| 写完马上验证 | 用 `assert` 检查正常值和空输入 | 当场发现低级错误 |

“代码示例”区的 [写完函数顺手加类型标注与 3 行 assert 自检](#snippet-py-func-type-assert) 示范了最后一条：给参数标上类型，再用 3 行 `assert` 覆盖正常值、空列表和临界值。这套习惯在本章最后一节 [最小验证习惯](/learn/python/minimal-verification) 中会完整展开。

:::tip{title="让 AI 写函数时，先把“输入、输出、特殊情况”说清楚"}
“写一个计算运费的函数”得到的代码往往漏掉边界情况。换成“函数 `calc_shipping_fee(amount: float) -> float`：满 99 元包邮，不满收 8 元，金额为负数时抛出 ValueError”，生成的代码会准确得多，你也能直接按这三条写 `assert` 验收。
:::

:::deep-dive{title="函数也是对象：def 在运行时发生了什么"}
`def` 是一条会被执行的语句。Python 运行到 `def total_price(...)` 时，会创建一个**函数对象**，再把名字 `total_price` 绑定到它上面，和 `x = 1` 把名字绑定到整数对象是同一个道理。因此：

- 函数可以赋值给别的变量：`calc = total_price` 之后，`calc([100], 0.9)` 同样有效；
- 函数可以作为参数传给另一个函数：`sorted(items, key=len)` 中的 `len` 就是被传进去的函数；
- 函数可以放进字典，按名字查找后再调用，例如 `handlers = {"csv": read_csv, "json": read_json}`。

```python
def total_price(prices, discount):
    return round(sum(prices) * discount, 2)

calc = total_price
print(calc([100], 0.9))
print(sorted(["banana", "kiwi", "apple"], key=len))
print(type(total_price).__name__)
```

```text
90.0
['kiwi', 'apple', 'banana']
function
```

`type(total_price).__name__` 的值是 `'function'`，它和字符串、列表一样都是对象，这就是“函数是一等公民”的含义。

**每次调用都会创建一个新的“栈帧”**，用来存放这次调用的参数和局部变量；函数返回时栈帧被销毁，局部变量随之消失。函数 A 调用函数 B 时，B 的栈帧压在 A 的上面。程序出错时打印的 [Traceback](/learn/python/first-script) 就是把这一摞栈帧从下到上列出来，所以它能告诉你“是谁调用了谁”。

还有一个细节：参数的**默认值**是在 `def` 执行、也就是函数对象被创建的那一刻计算的，而不是每次调用时计算。这一点会在下一节引出 Python 最经典的陷阱之一。
:::

## 在实战中练习

1. 写一个函数 `bmi(weight_kg, height_m)`，返回保留一位小数的 BMI 值，再用两行 `assert` 检查一个正常值和一个你手算过的值。
2. 把下面这段只会打印的函数改成 `return` 结果，并在调用处打印：`def average(nums): print(sum(nums) / len(nums))`。想一想传入空列表会发生什么，再让它在这种情况下返回 `0`。
3. 写一个函数 `split_name(full_name)`，返回姓和名两个值（姓取第一个字），调用处用解包接住。

学完本章的四节，就可以挑战阶段综合实战 [网店结算器：把计价规则拆成函数与模块](/projects/py-case-checkout-calculator)。

## 列表和元组怎么选

处理数据时，最常见的情况是“一批同类的东西”：一串成绩、一批订单、一组文件名。Python 用:term[列表]{id=py-term-list}（`list`）和:term[元组]{id=py-term-tuple}（`tuple`）把多个值按顺序装在一起。两者都能按下标读取、切片、遍历，最大的区别只有一个：**列表可以修改，元组创建后不能修改。**

| | 列表 `list` | 元组 `tuple` |
| --- | --- | --- |
| 写法 | `[1, 2, 3]` | `(1, 2, 3)`，或省略括号 `1, 2, 3` |
| 能否增删改 | 能：`append`、`remove`、`items[0] = x` | 不能，修改会报 `TypeError` |
| 典型含义 | 一批**同类**数据，数量会变：购物车里的商品、待处理的文件 | 一条**结构固定**的记录，每个位置含义不同：坐标 `(x, y)`、数据库的一行 `(编号, 城市, 金额)` |
| 能否当字典的键 | 不能 | 元素都不可变时可以 |
| 常见来源 | 自己逐步收集的结果 | 函数一次返回多个值、`dict.items()` 的每一项 |

一句话：**数量会变、要增删的用列表；一组含义固定、不该被改的值用元组。**

## 列表：增删改查，一个方法一个例子

列表的方法和字符串一样用 `列表.方法名(参数)` 调用，但有一个关键区别：字符串不可变，方法总是返回新字符串；**列表可变，大部分方法直接修改列表本身（叫“原地修改”），返回值是 `None`**（表示“什么也没有”）。所以列表方法通常单独写一行，不用变量去接。

下面按“加、删、改、查、排”五类逐个演示，每段都可以直接运行。

### 加元素：append()、extend()、insert()

- `append(x)`：把 `x` 加到**末尾**，一次加 1 个；
- `extend(另一个列表)`：把另一个列表里的元素**逐个**加到末尾；
- `insert(i, x)`：把 `x` 插到下标 `i` 的位置，原来在那里及后面的元素依次往后挪。

```python
cart = ["键盘", "鼠标"]
cart.append("耳机")
print(cart)
cart.extend(["显示器", "支架"])
print(cart)
cart.insert(1, "鼠标垫")
print(cart)
```

```text
['键盘', '鼠标', '耳机']
['键盘', '鼠标', '耳机', '显示器', '支架']
['键盘', '鼠标垫', '鼠标', '耳机', '显示器', '支架']
```

`append` 和 `extend` 很容易混用。`append` 把参数**整体**作为一个元素放进去，传入一个列表就会得到嵌套列表：

```python
a = [1, 2]
b = [1, 2]
a.append([3, 4])
b.extend([3, 4])
print(a, b)
```

```text
[1, 2, [3, 4]] [1, 2, 3, 4]
```

### 删元素：pop()、remove()、clear()

- `pop()`：删除**最后一个**元素，并把它返回给你；`pop(i)` 删除下标 `i` 处的元素并返回它；
- `remove(x)`：按**值**删除，删掉**第一个**等于 `x` 的元素，返回 `None`；
- `clear()`：清空整个列表。

```python
cart = ["键盘", "鼠标", "耳机", "鼠标"]
last = cart.pop()
print(last, cart)
first = cart.pop(0)
print(first, cart)
cart.remove("耳机")
print(cart)
cart.clear()
print(cart)
```

```text
鼠标 ['键盘', '鼠标', '耳机']
键盘 ['鼠标', '耳机']
['鼠标']
[]
```

怎么选：知道**位置**、还要用到被删的元素时用 `pop`（例如排队任务“取出第一个来处理”）；只知道**值**时用 `remove`。`remove` 一个不存在的值会报错：

```python
cart = ["键盘"]
cart.remove("耳机")
```

```text
Traceback (most recent call last):
  File "report.py", line 2, in <module>
    cart.remove("耳机")
    ~~~~~~~~~~~^^^^^^^^
ValueError: list.remove(x): x not in list
```

不确定在不在时，先用下面的 `in` 判断一下再删。

### 改元素：按下标赋值

列表可以直接用 `列表[下标] = 新值` 改掉某个位置的元素，负数下标同样有效：

```python
scores = [88, 92, 75]
scores[2] = 80
scores[-1] += 5
print(scores)
```

```text
[88, 92, 85]
```

`scores[-1] += 5` 是 `scores[-1] = scores[-1] + 5` 的简写。下标超出范围时报 `IndexError: list assignment index out of range`，想在末尾加元素要用 `append`，不能写 `scores[3] = 60`。

### 查元素：len()、in、index()、count()

- `len(items)`：一共有几个元素（和字符串一样，是函数不是方法）；
- `x in items`：有没有这个值，结果是 `True` / `False`；
- `items.index(x)`：**第一个**等于 `x` 的元素在哪个下标；
- `items.count(x)`：等于 `x` 的元素一共有几个，一个都没有时返回 `0`。

```python
tags = ["退款", "物流", "退款", "催单"]
print(len(tags))
print("物流" in tags, "发票" in tags)
print(tags.index("退款"))
print(tags.count("退款"))
print(tags.count("发票"))
```

```text
4
True False
0
2
0
```

`count` 找不到时安静地返回 `0`，`index` 找不到时却会报 `ValueError: list.index(x): x not in list`。所以只想知道“有没有”时用 `in`，确实需要位置时才用 `index`。

### 排序与反转：sort()、reverse()

- `sort()`：从小到大原地排序；`sort(reverse=True)` 从大到小；
- `reverse()`：把**现有顺序**倒过来，不比较大小。

```python
nums = [30, 10, 20]
nums.sort()
print(nums)
nums.sort(reverse=True)
print(nums)

steps = ["下单", "付款", "发货"]
steps.reverse()
print(steps)

result = steps.sort()
print(result)
```

```text
[10, 20, 30]
[30, 20, 10]
['发货', '付款', '下单']
None
```

最后两行就是“原地修改返回 `None`”的直接证据：`steps.sort()` 已经把 `steps` 排好了，但交给 `result` 的是 `None`。排序还有一个不改原列表的版本 `sorted()`，下面的“排序”一节专门对比。

### 一张表回顾

| 方法 | 作用 | 返回值 | 例子（每行都从 `x = [3, 1, 3, 2]` 开始） → 之后的 `x` |
| --- | --- | --- | --- |
| `append(v)` | 末尾加 1 个元素 | `None` | `x.append(5)` → `[3, 1, 3, 2, 5]` |
| `extend(列表)` | 末尾逐个加多个元素 | `None` | `x.extend([5, 6])` → `[3, 1, 3, 2, 5, 6]` |
| `insert(i, v)` | 插到下标 `i` | `None` | `x.insert(0, 9)` → `[9, 3, 1, 3, 2]` |
| `pop()` / `pop(i)` | 删末尾 / 下标 `i`，并返回它 | 被删的元素 | `x.pop()` 返回 `2` → `[3, 1, 3]` |
| `remove(v)` | 删第一个等于 `v` 的，没有就报错 | `None` | `x.remove(3)` → `[1, 3, 2]` |
| `clear()` | 清空 | `None` | `x.clear()` → `[]` |
| `index(v)` | 第一个 `v` 的下标，没有就报错 | 整数 | `x.index(1)` 返回 `1` |
| `count(v)` | `v` 出现几次 | 整数 | `x.count(3)` 返回 `2` |
| `sort()` | 原地从小到大排 | `None` | `x.sort()` → `[1, 2, 3, 3]` |
| `reverse()` | 原地倒序 | `None` | `x.reverse()` → `[2, 3, 1, 3]` |

“代码示例”区的 [列表的增删查与切片](#snippet-py-list-ops) 把这些操作放在了同一段代码里，可以对照输出逐行推演一遍。

## 切片：取出一段

列表的切片规则和 [字符串](/learn/python/strings) 完全一样：`items[起点:终点:步长]`，包含起点、不包含终点，负数下标从末尾数起。

| 写法 | 含义 | `[10, 20, 30, 40, 50]` 的结果 |
| --- | --- | --- |
| `items[1:3]` | 下标 1 到 2 | `[20, 30]` |
| `items[:2]` | 前 2 个 | `[10, 20]` |
| `items[-2:]` | 最后 2 个 | `[40, 50]` |
| `items[::2]` | 每隔一个取一个 | `[10, 30, 50]` |
| `items[::-1]` | 倒序 | `[50, 40, 30, 20, 10]` |
| `items[:]` | 整个列表 | 一份新的副本 |

列表切片生成**新的外层列表**。替换外层元素不会改变原列表。内部对象仍可能共享，例如 `a = [[1]]`、`b = a[:]` 后调用 `b[0].append(2)`，两边都会看到 `[[1, 2]]`。下面先看替换元素的情况。

```python
nums = [10, 20, 30, 40, 50]
top3 = nums[:3]
top3[0] = 99
print(nums, top3)
```

```text
[10, 20, 30, 40, 50] [99, 20, 30]
```

这和直接赋值不同。`copy = nums` 只是给同一个列表多贴了一张标签，通过 `copy` 修改，`nums` 也会跟着变。两者的区别在 [可变性、引用与深浅拷贝](/learn/python/mutability-copy) 中会详细讲解。

## 排序：sorted 与 list.sort

| | `sorted(items)` | `items.sort()` |
| --- | --- | --- |
| 原列表 | 不变 | 被改成排好序的样子 |
| 返回值 | 排好序的**新列表** | `None` |
| 能排什么 | 任何可迭代对象：元组、字符串、字典的键 | 只有列表 |
| 什么时候用 | 还需要原来的顺序，或者要把结果赋给变量 | 确定不再需要原顺序，单独写一行 |

“代码示例”区的 [按价格排序商品](#snippet-py-sort-by-key) 演示了最常见的错误：写成 `by_price = products.sort(...)`，`by_price` 拿到的是 `None`。

先看两者的区别：

```python
prices = [199, 59, 899]
new_list = sorted(prices)
print(new_list, prices)

result = prices.sort()
print(result, prices)
```

```text
[59, 199, 899] [199, 59, 899]
None [59, 199, 899]
```

两个关键参数，`sorted` 和 `sort` 都支持：

- `reverse=True`：从大到小排。
- `key`：一个函数，告诉 Python “比较之前，先把每个元素变成什么”。`key=len` 表示先求每个元素的长度，再按长度排：

```python
words = ["banana", "kiwi", "apple"]
print(sorted(words))
print(sorted(words, key=len))
print(sorted(words, key=len, reverse=True))
```

```text
['apple', 'banana', 'kiwi']
['kiwi', 'apple', 'banana']
['banana', 'apple', 'kiwi']
```

第一行按字母顺序；第二行按长度（kiwi 4 个字母、apple 5 个、banana 6 个）；第三行按长度从长到短。

想按元组的某一项排序时，常用 `lambda` 现场写一个小函数。`lambda p: p[1]` 读作“给我一个 `p`，返回 `p[1]`”，作用和下一章要学的 `def get_price(p): return p[1]` 完全相同，只是写在一行里、不用起名字：

```python
products = [("键盘", 199), ("鼠标", 59), ("耳机", 899)]
print(sorted(products, key=lambda p: p[1]))
```

```text
[('鼠标', 59), ('键盘', 199), ('耳机', 899)]
```

需要按多个条件排序时，让 `key` 返回一个元组。元组会先比较第一项，相同再比较第二项。下面按评分从高到低、评分相同时按价格从低到高排列（数字前加负号，就能在升序排序中实现“从高到低”）：

```python
products = [("键盘", 199, 4.8), ("鼠标", 59, 4.6), ("耳机", 899, 4.8), ("支架", 129, 4.5)]
ranked = sorted(products, key=lambda p: (-p[2], p[1]))
for name, price, rating in ranked:
    print(name, price, rating)
```

```text
键盘 199 4.8
耳机 899 4.8
鼠标 59 4.6
支架 129 4.5
```

## 元组：一条结构固定的记录

元组的每个位置通常有固定的含义，读取时最常用的方式是:term[解包]{id=py-term-unpacking}：一次把每个位置的值交给一个变量。

```python
record = ("A1001", "上海", 120.0)
order_id, city, amount = record          # 解包：变量个数要和元素个数一致
first, *rest = [1, 2, 3, 4]              # 带星号的变量接收“剩下的所有元素”
a, b = 1, 2
a, b = b, a                              # 交换两个变量

print(order_id, city, amount)
print(first, rest, a, b)
print(type((5)).__name__, type((5,)).__name__)

try:
    record[2] = 99.0
except TypeError as err:
    print("TypeError:", err)
```

```text
A1001 上海 120.0
1 [2, 3, 4] 2 1
int tuple
TypeError: 'tuple' object does not support item assignment
```

这段代码里有两处新写法，先说明白：

- `type(x).__name__`：`type(x)` 得到类型，`.__name__` 取出类型的名字（`'int'`、`'tuple'`），打印出来更简洁；
- `try: ... except TypeError as err: ...`：处理:term[异常]{id=py-term-exception}（运行中出的错）的写法。先“试着”执行 `try` 下面的代码，如果出了 `TypeError` 这种错，不让程序崩溃，而是执行 `except` 下面的代码，`err` 里装着错误说明。这里用它把“元组不能修改”的报错打印出来，完整用法在 [异常处理](/learn/python/exceptions) 中讲。

第三行输出说明了一个细节：**决定元组的是逗号，不是括号。** `(5)` 只是带括号的数字 5，只有一个元素的元组必须写成 `(5,)`。

元组不能增删改，所以只有两个方法：`count(x)` 和 `index(x)`，用法和列表完全一样，例如 `("上海", "北京", "上海").count("上海")` 返回 `2`。

你其实已经在用元组了：上一阶段的 `for no, fruit in enumerate(fruits, start=1)` 里，`enumerate` 每次给出的就是一个 `(序号, 元素)` 元组，再解包给 `no` 和 `fruit`。用 `list(...)` 把它全部展开就能看到：

```python
fruits = ["苹果", "香蕉"]
print(list(enumerate(fruits, start=1)))
```

```text
[(1, '苹果'), (2, '香蕉')]
```

下一节字典的 `d.items()` 也是这样，每次给出一个 `(键, 值)` 元组；下一章的函数可以用 `return 总数, 平均值` 一次返回两个值，返回的同样是元组。

:::warning{title="不要用乘法创建嵌套列表"}
想创建一个 3×3 的表格，写成 `[[0] * 3] * 3` 看起来没问题，但外层的乘法只是把**同一个内层列表**复制了三次引用。修改其中一行，三行会同时变化：

```python
grid_bad = [[0] * 3] * 3
grid_bad[0][0] = 1
grid_good = [[0] * 3 for _ in range(3)]
grid_good[0][0] = 1
print(grid_bad)
print(grid_good)
```

```text
[[1, 0, 0], [1, 0, 0], [1, 0, 0]]
[[1, 0, 0], [0, 0, 0], [0, 0, 0]]
```

`grid_good` 的写法是 [推导式](/learn/python/comprehensions)：`for _ in range(3)` 每循环一次就新建一个 `[0, 0, 0]`，三行互相独立。`[0] * 3` 本身没有问题，因为数字 0 不可变。
:::

:::deep-dive{title="列表的底层：动态数组与各操作的耗时"}
CPython 的列表是一个**动态数组**：内存中一段连续的空间，依次存放指向各个元素对象的引用（指针）。这个结构决定了不同操作的速度：

| 操作 | 时间复杂度 | 原因 |
| --- | --- | --- |
| `items[i]` 读写 | O(1) | 根据下标直接算出地址 |
| `append(x)`、`pop()` | 均摊 O(1) | 只动末尾；空间不够时一次多申请一些，偶尔扩容 |
| `insert(0, x)`、`pop(0)` | O(n) | 后面的所有元素都要挪一格 |
| `x in items`、`index(x)`、`remove(x)` | O(n) | 只能从头逐个比较 |
| `sorted`、`sort` | O(n log n) | Timsort 算法 |

两个实用结论：

1. 需要频繁在**开头**插入或删除（例如排队处理任务），改用 `collections.deque`，它两端的操作都是 O(1)。
2. 需要频繁判断“某个值在不在里面”，先转成 [集合](/learn/python/dict-set)。

Python 的排序是**稳定**的：比较结果相等的元素，排序后保持原来的先后顺序。所以多条件排序也可以分两次完成：先按次要条件排，再按主要条件排。

元组的“不可变”指的是**每个位置存放的引用不能换**。如果某个位置放的是一个列表，这个列表本身仍然可以修改：`t = ([1], 2)` 之后执行 `t[0].append(3)` 是合法的，`t` 变成 `([1, 3], 2)`。正因为如此，包含列表的元组不可哈希，不能当字典的键。
:::

## 在实战中练习

1. 建一个空列表 `todo`，依次 `append` 三件事，用 `pop(0)` 取出第一件“完成”，打印剩下的待办和完成的那一件。
2. 有一组学生记录 `[("小明", 88), ("小红", 95), ("小刚", 88)]`，先按分数从高到低排序；分数相同的按姓名排序。分别用 `sorted` 和 `list.sort` 各写一次，观察两者的返回值。
3. 把“元组”一节中的 `record` 改成列表，再执行一次 `record[2] = 99.0`，对比结果。

学完下一节 [字典与集合](/learn/python/dict-set) 后，就可以挑战本阶段的综合实战 [客服工单关键词统计](/projects/py-case-ticket-keywords)。

## 分支判断：`if / elif / else` 的顺序与边界

程序之所以能自动处理成千上万条数据，靠的就是两样控制流工具：**按条件走不同分支（`if`）**和**对一批数据重复执行动作（`for` / `while`）**。Python 不用花括号 `{}` 划分代码块，而是强制使用 **4 个空格:term[缩进]{id=py-term-indent}**：缩进相同的连续语句属于同一个分支或:term[循环]{id=py-term-loop}体。

多分支判断遵循“**自上而下、命中即停**”规则（见“代码示例”区 [多分支判断：成绩分级](#snippet-py-if-grade)）。写区间阶梯判断时，阈值必须按同一方向单调排列（从最严到最宽），并且**特别留心临界点是 `>` 还是 `>=`**：

```python
amounts = [0, 98.9, 99.0, 250.0]

for amount in amounts:
    if amount <= 0:
        tag = "无效或零元单"
    elif amount < 99:
        tag = "需付 8 元运费"
    elif amount < 200:
        tag = "包邮普通单"
    else:
        tag = "包邮大额单"
    print(f"{amount:>6.1f} -> {tag}")
```

```text
   0.0 -> 无效或零元单
  98.9 -> 需付 8 元运费
  99.0 -> 包邮普通单
 250.0 -> 包邮大额单
```

这段代码的结构：`if 条件:` 后面跟冒号，下一行缩进 4 个空格写“条件成立时做什么”；`elif`（else if 的缩写）是“否则，如果……”；`else:` 是“以上都不成立时”。`f"{amount:>6.1f}"` 是上一课的格式说明：右对齐占 6 格、保留 1 位小数。

## 写条件：比较运算符与 and / or / not

`if` 后面的“条件”，就是一个结果为 `True` 或 `False` 的表达式，也就是:term[布尔值]{id=py-term-bool}。写条件靠两类运算符。

### 比较运算符：比出一个 True 或 False

| 运算符 | 含义 | 例子（设 `amount = 120`） | 结果 |
| --- | --- | --- | --- |
| `==` | 等于（两个等号；一个 `=` 是赋值） | `amount == 120` | `True` |
| `!=` | 不等于 | `amount != 120` | `False` |
| `>`、`<` | 大于、小于 | `amount > 100`、`amount < 100` | `True`、`False` |
| `>=`、`<=` | 大于等于、小于等于 | `amount >= 120`、`amount <= 99` | `True`、`False` |
| `in` / `not in` | 包含 / 不包含 | `"上" in "上海"`、`4 not in [1, 2, 3]` | `True`、`True` |
| `is` / `is not` | 是不是同一个对象，**只用来判断 `None`** | `amount is None` | `False` |

```python
amount = 120
print(amount == 120, amount != 120)
print(amount > 100, amount < 100, amount >= 120, amount <= 99)
print("上" in "上海", 4 not in [1, 2, 3], amount is None)
print("paid" == "Paid", "apple" < "banana")
```

```text
True False
True False True False
True True False
False True
```

最后一行：字符串比较区分大小写，所以 `"paid" == "Paid"` 是 `False`；字符串也能比大小，按字母（字符编码）顺序逐个比较，`"apple"` 排在 `"banana"` 前面。

### 逻辑运算符：把几个条件组合起来

| 运算符 | 规则 | 例子 | 结果 |
| --- | --- | --- | --- |
| `and` | 两边**都**为真，结果才为真 | `True and False` | `False` |
| `or` | **有一边**为真，结果就为真 | `True or False` | `True` |
| `not` | 取反：真变假，假变真 | `not True` | `False` |

```python
amount = 120
status = "paid"
print(amount >= 99 and status == "paid")
print(amount >= 200 and status == "paid")
print(amount >= 200 or status == "paid")
print(not status == "paid")

text = ""
print(not text)
```

```text
True
False
True
False
True
```

逐行看：120 满 99 且已支付，`and` 两边都真；120 不满 200，`and` 一边为假整体就假；`or` 只要已支付这一边为真就为真；`not` 把 `True` 取反成 `False`。最后两行用到上一课的真值规则：空字符串 `""` 算假，`not ""` 就是 `True`，所以 `if not text:` 是“如果文本是空的”的地道写法，本课后面的例子会用到。

### 链式比较与条件表达式

Python 还支持比较运算符**链式书写**与简洁的**条件表达式**：

- 链式比较：`0 <= discount <= 1` 等价于 `discount >= 0 and discount <= 1`，中间变量只求值一次，更接近数学写法；
- 单行条件表达式：`A if 条件 else B`，条件成立取 `A`，否则取 `B`。仅限一句话能看懂的二选一赋值，三层以上请老实写 `if / elif / else`。

```python
discount = 0.85
print(0 <= discount <= 1)
print(0 <= 1.2 <= 1)

status = "refunded"
label = "已支付" if status == "paid" else "未完成"
print(label)
```

```text
True
False
未完成
```

## `for` 与 `while` 怎么选

| 对比维度 | `for` 循环 | `while` 循环 |
| --- | --- | --- |
| 适用场景 | 遍历已知序列、文件每一行、固定次数 `range(n)` | **事先不知道要循环多少次**（轮询状态、退避重试、读取流直到结束） |
| 死循环风险 | 极低（可迭代对象耗尽即自动结束） | 高（忘记更新条件变量就会无限卡死） |
| Python 习惯用法 | **占日常循环的 90% 以上**，直接拿元素本身 | 配合最大尝试次数上限（如 `attempt < max_retries`）使用 |

### `for` 的基本形状与 `range()`

`for 变量 in 一串数据:` 每一轮从数据里取出下一个值交给变量，再执行下面缩进的代码，取完就自动结束。要“重复固定次数”时，用 `range()` 生成一串整数：

| 写法 | 生成的数 | 记法 |
| --- | --- | --- |
| `range(5)` | `0, 1, 2, 3, 4` | 从 0 开始，**不含** 5，共 5 个 |
| `range(1, 6)` | `1, 2, 3, 4, 5` | 从 1 开始，不含 6（左闭右开，和切片一样） |
| `range(0, 10, 3)` | `0, 3, 6, 9` | 第三个数是步长：每次加 3 |

```python
print(list(range(5)))
print(list(range(1, 6)))
print(list(range(0, 10, 3)))

for i in range(3):
    print("第", i + 1, "次")
```

```text
[0, 1, 2, 3, 4]
[1, 2, 3, 4, 5]
[0, 3, 6, 9]
第 1 次
第 2 次
第 3 次
```

`range` 不会一次性生成所有数，`list(...)` 把它展开成列表只是为了打印出来看。

### `while` 的基本形状

`while 条件:` 在条件为真时反复执行下面的代码，每执行完一轮回到开头重新判断。循环体里**必须有一行让条件最终变假**，否则永远停不下来：

```python
attempt = 0
max_retries = 3
while attempt < max_retries:
    attempt += 1
    print("第", attempt, "次尝试连接")
print("结束，共尝试", attempt, "次")
```

```text
第 1 次尝试连接
第 2 次尝试连接
第 3 次尝试连接
结束，共尝试 3 次
```

`attempt += 1` 是 `attempt = attempt + 1` 的简写，同理还有 `-=`、`*=`。正是这一行让 `attempt` 一路涨到 3，条件 `3 < 3` 变假，循环结束。

### 告别 `range(len(...))`：用 `enumerate` 与 `zip`

从 C 或 Java 转过来的学习者最爱写 `for i in range(len(items)):`，再在里面用 `items[i]` 取元素。在 Python 里这是典型反模式（对比见“代码示例”区 [同时需要序号和元素](#snippet-py-loop-index)）：

| 需求 | Python 地道写法 | 说明 |
| --- | --- | --- |
| 只要每个元素 | `for item in items:` | 最干净，零下标差一错误 |
| 同时要行号/序号与元素 | `for no, item in enumerate(items, start=1):` | `start=1` 直接生成从 1 开始的人类可读序号（速查见 [带索引与并行遍历](/cheatsheets#cs-py-cs-iterate)） |
| 并行遍历两个等长列表 | `for city, sale in zip(cities, sales, strict=True):` | Python 3.10+ 传 `strict=True`：两边长度不一致时立刻报错，防止静默丢尾部数据 |
| 倒序遍历 | `for item in reversed(items):` | 不复制原列表，反向逐个取出 |

逐个看。`enumerate` 每一轮同时给出“序号”和“元素”，`for no, city in ...` 用两个变量分别接住：

```python
cities = ["上海", "北京", "深圳"]
for no, city in enumerate(cities, start=1):
    print(no, city)
```

```text
1 上海
2 北京
3 深圳
```

`zip` 把两个列表按位置配对，第一轮取两边的第 0 个，第二轮取第 1 个，以此类推：

```python
cities = ["上海", "北京", "深圳"]
totals = [120.0, 284.5, 230.0]
for city, total in zip(cities, totals):
    print(city, total)
```

```text
上海 120.0
北京 284.5
深圳 230.0
```

两个列表长度不一样时，不加 `strict=True` 的 `zip` 会在短的那边用完时**悄悄停下**，多出来的数据被丢掉也没有任何提示；加上 `strict=True` 就会直接报错，让你发现数据少了一项：

```python
for city, total in zip(["上海", "北京"], [120.0], strict=True):
    print(city, total)
```

```text
上海 120.0
Traceback (most recent call last):
  File "report.py", line 1, in <module>
    for city, total in zip(["上海", "北京"], [120.0], strict=True):
                       ~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
ValueError: zip() argument 2 is shorter than argument 1
```

`reversed` 从最后一个往前取，不改变原列表：

```python
steps = ["下单", "付款", "发货"]
for step in reversed(steps):
    print(step)
print(steps)
```

```text
发货
付款
下单
['下单', '付款', '发货']
```

四种写法可以组合。下面用 `enumerate` 包住 `zip`，同时拿到名次、城市和金额；`(city, total)` 外面的括号表示 `zip` 给出的这一对再拆成两个变量：

```python
cities = ["上海", "北京", "深圳"]
totals = [120.0, 284.5, 230.0]

for rank, (city, total) in enumerate(zip(cities, totals, strict=True), start=1):
    print(f"第 {rank} 名：{city} {total:.2f} 元")
```

```text
第 1 名：上海 120.00 元
第 2 名：北京 284.50 元
第 3 名：深圳 230.00 元
```

## 控制循环节奏：`break`、`continue` 与累加器模式

在循环内部（演示见“代码示例”区 [break、continue 与 while](#snippet-py-loop-control)）：

- **`continue`**：立即**跳过本轮**剩余语句，直接进入下一轮元素（常用于在循环开头尽早过滤掉注释行、空行或未支付订单，减少多层 `if` 缩进嵌套，又称“卫语句”模式）；
- **`break`**：立即**终止整个循环**，跳到循环体之后的第一条语句（常用于找到第一个满足条件的目标后提前收工）。

```python
records = ["", "# 导出表头", "A001,120.0", "BROKEN_LINE", "A002,85.5"]
valid_total = 0.0

for line in records:
    text = line.strip()
    if not text or text.startswith("#"):
        continue                        # 卫语句：空行与注释直接跳过，下面无需再缩进一层
    if "," not in text:
        print("发现损坏行，中止批次:", text)
        break
    _, amount_str = text.split(",", maxsplit=1)
    valid_total += float(amount_str)

print(f"中止前已累计: {valid_total:.2f}")
```

```text
发现损坏行，中止批次: BROKEN_LINE
中止前已累计: 120.00
```

逐段看这个循环：

- `if not text or text.startswith("#"):`：文本为空，**或者**以 `#` 开头（注释行），就 `continue` 跳过这一行；
- `if "," not in text:`：这一行里没有逗号，说明格式坏了，打印出来后 `break` 结束整个循环，后面的 `A002` 不再处理；
- `_, amount_str = text.split(",", maxsplit=1)`：`split` 切出两段，左边写两个变量一次接住（这叫“解包”，阶段 3 的 [列表与元组](/learn/python/list-tuple) 细讲）。第一段订单号这里用不到，惯例用 `_` 当变量名，表示“这个值我不要”；
- `valid_total += float(amount_str)`：把金额文本转成小数，累加到循环外面准备好的 `valid_total` 上。

:::warning{title="绝不要在 for 循环里原地删除正在遍历的列表元素！"}
:term[列表]{id=py-term-list}底层是连续数组。当你在 `for x in nums:` 中执行 `nums.remove(x)` 时，后面的所有元素都会集体往前挪一格填补空位，而循环的内部游标却继续往后走一步——**紧挨着被删元素的下一个元素就会被静默跳过**！看下面的铁证：
:::

```python
# 错误示范：试图删掉所有负数，结果 -2 被漏删了！
nums_bad = [10, -1, -2, 20]
for n in nums_bad:
    if n < 0:
        nums_bad.remove(n)
print("原地删除漏网之鱼:", nums_bad)

# 正确做法：构造只保留合法元素的新列表
nums_good = [10, -1, -2, 20]
nums_good = [n for n in nums_good if n >= 0]
print("生成新列表干净彻底:", nums_good)
```

```text
原地删除漏网之鱼: [10, -2, 20]
生成新列表干净彻底: [10, 20]
```

正确做法里的 `[n for n in nums_good if n >= 0]` 叫列表推导式，读作“从 `nums_good` 里取出每个 `n`，只留下 `n >= 0` 的，组成一个新列表”。它是“建空列表、循环、满足条件就 `append`”的简写，阶段 3 的 [推导式](/learn/python/comprehensions) 会专门讲；现在也可以用你已经会的写法完成同样的事：先建 `result = []`，循环里 `if n >= 0: result.append(n)`。

:::tip{title="写 while 循环的防死锁铁律"}
但凡写 `while`（尤其是在网络轮询或大模型调用中），养成习惯加上一个**最大迭代护栏计数器**（例如 `steps < 1000`），避免条件判断出现意料之外的边界时把服务器 CPU 跑死在 100%。
:::

:::deep-dive{title="短路求值、for...else 语法与迭代协议"}
1. **`and` 与 `or` 的短路求值（Short-circuit Evaluation）**：
   - `A and B`：如果 `A` 已经为假，Python **根本不会执行 `B`**（所以写 `if user is not None and user.is_active:` 绝对安全，不会在 `None` 上报 `AttributeError`）；
   - `A or B`：如果 `A` 已经为真，直接返回 `A` 的原值，不执行 `B`。注意它们返回的是**决定结果的那一个操作数原值**，而不一定转成 `True / False`。
2. **鲜为人知的 `for ... else`**：
   Python 的 `for` 和 `while` 后面都可以接一个 `else:` 块——它的含义容易猜反，其实应该理解成 **`nobreak`（如果循环自然走完、途中没有触发过 `break`，就执行 `else`）**。在“搜索目标元素，找遍全程都没触发 `break` 时报告未找到”的场景下能省掉一个布尔标志变量 `found = False`：
   ```python
   target = "A999"
   for order_id in ["A001", "A002", "A003"]:
       if order_id == target:
           print("命中目标:", order_id)
           break
   else:
       print("遍历完毕，未找到订单:", target)
   ```
3. **`range(10_000_000)` 为什么不占内存？**
   `range` 不是列表，而是一个惰性序列对象：它只保存 `start`、`stop`、`step` 三个整数，不管范围是一百还是一亿，占用的内存都只有几十个字节，每次循环按需算出下一个数。这一“按需产出”的思想在全知识轨道的 [迭代器与生成器](/learn/python/generators) 中会发挥巨大威力。
:::

## 在实战中练习

现在你已经集齐了变量、类型转换、字符串与分支循环，立刻打开本节绑定的首个实战案例 [社区团购日结：按状态统计订单](/projects/py-case-order-summary) 动手编码吧！重点体会两件事：

1. 累加器（`paid_count`、`paid_total`）必须在循环**外部**初始化；
2. 寻找最大值时把初始哨兵设为 `top_order = None`（而不是设为 `0`），并核对案例页新增的**脏数据边界清单**（当全天 0 笔成交或混入 `refunded` 状态时程序是否依然稳健）。

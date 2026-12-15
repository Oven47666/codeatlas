## 推导式：由一个序列生成另一个序列

处理数据时，有一类循环出现得极其频繁：**建一个空列表，遍历原数据，满足条件的处理一下追加进去。**“代码示例”区的 [筛选已支付订单的编号](#snippet-py-comp-rewrite) 把这种四行循环和一行:term[推导式]{id=py-term-comprehension}放在一起对比，两者结果完全相同。

推导式的结构是固定的，按“取什么、从哪里取、留下哪些”的顺序读：

```text
[ 表达式      for 变量 in 可迭代对象      if 条件 ]
  取什么        从哪里取                   留下哪些（可省略）
```

```python
prices = [199, 59, 1299, 89]

with_tax = [round(p * 1.06, 2) for p in prices]      # 每个都转换
cheap = [p for p in prices if p < 100]                # 只留下一部分
labels = ["高价" if p >= 500 else "平价" for p in prices]   # 每个都转换，按条件取不同的值

print(with_tax)
print(cheap)
print(labels)
```

```text
[210.94, 62.54, 1376.94, 94.34]
[59, 89]
['平价', '平价', '高价', '平价']
```

注意 `if` 出现在两个不同的位置，作用完全不同：

| 写法 | `if` 的位置 | 作用 | 结果长度 |
| --- | --- | --- | --- |
| `[p for p in prices if p < 100]` | `for` 之后 | **过滤**：不满足条件的元素直接丢掉 | 可能变短 |
| `["高价" if p >= 500 else "平价" for p in prices]` | 表达式里，`for` 之前 | **转换**：每个元素都保留，只是取值不同 | 和原来一样长 |

放在前面的 `A if 条件 else B` 是 [条件表达式](/learn/python/control-flow)，必须写 `else`；放在后面的过滤条件不能写 `else`。

## 字典推导式与集合推导式

把方括号换成花括号，就得到字典推导式（表达式写成 `键: 值`）和集合推导式：

```python
stock = {"苹果": 12, "香蕉": 0, "樱桃": 5}
in_stock = {name: n for name, n in stock.items() if n > 0}

words = ["Apple", "apple", "Banana", "APPLE"]
unique_lower = {w.lower() for w in words}

print(in_stock)
print(sorted(unique_lower))
```

```text
{'苹果': 12, '樱桃': 5}
['apple', 'banana']
```

| 推导式 | 括号 | 结果 | 典型用途 |
| --- | --- | --- | --- |
| 列表推导式 | `[x for ...]` | 列表 | 筛选、批量转换 |
| 字典推导式 | `{k: v for ...}` | 字典 | 由两个字段构造映射、过滤字典 |
| 集合推导式 | `{x for ...}` | 集合 | 转换的同时去重 |
| 生成器表达式 | `(x for ...)` | 生成器 | 只需要一个汇总结果，见下一节 |

集合是无序的，所以上面打印前先用 `sorted` 排了序。

## 生成器表达式：只要一个结果时不必建列表

很多时候我们并不需要中间的列表，只想要一个汇总结果：总金额、最大值、是否存在。这时把方括号换成圆括号，就是**:term[生成器表达式]{id=py-term-generator-expression}**。它不会一次性把所有结果存进内存，而是被使用时才逐个算出来。作为函数唯一的参数时，外层的圆括号还可以省略：

```python
orders = [
    {"id": "A1", "amount": 59.9, "paid": True},
    {"id": "A2", "amount": 128.0, "paid": False},
    {"id": "A3", "amount": 35.5, "paid": True},
]
print(sum(o["amount"] for o in orders if o["paid"]))

squares = (n * n for n in range(4))
print(sum(squares), sum(squares))
```

```text
95.4
14 0
```

第二行揭示了生成器的特点：**只能遍历一次**。第一次 `sum` 已经把 `0, 1, 4, 9` 全部取完，第二次什么也取不到，结果是 0。需要反复使用的结果，请用列表推导式保存下来。

## 常用内置函数

推导式负责“生成”，下面这些内置函数负责“汇总”。它们都能直接接收列表、元组、生成器等任何可迭代对象。

| 函数 | 作用 | 例子与结果 |
| --- | --- | --- |
| `len(x)` | 元素个数 | `len([3, 1, 2])` → `3` |
| `sum(x)` | 求和 | `sum([3, 1, 2])` → `6` |
| `min(x)` / `max(x)` | 最小值 / 最大值，可传 `key=` 和 `default=` | `max(["ab", "c"], key=len)` → `'ab'` |
| `sorted(x)` | 排好序的新列表 | `sorted([3, 1, 2])` → `[1, 2, 3]` |
| `any(x)` | 至少一个为真 | `any([False, True])` → `True` |
| `all(x)` | 全部为真 | `all([True, False])` → `False` |
| `enumerate(x, start=0)` | 同时给出序号和元素 | `list(enumerate("ab"))` → `[(0, 'a'), (1, 'b')]` |
| `zip(a, b)` | 把几个序列按位置配对 | `list(zip([1, 2], "ab"))` → `[(1, 'a'), (2, 'b')]` |
| `round(x, n)` | 保留 n 位小数 | `round(85.666, 1)` → `85.7` |

```python
names = ["小明", "小红", "小刚"]
scores = [88, 95, 72]

print(max(zip(scores, names)))                  # 元组按第一项比较
print(dict(zip(names, scores)))                 # 两个序列配对成字典
print(any(s < 60 for s in scores), all(s >= 70 for s in scores))
print(max([], default=0), min(scores), round(sum(scores) / len(scores), 1))
```

```text
(95, '小红')
{'小明': 88, '小红': 95, '小刚': 72}
False True
0 72 85.0
```

`max([])` 对空序列会报 `ValueError`，处理可能为空的数据时一定要加上 `default=`。“代码示例”区的 [推导式与内置函数组合使用](#snippet-py-builtins-summary) 还演示了 `max(orders, key=...)`：不比较字典本身，而是比较每个字典的金额，最后返回金额最大的那个字典。

:::tip{title="空序列上的 any 与 all"}
`any([])` 是 `False`（一个为真的都没有），`all([])` 是 `True`（没有一个为假）。后者常常出人意料：用 `all(o["paid"] for o in orders)` 判断“全部已支付”时，如果 `orders` 是空列表，结果也是 `True`。业务上“没有订单”和“全部已支付”含义不同时，先单独判断列表是否为空。
:::

## 什么时候不该用推导式

推导式的价值是**让读代码的人一眼看出意图**。一旦写得比循环还难懂，就失去了意义。

| 情况 | 建议 |
| --- | --- |
| 一个 `for`，最多一个 `if` | 用推导式 |
| 需要 `try` / `except` 处理异常，或一个元素要写好几步 | 用普通循环，或把逻辑提取成一个函数再在推导式里调用 |
| 两个 `for` 嵌套（例如把二维列表摊平） | 可以用，但不要再加条件 |
| 只为了执行动作，不需要结果列表（如批量 `print`、写文件） | 用普通循环 |

两个 `for` 的推导式按**从左到右 = 从外到内**的顺序读，和嵌套循环的书写顺序一致：

```python
batches = [["A1", "A2"], ["B1"], ["C1", "C2"]]
flat = [order_id for batch in batches for order_id in batch]
print(flat)
```

```text
['A1', 'A2', 'B1', 'C1', 'C2']
```

:::warning{title="不要为了副作用写推导式"}
`[print(x) for x in items]` 能运行，但它会额外生成一个全是 `None` 的列表，读代码的人还会以为这里需要结果。只需要执行动作时，老老实实写 `for x in items: print(x)`。
:::

:::deep-dive{title="推导式的作用域、速度与惰性求值"}
**变量不会泄漏。** 在 Python 3 中，推导式里的循环变量只在推导式内部有效：

```python
x = "外面的 x"
doubled = [x * 2 for x in range(3)]
print(x, doubled)
```

```text
外面的 x [0, 2, 4]
```

普通 `for` 循环结束后，循环变量会保留最后一个值；推导式则不会覆盖外面同名的变量。

**为什么推导式通常比循环快一点？** 循环版本每次都要查找 `paid.append` 这个方法再调用它；推导式由解释器用专门的字节码指令直接往列表里追加元素，省去了这些查找。Python 3.12 起（PEP 709），列表、字典和集合推导式会被直接内联到所在的函数中，不再为每个推导式创建一个隐藏的函数，开销进一步减小。不过差距通常只有百分之几十，**选择推导式的主要理由是可读性，而不是速度**。

**生成器表达式是惰性的。** `(n * n for n in range(10**9))` 瞬间就能创建出来，因为此时一个数都还没算；只有被 `sum`、`for` 循环逐个取值时才计算。所以 `sum(x for x in 大数据)` 几乎不占额外内存，而 `sum([x for x in 大数据])` 要先把所有结果存进一个列表。生成器的完整机制在 [生成器与迭代器](/learn/python/generators) 中讲解。
:::

## 在实战中练习

1. 有一组文件名 `["a.csv", "b.txt", "c.CSV", "d.json"]`，用一行推导式取出所有 CSV 文件（不区分大小写）。
2. 有两个列表 `names` 和 `prices`，用 `zip` 加字典推导式生成“商品名 → 价格”的字典，只保留价格大于 100 的商品。
3. 用 `any` 判断一组订单里是否存在金额为负数的异常订单；再想一想，订单列表为空时用 `all` 判断“全部金额为正”会得到什么。

学完这一节，本阶段的工具就齐了。去完成阶段综合实战 [客服工单关键词统计](/projects/py-case-ticket-keywords)：用集合推导式为每条工单去重，用 `Counter` 计数，再按次数排序取前 3 名。

## 三种容器怎么选

上一节的列表按位置（下标）存取数据。实际业务里更常见的需求是“按名字找”：根据商品编号找价格，根据城市汇总销售额，判断某个用户今天是否已经签到。:term[字典]{id=py-term-dict}（`dict`）和:term[集合]{id=py-term-set}（`set`）就是为“按键查找”设计的。

| | 列表 `list` | 字典 `dict` | 集合 `set` |
| --- | --- | --- | --- |
| 存什么 | 有序的一串值 | 键 → 值的映射 | 不重复的一组值 |
| 怎么取 | 按下标 `items[0]` | 按键 `prices["苹果"]` | 不能按位置取，只能遍历或判断成员 |
| 重复 | 允许 | 键唯一，重复赋值会覆盖 | 自动去重 |
| `x in 容器` | 逐个比较，越长越慢 | 按哈希查找，平均常数时间 | 按哈希查找，平均常数时间 |
| 典型用途 | 保存顺序、排序结果 | JSON 数据、配置、计数、分组 | 去重、判断是否出现过、求交并差 |

一句话：**要按名字找值用字典，只关心“有没有”用集合，需要保留顺序和重复用列表。**

## 字典：按键存取

### 创建、读取与修改

```python
order = {"id": "A1001", "city": "上海", "amount": 120.0}

order["status"] = "paid"      # 键不存在：新增
order["amount"] = 99.0        # 键已存在：覆盖
del order["id"]               # 删除键

print(order)
print(order["city"], len(order), "status" in order)
```

```text
{'city': '上海', 'amount': 99.0, 'status': 'paid'}
上海 3 True
```

逐行看：

- `{"键": 值, ...}` 创建字典，每一项是“键: 值”，项与项之间用逗号隔开；
- `d[键] = 值`：键不存在就新增，已存在就覆盖旧值；
- `del d[键]`：删除这个键和它的值；
- `len(d)`：有几个键；`"status" in d`：有没有这个**键**（不是值）。

从 Python 3.7 起，字典保证按插入顺序保存键，打印和遍历的顺序就是写入的顺序。

删除时还想拿到被删的值，用 `pop`。它和列表的 `pop` 类似，只是按**键**删；第二个参数是键不存在时的返回值，写了它就不会报错：

```python
order = {"id": "A1001", "status": "paid"}
status = order.pop("status")
print(status, order)
print(order.pop("coupon", "无优惠券"))
```

```text
paid {'id': 'A1001'}
无优惠券
```

### 读取可能不存在的键

用方括号读取一个不存在的键会直接抛出 `KeyError`：

```python
prices = {"苹果": 5.5, "香蕉": 3.0}
print(prices["苹果"])
print(prices["橙子"])
```

```text
5.5
Traceback (most recent call last):
  File "report.py", line 3, in <module>
    print(prices["橙子"])
          ~~~~~~^^^^^^^^
KeyError: '橙子'
```

处理外部数据（接口返回的 JSON、用户上传的表格）时字段缺失很常见，要按场景选择读取方式：

| 写法 | 键不存在时 | 适用场景 |
| --- | --- | --- |
| `d[key]` | 抛出 `KeyError` | 键**必须**存在，缺失说明数据有问题，应该尽早报错 |
| `d.get(key)` | 返回 `None` | 字段可选，之后自己判断 `is None` |
| `d.get(key, 默认值)` | 返回默认值 | 缺失时有合理的默认值，例如计数从 0 开始 |
| `d.setdefault(key, 默认值)` | 写入默认值并返回它 | 分组时“没有就先放一个空列表” |
| `key in d` | 返回 `False` | 只想知道有没有，不需要值 |

```python
user = {"name": "张三", "email": None}

print(user.get("phone"))             # 键不存在
print(user.get("phone", "未填写"))
print(user.get("email", "未填写"))   # 键存在，值是 None
```

```text
None
未填写
None
```

注意最后一行：`get` 的默认值只在**键不存在**时生效，键存在但值为 `None` 时返回的仍然是 `None`。如果业务上“空值”和“没填”要同样处理，可以写 `user.get("email") or "未填写"`。

`setdefault(键, 默认值)` 做两件事：键不存在时，先把“键: 默认值”写进字典；然后返回这个键对应的值。它最常用于“分组时没有就先放一个空列表，再往里加”：

```python
groups = {}
groups.setdefault("上海", []).append("A1")
groups.setdefault("北京", []).append("A2")
groups.setdefault("上海", []).append("A3")
print(groups)
```

```text
{'上海': ['A1', 'A3'], '北京': ['A2']}
```

第一次遇到“上海”时，字典里还没有这个键，于是放进一个空列表并返回它，`.append("A1")` 加进了这个列表；第三行再遇到“上海”，键已经存在，默认值 `[]` 被忽略，返回的是已有的 `['A1']`，`A3` 接着加进去。

### 遍历

| 写法 | 每次得到 |
| --- | --- |
| `for key in d` 或 `for key in d.keys()` | 键 |
| `for value in d.values()` | 值 |
| `for key, value in d.items()` | 键和值组成的元组，直接解包成两个变量 |

先用 `list(...)` 把三种写法一次性展开，看清楚各自给出什么：

```python
stock = {"苹果": 12, "香蕉": 0, "樱桃": 5}
print(list(stock.keys()))
print(list(stock.values()))
print(list(stock.items()))
```

```text
['苹果', '香蕉', '樱桃']
[12, 0, 5]
[('苹果', 12), ('香蕉', 0), ('樱桃', 5)]
```

实际写循环时，最常用的是 `items()`，一次拿到键和值：

```python
stock = {"苹果": 12, "香蕉": 0, "樱桃": 5}

for name, count in stock.items():
    status = "缺货" if count == 0 else f"剩 {count} 件"
    print(f"{name}：{status}")

print(sum(stock.values()), sorted(stock, key=stock.get, reverse=True))
```

```text
苹果：剩 12 件
香蕉：缺货
樱桃：剩 5 件
17 ['苹果', '樱桃', '香蕉']
```

这段代码里有三个新写法：

- `"缺货" if count == 0 else f"剩 {count} 件"`：条件表达式，读作“如果 `count == 0` 就取 `"缺货"`，否则取后面的文本”，是把一个简单的 `if / else` 写在一行里；
- `sum(stock.values())`：内置函数 `sum` 把一串数字加起来，`12 + 0 + 5 = 17`；
- `sorted(stock, key=stock.get, reverse=True)`：排序的对象是键，排序的依据是每个键对应的值（`stock.get("苹果")` 就是 12），从大到小排。这是“按值给键排名”的常用技巧。

:::warning{title="遍历字典时不要增删键"}
在 `for key in d` 循环中给 `d` 新增或删除键，会抛出 `RuntimeError: dictionary changed size during iteration`。需要边遍历边删除时，先复制一份键再遍历：`for key in list(d):`；或者用 [推导式](/learn/python/comprehensions) 生成一个新字典，例如 `{k: v for k, v in stock.items() if v > 0}`。
:::

### 合并

```python
defaults = {"timeout": 10, "retries": 3, "verbose": False}
user_config = {"timeout": 30, "verbose": True}

config = defaults | user_config       # Python 3.9+：右边的值覆盖左边
print(config)

defaults.update(retries=5)            # 原地修改 defaults
print(defaults)
```

```text
{'timeout': 30, 'retries': 3, 'verbose': True}
{'timeout': 10, 'retries': 5, 'verbose': False}
```

`|` 生成一个新字典，不改变原来的两个字典；`update` 则原地修改调用它的字典。“默认配置 + 用户配置”这类场景用 `|` 最直观。

## 最常用的两个模式：计数与分组

### 计数

“代码示例”区的 [统计每个单词出现的次数](#snippet-py-dict-count) 对比了两种写法：直接写 `counts[word] += 1`，第一次遇到某个词时就会报 `KeyError`；改用 `counts.get(word, 0) + 1` 或标准库的 `collections.Counter` 即可。

实际项目中计数优先用 `Counter`。它是一种专门用来计数的字典：把一个列表交给它，它就数出每个值出现了几次；查一个没出现过的值返回 `0` 而不是报错；`most_common(n)` 直接给出出现次数最多的前 n 项：

```python
from collections import Counter

words = ["退款", "物流", "退款", "催单", "退款", "物流"]
counts = Counter(words)
print(counts)
print(counts["退款"], counts["发票"])
print(counts.most_common(2))
```

```text
Counter({'退款': 3, '物流': 2, '催单': 1})
3 0
[('退款', 3), ('物流', 2)]
```

第一行 `from collections import Counter` 的意思是“从:term[标准库]{id=py-term-stdlib} `collections` 里拿出 `Counter` 来用”，导入的完整规则在 [模块与导入](/learn/python/modules-imports) 中讲。

### 分组

把一批记录按某个字段归类，是数据处理中最常见的操作之一。例如按城市收集订单金额：

```python
from collections import defaultdict

orders = [("上海", 120), ("北京", 80), ("上海", 60), ("深圳", 200), ("北京", 45)]

by_city = defaultdict(list)
for city, amount in orders:
    by_city[city].append(amount)

for city, amounts in by_city.items():
    print(city, amounts, sum(amounts))
```

```text
上海 [120, 60] 180
北京 [80, 45] 125
深圳 [200] 200
```

`defaultdict(list)` 在访问不存在的键时，会自动调用 `list()` 创建一个空列表放进去，省去了“先判断键在不在”这一步。不想引入 `defaultdict` 时，`by_city.setdefault(city, []).append(amount)` 的效果相同。

这和 SQL 的 [GROUP BY](/learn/sql/group-by) 是同一个思路：先按键分组，再对每一组做汇总。

## 集合：去重与成员判断

### 创建

```python
tags = {"python", "sql", "python"}   # 字面量会自动去重
empty = set()                         # 空集合只能这样写
print(tags == {"sql", "python"}, type({}).__name__, type(empty).__name__)
```

```text
True dict set
```

`{}` 是空**字典**，这正是本节“常见坑”中的第二条。集合是无序的，打印出来的元素顺序不固定；比较两个集合是否相等时也不考虑顺序。

### 增删元素：add()、discard()、remove()

- `add(x)`：放进一个元素，已经有了就什么也不做；
- `discard(x)`：拿掉一个元素，不存在也不报错；
- `remove(x)`：拿掉一个元素，不存在会报 `KeyError`。

```python
seen = {"u01"}
seen.add("u02")
seen.add("u01")
print(len(seen), "u02" in seen)

seen.discard("u99")
seen.remove("u01")
print(seen)
```

```text
2 True
{'u02'}
```

第三行再 `add("u01")` 时集合里已经有它，所以总数仍是 2。“遍历数据、记录哪些出现过”时，就是循环里一行 `seen.add(x)`。

### 去重

| 需求 | 写法 | 说明 |
| --- | --- | --- |
| 只要去重后的元素，不在乎顺序 | `set(items)` | 最快 |
| 去重并保留第一次出现的顺序 | `list(dict.fromkeys(items))` | 利用字典的键唯一且保持插入顺序 |
| 统计去重后有多少个 | `len(set(items))` | 例如统计独立访客数 |

```python
visits = ["u03", "u01", "u03", "u02", "u01"]
print(len(set(visits)), list(dict.fromkeys(visits)))
```

```text
3 ['u03', 'u01', 'u02']
```

### 集合运算

| 运算 | 运算符 | 方法 | 含义 |
| --- | --- | --- | --- |
| 并集 | `a \| b` | `a.union(b)` | 出现在任意一个集合中 |
| 交集 | `a & b` | `a.intersection(b)` | 同时出现在两个集合中 |
| 差集 | `a - b` | `a.difference(b)` | 在 `a` 中但不在 `b` 中 |
| 对称差 | `a ^ b` | `a.symmetric_difference(b)` | 只出现在其中一个集合中 |
| 子集 | `a <= b` | `a.issubset(b)` | `a` 的元素全部在 `b` 中 |

用两天的活跃用户名单把五种运算各跑一遍。集合打印顺序不固定，所以每个结果都先用 `sorted(...)` 排成列表再打印：

```python
monday = {"u01", "u02", "u03"}
tuesday = {"u02", "u03", "u04"}

print(sorted(monday | tuesday))
print(sorted(monday & tuesday))
print(sorted(tuesday - monday))
print(sorted(monday ^ tuesday))
print({"u02", "u03"} <= monday)
print(sorted(monday.union(["u09"])))
```

```text
['u01', 'u02', 'u03', 'u04']
['u02', 'u03']
['u04']
['u01', 'u04']
True
['u01', 'u02', 'u03', 'u09']
```

对应的业务含义：

- 并集：两天里来过的所有用户；
- 交集：两天都来了的用户；
- 差集 `tuesday - monday`：周二新来的用户（顺序反过来 `monday - tuesday` 就是周二流失的 `u01`）；
- 对称差：只来了一天的用户；
- 子集：`u02`、`u03` 是不是都在周一名单里。

表里的方法写法和运算符写法结果完全相同，只是换成了“集合.方法(另一个)”的形式：

```python
monday = {"u01", "u02", "u03"}
tuesday = {"u02", "u03", "u04"}

print(sorted(monday.intersection(tuesday)))
print(sorted(tuesday.difference(monday)))
print(sorted(monday.symmetric_difference(tuesday)))
print({"u02", "u03"}.issubset(monday))
```

```text
['u02', 'u03']
['u04']
['u01', 'u04']
True
```

运算符写法要求两边都是集合；方法写法可以接收任意可迭代对象，例如前面的 `monday.union(["u09"])` 直接传了列表。“代码示例”区的 [对比两天的活跃用户](#snippet-py-set-ops) 用差集找出新用户，用交集找出连续活跃的用户。

:::tip{title="判断“是否出现过”，先转成集合"}
在循环里反复执行 `x in 大列表`，是新手代码变慢最常见的原因：列表需要从头逐个比较。先把列表转成集合 `seen = set(big_list)`，之后每次 `x in seen` 几乎不随数据量增长而变慢。下面的“深入理解”解释了原因。
:::

## 什么样的值可以当键

字典的键和集合的元素都必须是:term[可哈希]{id=py-term-hashable}（hashable）的。简单的判断方法：不可变的内置类型都可以，可变的都不行。

| 可以当键 | 不可以当键 |
| --- | --- |
| `str`、`int`、`float`、`bool`、`None` | `list` |
| 元素都可哈希的 `tuple`，如 `("上海", "2026-12")` | `dict` |
| `frozenset` | `set` |

需要用多个字段组合成一个键时，用元组：

```python
monthly_sales = {("上海", "2026-11"): 3200, ("上海", "2026-12"): 4100, ("北京", "2026-12"): 2800}
print(monthly_sales[("上海", "2026-12")])

try:
    monthly_sales[["北京", "2026-11"]] = 1500
except TypeError as error:
    print("TypeError:", error)
```

```text
4100
TypeError: cannot use 'list' as a dict key (unhashable type: 'list')
```

:::deep-dive{title="哈希表：字典和集合为什么这么快"}
字典和集合的底层都是**哈希表**。存入一个键时，Python 先调用 `hash(键)` 得到一个整数，再用它算出这个键在内部数组中的位置；查找时用同样的方法直接算出位置，而不是从头逐个比较。这就是 `key in d` 的平均耗时与字典大小基本无关的原因。

| 操作 | 列表 | 字典 / 集合（平均） | 字典 / 集合（最坏） |
| --- | --- | --- | --- |
| `x in 容器` | O(n) | O(1) | O(n) |
| 读取 | 按下标 O(1)，按值查找 O(n) | 按键 O(1) | O(n) |
| 新增 | `append` 均摊 O(1) | 均摊 O(1) | O(n) |

“最坏情况”出现在大量键的哈希值落到同一个位置（哈希冲突）时，正常数据几乎遇不到。为了让冲突保持在低水平，哈希表会预留空位：CPython 中元素数量达到容量的约三分之二时就会扩容，并重新安排所有键的位置。所以单次插入偶尔会慢一下，但平均下来仍是常数时间。

这套机制对键提出了两条要求：

1. **哈希值在键的生命周期内不能改变。** 假如列表可以当键，存入之后再给它 `append` 一个元素，哈希值就变了，按新哈希值去找会找错位置，这个键就“丢”在字典里了。所以 Python 直接禁止可变容器作为键。
2. **相等的对象，哈希值必须相等。** 查找时先比较哈希值，再用 `==` 确认。`1`、`1.0`、`True` 三者相等、哈希值也相等，在字典里被视为**同一个键**：`{1: "a", 1.0: "b", True: "c"}` 的结果是 `{1: 'c'}`。第一次写入时的键 `1` 被保留下来，值则被后两次赋值覆盖。

自定义类的实例默认按对象身份计算哈希值，每个实例都是不同的键。如果为类定义了 `__eq__` 而没有定义 `__hash__`，Python 会把 `__hash__` 设为 `None`，实例因此变得不可哈希；这时需要同时定义 `__hash__`，或者使用 [dataclass](/learn/python/dataclasses) 的 `frozen=True`。

最后，字典能保持插入顺序，是因为 CPython 3.6 起改用了“紧凑字典”结构：一个按插入顺序排列的条目数组保存键和值，另一个稀疏的索引数组只记录条目的位置。这个行为在 3.7 中被写进了语言规范，因此可以放心依赖字典的顺序。集合没有这一保证，需要固定顺序时请先 `sorted`。
:::

## 在实战中练习

本节对应的实战案例 [客服工单关键词统计](/projects/py-case-ticket-keywords) 把几个要点串在了一起：先把每条工单转成**集合**，去掉同一条工单里的重复词；再用 `Counter` **计数**；最后按 `(-次数, 关键词)` 排序取前 3 名。案例提示中用到了集合推导式，如果还没有学到 [推导式](/learn/python/comprehensions)，先用普通的 `for` 循环和 `set.add()` 写出来，学完下一节再改写。

## 分支判断：`if / elif / else` 的顺序与边界

程序之所以能自动处理成千上万条数据，靠的就是两样控制流工具：**按条件走不同分支（`if`）**和**对一批数据重复执行动作（`for` / `while`）**。Python 不用花括号 `{}` 划分代码块，而是强制使用 **4 个空格:term[缩进]{id=py-term-indent}**：缩进相同的连续语句属于同一个分支或:term[循环]{id=py-term-loop}体。

多分支判断遵循**“自上而下、命中即停”**规则（见“代码示例”区 [多分支判断：成绩分级](#snippet-py-if-grade)）。写区间阶梯判断时，阈值必须按同一方向单调排列（从最严到最宽），并且**特别留心临界点是 `>` 还是 `>=`**：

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

Python 还支持比较运算符**链式书写**与简洁的**条件表达式**：

- 链式比较：`if 0 <= discount <= 1:`（等价于 `discount >= 0 and discount <= 1`，且中间变量只求值一次，更接近数学直觉）；
- 单行条件表达式：`label = "已支付" if status == "paid" else "未完成"`（仅限一句话能看懂的二选一赋值，三层以上请老实写 `if / elif / else`）。

## `for` 与 `while` 怎么选

| 对比维度 | `for` 循环 | `while` 循环 |
| --- | --- | --- |
| 适用场景 | 遍历已知序列、文件每一行、固定次数 `range(n)` | **事先不知道要循环多少次**（轮询状态、退避重试、读取流直到结束） |
| 死循环风险 | 极低（可迭代对象耗尽即自动结束） | 高（忘记更新条件变量就会无限卡死） |
| Python 习惯用法 | **占日常循环的 90% 以上**，直接拿元素本身 | 配合最大尝试次数上限（如 `attempt < max_retries`）使用 |

### 告别 `range(len(...))`：用 `enumerate` 与 `zip`

从 C 或 Java 转过来的学习者最爱写 `for i in range(len(items)):`，再在里面用 `items[i]` 取元素。在 Python 里这是典型反模式（对比见“代码示例”区 [同时需要序号和元素](#snippet-py-loop-index)）：

| 需求 | Python 地道写法 | 说明 |
| --- | --- | --- |
| 只要每个元素 | `for item in items:` | 最干净，零下标差一错误 |
| 同时要行号/序号与元素 | `for no, item in enumerate(items, start=1):` | `start=1` 直接生成从 1 开始的人类可读序号（速查见 [带索引与并行遍历](/cheatsheets#cs-py-cs-iterate)） |
| 并行遍历两个等长列表 | `for city, sale in zip(cities, sales, strict=True):` | Python 3.10+ 传 `strict=True`：两边长度不一致时立刻报错，防止静默丢尾部数据 |
| 倒序遍历 | `for item in reversed(items):` | 不复制原列表，反向逐个取出 |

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

## pandas 解决什么问题

用 [csv 模块](/learn/python/csv-json) 处理表格，每次都要自己写循环：逐行读、转换类型、判断条件、累加到字典里。数据一多、需求一复杂（按两个字段分组、合并两张表、算占比），代码就越写越长。

**pandas** 把“表格”变成了 Python 里的一种数据类型，筛选、分组、排序、合并都有现成的方法，一行代码就能完成一个循环的工作。安装：`uv add pandas`，约定俗成的导入方式是 `import pandas as pd`。

| 概念 | 是什么 | 类比 |
| --- | --- | --- |
| `DataFrame` | 一张二维表：多行多列，每列有名字和统一的类型 | Excel 的一张工作表、SQL 的一张表 |
| `Series` | 一列数据，带有索引 | 工作表中的一列 |
| 索引（index） | 每一行的标签，默认是 0、1、2…… | Excel 左侧的行号 |
| 列名（columns） | 每一列的名字 | 表头 |

和 csv 模块相比：

| 需求 | csv 模块 | pandas |
| --- | --- | --- |
| 读取文件 | 逐行读，每个值都是字符串 | `pd.read_csv()` 一次读完，自动推断数字类型 |
| 筛选 | `for` 循环加 `if` | `df[df["amount"] >= 100]` |
| 分组求和 | 字典累加 | `df.groupby("city")["amount"].sum()` |
| 数据量 | 几千行以内都很顺手 | 百万行级别依然流畅 |

（本站的核对环境没有安装 pandas，本节的示例没有实际运行，输出是根据 pandas 2.x 的文档推算并整理的；数值部分已用纯 Python 复核。如果你的运行结果与文中不同，以实际结果为准。）

## 读入数据，先看一眼

先准备一份订单数据。这份数据和 SQL 课程中的 [订单表](/learn/sql/select-basics) 是同一批订单，方便你对照两种写法：

```python
from pathlib import Path

import pandas as pd

Path("orders.csv").write_text(
    "order_id,city,category,amount,status\n"
    "A1,上海,外设,120.0,paid\n"
    "A2,北京,音频,85.5,paid\n"
    "A3,上海,外设,60.0,cancelled\n"
    "A4,深圳,配件,230.0,paid\n"
    "A5,北京,外设,199.0,paid\n"
    "A6,杭州,音频,99.9,paid\n"
    "A7,深圳,外设,150.0,refunded\n",
    encoding="utf-8",
)

orders = pd.read_csv("orders.csv")
print(orders.shape)
print(orders.columns.tolist())
print(orders["amount"].dtype)
```

```text
(7, 5)
['order_id', 'city', 'category', 'amount', 'status']
float64
```

`shape` 是“(行数, 列数)”；`amount` 列被自动识别成了 `float64`（64 位浮点数），不用再一个个 `float()`。拿到任何一份新数据，先用下面几个方法摸清它的底细：

| 方法 | 看什么 |
| --- | --- |
| `df.head(n)` | 前 n 行（默认 5 行），确认数据长什么样 |
| `df.shape` | 行数和列数 |
| `df.dtypes` | 每列的类型，检查数字列是不是真的被识别成了数字 |
| `df.info()` | 每列的类型和**非空值个数**，一眼看出哪列有缺失 |
| `df.describe()` | 数值列的个数、平均值、最小值、最大值、分位数 |

在 Jupyter 或 VS Code 的交互窗口里，直接写 `orders.head(3)` 就会显示成一张表：

| | order_id | city | category | amount | status |
| --- | --- | --- | --- | --- | --- |
| 0 | A1 | 上海 | 外设 | 120.0 | paid |
| 1 | A2 | 北京 | 音频 | 85.5 | paid |
| 2 | A3 | 上海 | 外设 | 60.0 | cancelled |

最左边的 0、1、2 是索引。读中文 CSV 遇到 `UnicodeDecodeError` 时，和 csv 模块一样指定编码：`pd.read_csv(path, encoding="gbk")` 或 `encoding="utf-8-sig"`。

`orders.info()` 打印的是一份“体检报告”，整理成表格是这样（`RangeIndex: 7 entries` 表示共 7 行）：

| # | Column（列名） | Non-Null Count（非空值个数） | Dtype（类型） |
| --- | --- | --- | --- |
| 0 | order_id | 7 non-null | `object` |
| 1 | city | 7 non-null | `object` |
| 2 | category | 7 non-null | `object` |
| 3 | amount | 7 non-null | `float64` |
| 4 | status | 7 non-null | `object` |

怎么读：每列都是 7 个非空值，和总行数 7 一致，说明没有缺失；`amount` 是 `float64`，可以直接计算；其余文本列在 pandas 2.x 中显示为 `object`，pandas 3.0 起显示为 `str`，两者都表示“这一列是文本”。如果某个数字列的类型显示成了文本类型，或者非空值个数少于总行数，就要先清洗，见下一节。

`describe()` 一次算出数值列的 8 个统计量。下面只对 `amount` 一列调用，`.round(2)` 保留两位小数，`.index.tolist()` 和 `.tolist()` 分别取出统计量的名字和数值：

```python
stats = orders["amount"].describe()
print(stats.index.tolist())
print(stats.round(2).tolist())
```

```text
['count', 'mean', 'std', 'min', '25%', '50%', '75%', 'max']
[7.0, 134.91, 61.75, 60.0, 92.7, 120.0, 174.5, 230.0]
```

逐个对上：共 7 个值，平均 134.91，标准差 61.75（数值离平均值有多分散），最小 60，最大 230；`25%`、`50%`、`75%` 是分位数：把金额从小到大排好，排在四分之一处的是 92.7，正中间（中位数）是 120，四分之三处是 174.5。平均值明显高于中位数，说明有几笔大额订单把平均值拉高了。

## 选择列与筛选行

| 写法 | 得到 | 例子 |
| --- | --- | --- |
| `df["列名"]` | 一列（Series） | `orders["amount"]` |
| `df[["列1", "列2"]]` | 几列组成的新表（DataFrame），注意是**两层方括号** | `orders[["city", "amount"]]` |
| `df[布尔条件]` | 满足条件的行 | `orders[orders["status"] == "paid"]` |
| `df.loc[行条件, 列]` | 同时筛选行和选择列 | `orders.loc[orders["amount"] >= 100, "city"]` |

筛选的核心是:term[布尔索引]{id=py-term-boolean-indexing}：`orders["status"] == "paid"` 不是一个 `True` 或 `False`，而是对整列逐个比较，得到一列真假值；把它放进方括号，就只留下对应为真的行。

```python
paid = orders[orders["status"] == "paid"]
big_paid = orders.loc[
    (orders["status"] == "paid") & (orders["amount"] >= 100),
    ["order_id", "city", "amount"],
]
print(len(paid), big_paid["order_id"].tolist())
print(orders.loc[orders["city"].isin(["北京", "深圳"]), "order_id"].tolist())
```

```text
5 ['A1', 'A4', 'A5']
['A2', 'A4', 'A5', 'A7']
```

| 组合条件 | pandas 写法 | 不能写成 |
| --- | --- | --- |
| 并且 | `(条件1) & (条件2)` | `条件1 and 条件2` |
| 或者 | `(条件1) \| (条件2)` | `条件1 or 条件2` |
| 不是 | `~(条件)` | `not 条件` |
| 属于其中之一 | `df["city"].isin(["北京", "深圳"])` | 连写好几个 `==` |

两点要牢记：组合条件用 `&`、`|`、`~`，**每个条件都要加括号**。`&` 的优先级比 `==` 高，不加括号时 Python 会先计算 `"paid" & orders["amount"]`，直接报错。“代码示例”区的 [筛选金额不低于 100 的订单](#snippet-py-pandas-filter) 对比了逐行循环和布尔索引两种写法。

## 新增列：整列一起算

对一整列做运算，结果还是一整列，可以直接存成新列：

```python
orders["amount_with_tax"] = (orders["amount"] * 1.06).round(2)
print(orders["amount_with_tax"].tolist())
```

```text
[127.2, 90.63, 63.6, 243.8, 210.94, 105.89, 159.0]
```

这里没有写任何循环：`orders["amount"] * 1.06` 把每个金额都乘以 1.06，`.round(2)` 再把每个结果保留两位小数。这种“整列一起算”的写法叫:term[向量化]{id=py-term-vectorization}，是 pandas 又短又快的根本原因。

:::warning{title="修改数据要用一次 .loc，不要连续两个方括号"}
想给大额订单打标签，很容易写成 `orders[orders["amount"] > 100]["tag"] = "大额"`。前一个方括号筛选出的是一张**临时的新表**，标签加在了这张临时表上，原表 `orders` 毫无变化。pandas 2.x 会给出 `SettingWithCopyWarning` 警告，而启用了“写时复制”的新版本中这种写法始终不会生效。正确写法是用一次 `.loc` 同时指定行条件和列：`orders.loc[orders["amount"] > 100, "tag"] = "大额"`。
:::

## 分组汇总：groupby

“每个城市卖了多少钱”这类问题，用 `groupby` 一步完成：先按某一列分组，再对每组做聚合。

```python
summary = (
    orders[orders["status"] == "paid"]
    .groupby("city", as_index=False)
    .agg(order_count=("order_id", "count"), total=("amount", "sum"))
    .sort_values("total", ascending=False)
)
print(summary["city"].tolist())
print(summary["total"].tolist())
```

```text
['北京', '深圳', '上海', '杭州']
[284.5, 230.0, 120.0, 99.9]
```

`summary` 本身是一张表：

| city | order_count | total |
| --- | --- | --- |
| 北京 | 2 | 284.5 |
| 深圳 | 1 | 230.0 |
| 上海 | 1 | 120.0 |
| 杭州 | 1 | 99.9 |

只需要对一列做一种汇总时，还有更短的写法：分组后用方括号选出要汇总的列，再接聚合方法。结果是一列以城市为索引的数据，用 `.to_dict()` 转成字典打印：

```python
paid_by_city = orders[orders["status"] == "paid"].groupby("city")["amount"].sum()
print(paid_by_city.to_dict())
```

```text
{'上海': 120.0, '北京': 284.5, '杭州': 99.9, '深圳': 230.0}
```

`groupby` 默认按分组列的值排序，所以城市按字符编码的顺序排列；`.sum()` 换成 `.mean()`、`.count()`、`.max()` 就是平均、计数和最大值。需要同时算好几个指标、还要给结果列起名字时，用前面的 `agg` 写法。

`agg` 里的 `新列名=(原列名, 聚合方式)` 叫**命名聚合**，结果的列名清清楚楚；常用的聚合方式有 `"sum"`、`"mean"`、`"count"`、`"size"`、`"min"`、`"max"`、`"nunique"`（不同值的个数）。`as_index=False` 让分组列 `city` 保留为普通列，而不是变成索引。“代码示例”区的 [按城市汇总订单](#snippet-py-pandas-groupby) 是同样的写法。

如果你学过 SQL，会发现这和 [GROUP BY](/learn/sql/group-by) 是同一个思路：

| SQL | pandas |
| --- | --- |
| `SELECT city, amount` | `df[["city", "amount"]]` |
| `WHERE status = 'paid'` | `df[df["status"] == "paid"]` |
| `GROUP BY city` + `SUM(amount)` | `df.groupby("city").agg(total=("amount", "sum"))` |
| `ORDER BY total DESC` | `.sort_values("total", ascending=False)` |
| `LIMIT 3` | `.head(3)` |

## 保存结果

| 方法 | 输出 | 注意 |
| --- | --- | --- |
| `df.to_csv("out.csv", index=False, encoding="utf-8-sig")` | CSV 文件 | `index=False` 不写出索引列；给 Excel 用户打开用 `utf-8-sig` |
| `df.to_excel("out.xlsx", index=False)` | Excel 文件 | 需要另外安装 `openpyxl`，见 [openpyxl](/learn/python/openpyxl-excel) |
| `df.to_dict("records")` | 字典组成的列表 | 方便转成 JSON 交给接口 |

把已支付订单的三列保存成 CSV，再读回文件的前两行看看写进去的是什么；然后把前两行转成字典列表：

```python
paid = orders[orders["status"] == "paid"]
paid[["order_id", "city", "amount"]].to_csv("paid_orders.csv", index=False, encoding="utf-8-sig")
print(Path("paid_orders.csv").read_text(encoding="utf-8-sig").splitlines()[:2])

print(paid[["order_id", "amount"]].head(2).to_dict("records"))
```

```text
['order_id,city,amount', 'A1,上海,120.0']
[{'order_id': 'A1', 'amount': 120.0}, {'order_id': 'A2', 'amount': 85.5}]
```

第一行输出说明文件里只有表头和数据，没有多出一列 0、1、2 的索引，这就是 `index=False` 的作用；读回时也要用 `utf-8-sig`，才能去掉开头那 3 个 BOM 字节。第二行输出的每个字典对应一行数据，键是列名，可以直接交给 `json.dumps`。`to_excel` 的用法和 `to_csv` 相同，只是要先 `uv add openpyxl`。

:::tip{title="让 AI 写 pandas 代码时，用总数对账"}
AI 写的 pandas 代码常见两个问题：用 `iterrows()` 逐行循环（又慢又长），以及链式索引赋值没有生效。拿到代码后，除了看结果对不对，再做一次对账：分组结果各行的 `total` 加起来，是否等于筛选后 `amount` 列的总和；`order_count` 加起来，是否等于筛选后的行数。
:::

:::deep-dive{title="向量化为什么快：列式存储与索引对齐"}
DataFrame 的每一列底层都是一个 NumPy 数组：同一种类型的值紧挨着存放在一段连续的内存里。`orders["amount"] * 1.06` 实际上是把整个数组交给用 C 语言写好的循环一次算完，没有 Python 解释器逐个处理元素的开销。反过来，`iterrows()` 要为每一行都临时构造一个 Series 对象，再在 Python 层面判断，数据到几十万行时可能慢上百倍。

pandas 的运算还有一个和 Excel、和普通列表都不同的特点：**按索引对齐**。两个 Series 相加时，pandas 不是按位置一一配对，而是按索引标签配对；某个标签只在一边出现时，结果就是缺失值 `NaN`。例如对筛选后的 `paid`（索引是 0、1、3、4、5）和原表的某一列做运算，未被筛选的行就会对不上。这在把多张表拼在一起计算时非常有用，但也意味着：筛选、排序之后索引不再是连续的 0、1、2，需要时用 `reset_index(drop=True)` 重新编号：

```python
paid = orders[orders["status"] == "paid"]
print(paid.index.tolist())
print(paid.reset_index(drop=True).index.tolist())
```

```text
[0, 1, 3, 4, 5]
[0, 1, 2, 3, 4]
```

`drop=True` 表示丢掉旧索引；不写它，旧索引会变成一列名为 `index` 的普通数据留在表里。
:::

## 在实战中练习

1. 统计每个品类（`category`）已支付订单的数量、总金额和平均金额，按总金额从高到低排序。
2. 找出金额高于全部已支付订单平均金额的已支付订单，只输出订单号和金额。
3. 新增一列 `level`：金额不低于 200 为“大额”，其余为“普通”（提示：先整列赋值为“普通”，再用一次 `.loc` 把满足条件的行改成“大额”）。

下一节 [pandas 数据清洗](/learn/python/pandas-cleaning) 处理真实数据中的空值、类型错误、重复和不统一的文本。两节都学完后，去做本阶段的综合实战 [门店销售表清洗与月度汇总](/projects/py-case-store-sales-cleanup)。

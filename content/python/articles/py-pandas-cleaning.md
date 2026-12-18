## 真实数据从来不干净

上一节的订单数据规规矩矩。真实业务系统导出的表格却往往是这样的：姓名前后多了空格，城市一会儿写“上海”一会儿写“shanghai”，金额里混着空字符串和千分位逗号，日期有的用横杠有的用斜杠，同一笔订单被导出了两次。直接拿来分组汇总，结果一定是错的，而且错得悄无声息。

清洗数据要按固定的顺序进行，每一步都写成代码，而不是打开 Excel 手工修改：

| 顺序 | 步骤 | 常用方法 |
| --- | --- | --- |
| 1 | **先看**：类型对不对、缺了多少、有没有重复 | `info()`、`dtypes`、`isna().sum()`、`duplicated().sum()`、`value_counts()` |
| 2 | **统一文本**：去空格、统一大小写和别名 | `.str.strip()`、`.str.lower()`、`.replace({...})` |
| 3 | **转换类型**：数字列转数字，日期列转日期 | `pd.to_numeric()`、`pd.to_datetime()` |
| 4 | **处理缺失**：删除、填充或保留，按业务规则决定 | `dropna()`、`fillna()` |
| 5 | **去重** | `drop_duplicates()` |
| 6 | **复核**：每一步前后的行数、关键列的合计 | `shape`、`sum()` |

写成代码的好处是**可以重复执行**：下个月的数据用同一份脚本再跑一遍，几秒钟就清洗完了；出了问题，也能逐步排查是哪一步出的错。

（本站的核对环境没有安装 pandas，本节的示例没有实际运行，输出是根据 pandas 2.x 的文档推算并整理的。如果你的运行结果与文中不同，以实际结果为准。）

## 第一步：先看清数据的问题

```python
import pandas as pd

raw = pd.DataFrame({
    "member": [" 张三", "李四 ", "王五", "李四", None, "赵六"],
    "city": ["上海", "北京", "shanghai", "北京", "深圳", "Beijing "],
    "amount": ["120", "85.5", "", "85.5", "60", "1,299"],
    "order_date": ["2026-12-01", "2026-12-03", "2026-12-03", "2026-12-03", "2026-12-05", "2026/12/06"],
})

print(raw.isna().sum().tolist())
print(raw.duplicated().sum())
print(raw["amount"].tolist())
```

```text
[1, 0, 0, 0]
0
['120', '85.5', '', '85.5', '60', '1,299']
```

这几行输出已经暴露了好几个问题：

- 只有 `member` 列有 1 个:term[缺失值]{id=py-term-nan}，但 `amount` 里的空字符串 `''` **不算缺失**，`isna()` 看不见它；
- 重复行数为 0，可第 2 行和第 4 行明明都是李四在同一天的 85.5 元订单，只是一个名字后面多了空格；
- `amount` 列里全是字符串，还混着千分位逗号。

先解释上面三行代码各看了什么：

- `raw.isna().sum()`：`isna()` 把每个格子变成“是不是缺失”（真/假），`.sum()` 按列数真值的个数，得到每列缺了几个；
- `raw.duplicated().sum()`：`duplicated()` 标出“和前面某一行完全相同”的行，`.sum()` 数出有几行重复；
- `raw["amount"].tolist()`：把一列原样转成 Python 列表打印出来，看清每个值到底是什么。

在 pandas 里，`df.info()` 会同时列出每列的类型和非空值个数，是拿到数据后的第一个命令。`raw.info()` 的结果整理成表格是这样（共 6 行）：

| # | Column | Non-Null Count | Dtype |
| --- | --- | --- | --- |
| 0 | member | 5 non-null | `object` |
| 1 | city | 6 non-null | `object` |
| 2 | amount | 6 non-null | `object` |
| 3 | order_date | 6 non-null | `object` |

`member` 只有 5 个非空值，说明缺了 1 个；`amount` 本该是数字列，类型却是 `object`（pandas 3.0 起文本列显示为 `str`），说明这一列里全是文本，后面的求和、比较都会出问题。

`value_counts()` 数出一列里每个不同的值各出现几次，是发现“同一个东西有好几种写法”的利器。下面把结果按名字排好序再打印，方便对照：

```python
print(sorted(raw["city"].value_counts().items()))
```

```text
[('Beijing ', 1), ('shanghai', 1), ('上海', 1), ('北京', 2), ('深圳', 1)]
```

一眼就能看出问题：北京有“北京”和“Beijing ”（还带一个尾随空格）两种写法，上海有“上海”和“shanghai”两种写法。如果不统一，按城市分组时它们会被算成 5 个不同的城市。

## 统一文本：去空格、统一写法

文本列用 `.str` 访问器批量处理，它提供了和 [字符串方法](/learn/python/strings) 同名的一整套操作：

```python
city = (
    raw["city"]
    .str.strip()
    .str.lower()
    .replace({"shanghai": "上海", "beijing": "北京"})
)
print(city.tolist())
```

```text
['上海', '北京', '上海', '北京', '深圳', '北京']
```

先去掉两端空格、转成小写，再用一个“别名 → 标准名称”的字典统一写法。字典要随着数据不断补充，新出现一种写法（比如“沪”），就往字典里加一项。

| 方法 | 作用 |
| --- | --- |
| `.str.strip()` | 去掉两端空格 |
| `.str.lower()` / `.str.upper()` | 统一大小写 |
| `.str.replace(旧, 新)` | 替换子串，例如去掉千分位逗号 |
| `.str.contains("关键词")` | 是否包含某个词，返回真假列，可用于筛选 |
| `.replace({旧值: 新值})` | 整个值完全相等时才替换，用于统一别名 |

用一列会员名把表里剩下的几个方法逐个试一遍。`pd.Series([...])` 用一个列表直接造出一列数据，方便演示：

```python
names = pd.Series(["vip-张三", "李四", "VIP-王五"])
print(names.str.upper().tolist())
print(names.str.contains("vip", case=False).tolist())
print(names[names.str.contains("vip", case=False)].tolist())
print(names.str.replace("-", "_").tolist())
```

```text
['VIP-张三', '李四', 'VIP-王五']
[True, False, True]
['vip-张三', 'VIP-王五']
['vip_张三', '李四', 'VIP_王五']
```

逐行看：`.str.upper()` 只影响英文字母；`.str.contains("vip", case=False)` 对每个值判断是否包含 `vip`（`case=False` 表示不区分大小写），得到一列真假值；把这列真假值放进方括号，就筛出了所有 VIP 会员，这正是上一节的布尔索引；`.str.replace` 替换每个值里的子串。

`.str.replace` 和 `.replace` 名字很像，作用却不同，最容易混用：

```python
s = pd.Series(["shanghai", "shanghai road"])
print(s.replace({"shanghai": "上海"}).tolist())
print(s.str.replace("shanghai", "上海").tolist())
```

```text
['上海', 'shanghai road']
['上海', '上海 road']
```

`.replace({...})` 要求**整个值**等于 `"shanghai"` 才替换，所以 `"shanghai road"` 原样保留；`.str.replace` 替换值里**任何位置**出现的子串。统一城市别名用前者，去掉千分位逗号这类字符用后者。

## 转换类型：数字与日期

`pd.to_numeric` 把文本列转换成数字。参数 `errors="coerce"` 的意思是“转换不了的值变成缺失值 `NaN`”，而不是让整个转换报错：

```python
amount = pd.to_numeric(raw["amount"].str.replace(",", ""), errors="coerce")
print(amount.tolist())
print(amount.isna().sum())
```

```text
[120.0, 85.5, nan, 85.5, 60.0, 1299.0]
1
```

先去掉千分位逗号，`'1,299'` 才能被正确识别为 1299；如果漏了这一步，它会和空字符串一样被变成 `NaN`。**每次用 `errors="coerce"` 之后，都要检查新产生了多少缺失值**：数量比预期多，说明有正常数据被误伤了，回头查看是哪些值转换失败。

日期列用 `pd.to_datetime`。格式不统一时，先把分隔符统一，再用 `format=` 明确告诉它格式，这比让 pandas 自己猜更可靠：

```python
dates = pd.to_datetime(raw["order_date"].str.replace("/", "-"), format="%Y-%m-%d")
print(dates.dt.day.tolist())
```

```text
[1, 3, 3, 3, 5, 6]
```

转换成日期类型之后，就可以用 `.dt.year`、`.dt.month`、`.dt.day` 取出年月日，按月份分组统计，或者计算两个日期相差几天。

## 处理缺失值：这是业务决定

缺失值怎么处理，没有标准答案，取决于这一列在业务上意味着什么：

| 做法 | 写法 | 适合 |
| --- | --- | --- |
| 删除整行 | `df.dropna(subset=["member"])` | 缺了这个字段，整条记录就没法用（例如订单不知道是谁的） |
| 填充固定值 | `df.fillna({"amount": 0})` | 缺失在业务上等于 0 或某个默认值 |
| 填充统计值 | `df["score"].fillna(df["score"].median())` | 少量缺失、需要保留样本的分析场景 |
| 保留并标记 | `df["amount_missing"] = df["amount"].isna()` | 缺失本身有含义，需要单独统计 |

用一张 4 个人、缺了 1 个分数的小表，把四种做法各跑一遍：

```python
scores = pd.DataFrame({"name": ["甲", "乙", "丙", "丁"], "score": [80.0, None, 60.0, 90.0]})

print(scores.dropna(subset=["score"])["name"].tolist())
print(scores.fillna({"score": 0})["score"].tolist())
print(scores["score"].median(), scores["score"].fillna(scores["score"].median()).tolist())
print(scores["score"].isna().tolist())
```

```text
['甲', '丙', '丁']
[80.0, 0.0, 60.0, 90.0]
80.0 [80.0, 80.0, 60.0, 90.0]
[False, True, False, False]
```

逐行对照：删除后乙不见了，只剩 3 人；填 0 后乙变成 0 分，会把平均分拉低；`median()` 算出其余三人的中位数 80（60、80、90 排在中间的那个），用它填补乙的分数；最后一种做法不改数据，只记下“乙的分数是缺失的”。删除缺失行和保留缺失标记的默认均值均为 76.67，但分别保留 3 行和 4 行。填 0 得到 57.50，填中位数得到 77.50。

判断缺失一律用 `isna()`，不能用 `== None`。“代码示例”区的 [判断缺失值](#snippet-py-pandas-isna) 展示了 `== None` 一个都找不出来的现象，以及“跳过缺失值求平均”和“把缺失当作 0 求平均”的结果差异。无论选择哪种做法，都要写进清洗说明，让看报表的人知道数字是怎么来的。

:::warning{title="先统一文本，再去重"}
`drop_duplicates()` 只删除**完全相同**的行。“李四”和“李四 ”、“北京”和“Beijing ”在它看来是不同的值，重复记录根本删不掉。所以去重一定放在统一文本和转换类型**之后**。需要按某几列判断是否重复时（例如同一会员同一天只算一单），用 `drop_duplicates(subset=["member", "order_date"])`。
:::

## 把步骤串成一条清洗流水线

把上面的步骤用方法链串起来，就是一段可以反复执行的清洗代码（“代码示例”区的 [一条链完成会员订单清洗](#snippet-py-pandas-clean-pipeline) 是同样的结构）：

```python
clean = (
    raw.dropna(subset=["member"])
    .assign(
        member=lambda df: df["member"].str.strip(),
        city=lambda df: df["city"].str.strip().str.lower().replace({"shanghai": "上海", "beijing": "北京"}),
        amount=lambda df: pd.to_numeric(df["amount"].str.replace(",", ""), errors="coerce"),
        order_date=lambda df: pd.to_datetime(df["order_date"].str.replace("/", "-"), format="%Y-%m-%d"),
    )
    .drop_duplicates()
    .fillna({"amount": 0})
    .reset_index(drop=True)
)
print(clean.shape)
print(clean["member"].tolist(), clean["amount"].tolist())
```

```text
(4, 4)
['张三', '李四', '王五', '赵六'] [120.0, 85.5, 0.0, 1299.0]
```

清洗后的表：

| | member | city | amount | order_date |
| --- | --- | --- | --- | --- |
| 0 | 张三 | 上海 | 120.0 | 2026-12-01 |
| 1 | 李四 | 北京 | 85.5 | 2026-12-03 |
| 2 | 王五 | 上海 | 0.0 | 2026-12-03 |
| 3 | 赵六 | 北京 | 1299.0 | 2026-12-06 |

`assign` 一次新增或覆盖多列，`lambda df: ...` 里的 `df` 是链条中**上一步的结果**，而不是最初的 `raw`。最后的 `reset_index(drop=True)` 把删除行之后不连续的索引重新编号为 0、1、2、3。

### 每一步都要能对上账

| 步骤 | 行数变化 | 原因 |
| --- | --- | --- |
| 原始数据 | 6 | |
| 删除没有会员名的行 | 6 → 5 | 1 行 `member` 缺失 |
| 统一文本后去重 | 5 → 4 | 李四的两条订单其实是同一笔 |
| 填充缺失金额 | 4 → 4 | 王五的金额由空字符串变为 `NaN`，再填为 0 |

行数的每一次变化都应该能说出原因。说不出原因的变化，就是需要停下来排查的信号。

:::tip{title="让 AI 写清洗代码时"}
把清洗规则写成一张清单交给 AI：哪些列去空格、别名如何映射、金额中的逗号怎么处理、缺失值删还是填、按哪些列去重。拿到代码后，要求它在每一步打印行数和关键列的缺失数，对照上面这种“对账表”逐行检查。
:::

:::deep-dive{title="NaN、None 与 pd.NA：pandas 里的三种“缺失”"}
pandas 用不同的方式表示缺失，取决于列的类型：

| 表示方式 | 出现在 | 特点 |
| --- | --- | --- |
| `NaN`（`float("nan")`） | 浮点数列 | 来自浮点数标准，`NaN == NaN` 的结果是 `False` |
| `None` | `object` 类型的列 | Python 的空值，在 object 列中常与 `NaN` 混用 |
| `NaT` | 日期时间列 | “Not a Time”，日期列的缺失值 |
| `pd.NA` | 可空整数（`Int64`）、可空布尔等扩展类型 | 参与比较时结果是 `NA`，行为接近 SQL 的 `NULL` |

`NaN == NaN` 为 `False` 是浮点数标准规定的，这正是 `== None`、`== np.nan` 都找不出缺失值的原因，只能用 `isna()`。另一个常见现象是：整数列中只要出现一个缺失值，整列就会变成浮点数（`1` 变成 `1.0`），因为普通的整数类型没有办法表示缺失；需要保持整数时，可以转换为可空整数类型 `astype("Int64")`（`astype` 的意思是“转换成指定类型”，注意 `Int64` 的 I 是大写）：

```python
s = pd.Series([1, None, 3])
print(s.dtype, s.astype("Int64").dtype)
print(s.astype("Int64").isna().tolist())
```

```text
float64 Int64
[False, True, False]
```

原本的整数列因为混进一个 `None` 变成了 `float64`；转成 `Int64` 后类型回到整数，缺失的位置仍然被识别为缺失。

文本列的类型也在演进：pandas 2.x 中文本列默认是 `object` 类型，它其实可以装任何 Python 对象；较新的版本引入了专门的字符串类型（显示为 `str` 或 `string`），只能装字符串和缺失值，运算更快、类型也更明确。无论哪个版本，清洗的思路都一样：先确认类型，再处理内容。
:::

## 在实战中练习

1. 在 `raw` 中再加一行：会员“ 王五”、城市“沪”、金额“120.00”、日期“2026-12-07”，修改清洗代码，让它被正确处理（提示：别名字典里加上“沪”）。
2. 按城市统计清洗后的订单金额合计，再故意跳过“统一文本”这一步重新统计，对比两次结果的差异。
3. 把 `fillna({"amount": 0})` 换成“删除金额缺失的行”，说明两种做法各自适合什么样的报表。

本阶段到这里就学完了，去做阶段综合实战 [门店销售表清洗与月度汇总](/projects/py-case-store-sales-cleanup)：清洗一份真实格式的门店销售导出表，再按门店和月份生成汇总报表。

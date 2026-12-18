## 字符串的铁律：不可变序列

日常写 Python 脚本，一半以上的时间都在和字符串打交道：清洗表格里的多余空格、切分日志行、拼装报表文本、校验编号格式。学好字符串只需先记住一条底层铁律：**Python 的字符串（`str`）是不可变（immutable）的字符序列。**

字符串本身不能原地改写。`.strip()`、`.replace()`、`.upper()` 都返回字符串，原字符串仍然不变。可以把结果存起来，也可以直接交给 `print()`。

```python
city = "  上海  "
city.strip()              # 返回了 "上海"，但没有赋给任何变量，白干了！
print(repr(city))

city = city.strip()       # 接住返回值，重新绑定名字
print(repr(city))
```

```text
'  上海  '
'上海'
```

这段代码里出现了两个还没讲过的函数：

- `print(...)`：把括号里的值显示到屏幕上；
- `repr(...)`：把值“原样”变成带引号的文本。`print(repr(city))` 会把两端的引号与转义符 `\n`（换行）、`\t`（制表符）一并印出来，一眼就能揪出肉眼看不见的尾随空格和换行符。在 :term[f-string]{id=py-term-fstring} 中写 `f"{city!r}"` 效果相同。

## 索引与切片：精准截取子串

字符串中每个字符都有正数和负数两套下标：从左往右从 `0` 开始，从右往左从 `-1` 开始。

```text
  字 符 :   A    1    0    2    4
  正下标:   0    1    2    3    4
  负下标:  -5   -4   -3   -2   -1
```

:term[切片]{id=py-term-index-slice}语法 `s[起点:终点:步长]` 遵循**左闭右开**规则（包含起点，不包含终点），并且**切片越界不会报错**，而是截到字符串边界为止：

| 表达式（设 `s = "A1024"`） | 结果 | 记忆规律 |
| --- | --- | --- |
| `s[0]`、`s[-1]` | `'A'`、`'4'` | 首字符与末字符（空串索引单个位置会报 `IndexError`） |
| `s[1:4]` | `'102'` | 取下标 1、2、3，共 `4 - 1 = 3` 个字符 |
| `s[:2]`、`s[1:]` | `'A1'`、`'1024'` | 省略起点表示从头取；省略终点表示取到末尾 |
| `s[-4:]` | `'1024'` | 取最后 4 个字符（截取订单尾号、手机号后四位最常用） |
| `s[::-1]` | `'4201A'` | 步长为 `-1`：生成倒序新字符串 |

把表里的写法实际跑一遍，结果完全一致；最后一行演示“越界不报错”：

```python
s = "A1024"
print(s[0], s[-1])
print(s[1:4])
print(s[:2], s[1:])
print(s[-4:])
print(s[::-1])
print(s[2:100])     # 终点 100 远超长度 5，只截到末尾，不报错
```

```text
A 4
102
A1 1024
1024
4201A
024
```

## 常用方法逐个看：清洗文本的 10 件工具

处理日志时，经常会用到字符串:term[方法]{id=py-term-method}。写法是 `对象.方法名(参数)`。点号前是提供这个方法的对象，括号里是传给它的参数。`"abc".upper()` 不需要额外参数，括号仍不能省。

下面每个方法都配一段可以直接运行的例子和真实输出，建议边看边在自己电脑上跑一遍。全部学完后，“代码示例”区的 [解析一行导出的订单文本](#snippet-py-str-parse-line) 会把它们串起来用；完整速查见 [常用字符串方法](/cheatsheets#cs-py-cs-str-methods)。

### strip()、lstrip()、rstrip()：去掉两头的空白

`strip()` 去掉字符串**两头**的空白：空格、制表符 `\t`、换行符 `\n` 与 `\r` 都算空白，中间的空格不动。`lstrip()` 只去左边（l = left），`rstrip()` 只去右边（r = right）。

```python
raw = "  上海 浦东 \n"
print(repr(raw.strip()))
print(repr(raw.lstrip()))
print(repr(raw.rstrip()))
```

```text
'上海 浦东'
'上海 浦东 \n'
'  上海 浦东'
```

**什么时候用**：从文件、表单、接口读到的每一段文本，第一步几乎都是 `strip()`。最常见的是逐行读文件时，每行末尾都带着一个看不见的 `\n`。

括号里也可以传参数，例如 `strip("*")` 去掉两头的星号。但要注意，传进去的是“**要剥掉的字符集合**”，不是一个完整的词，下一节的警示框专门讲这个坑。

### removeprefix()、removesuffix()：去掉固定的开头或结尾

`removeprefix("app-")` 去掉开头的 `"app-"`，`removesuffix(".log")` 去掉结尾的 `".log"`。如果开头或结尾对不上，就原样返回，不会误删。这两个方法从 Python 3.9 开始提供。

```python
filename = "app-apple.log"
print(filename.removeprefix("app-"))
print(filename.removesuffix(".log"))
print(filename.removeprefix("xyz-"))    # 开头不是 "xyz-"，原样返回
```

```text
apple.log
app-apple
app-apple.log
```

**什么时候用**：去掉文件名的固定前缀或扩展名、去掉编号前面的固定字母、去掉 `"金额:"` 这类字段名。

:::warning{title="千万别用 strip('app-') 去前缀！"}
`strip(chars)`、`lstrip(chars)`、`rstrip(chars)` 接收的是**要剥掉的字符集合**，而不是完整子串！执行 `"app-apple.log".lstrip("app-")` 会把开头的 `a`、`p`、`-` 持续剥到第一个不在集合里的字符为止，结果竟然变成了 `'le.log'`（把 `apple` 的 `app` 也啃掉了）！剥离固定前缀或后缀，**一律使用 `removeprefix("app-")` 和 `removesuffix(".log")`**。
:::

```python
filename = "app-apple.log"
print("lstrip 误伤:", filename.lstrip("app-"))
print("精确剥离:", filename.removeprefix("app-").removesuffix(".log"))
```

```text
lstrip 误伤: le.log
精确剥离: apple
```

### split()：按分隔符切成多段

`split(",")` 在每个逗号处切一刀，把一个字符串切成好几段，结果放在一个:term[列表]{id=py-term-list}里。打印出来带方括号 `[...]`，可以先把它理解成“按顺序装着多个值的容器”，用 `parts[0]`、`parts[1]` 按位置取出每一段（规则和字符串下标一样，从 0 开始）。列表会在下一阶段详细讲。

```python
line = "A1024,59.90,上海"
parts = line.split(",")
print(parts)
print(parts[0], parts[2])

print("退款   到账".split())             # 不传参数：按任意多个连续空白切
print("退款   到账".split(" "))          # 只按一个空格切：中间多出空字符串
print("时间:12:30:00".split(":", maxsplit=1))   # 只切第一刀
```

```text
['A1024', '59.90', '上海']
A1024 上海
['退款', '到账']
['退款', '', '', '到账']
['时间', '12:30:00']
```

逐行看懂这三种写法：

- `split(",")`：格式固定的数据（CSV 一行、`|` 分隔的日志）显式写出分隔符；
- `split()` 什么都不传：按任意多个连续空格、制表符、换行切，并自动丢掉空串，适合人工录入、空格数量不固定的文本；
- `split(":", maxsplit=1)`：最多切 1 刀。值里本身也带冒号（例如时间 `12:30:00`）时，只切第一个冒号才能得到“键”和“值”两段。

### join()：把多段拼成一个字符串

**跟着视频看**　Khan Academy · String methods（英文）　[00:55 点号调用](https://www.youtube.com/watch?v=JJ5Cq6I9lbs&t=55s) · [03:20 拆分 split](https://www.youtube.com/watch?v=JJ5Cq6I9lbs&t=200s) · [04:20 连接 join](https://www.youtube.com/watch?v=JJ5Cq6I9lbs&t=260s) · [Python 中文文档](https://docs.python.org/zh-cn/3/library/stdtypes.html#str.join)

为什么是 `", ".join(cities)`，而不是 `cities.join(", ")`？点号前面的对象决定了可以调用哪些方法。`join` 是字符串的方法，分隔符本身就是一个字符串。把它先存到变量里，写法就熟悉了。

```python
text = "上海,北京,深圳"
cities = text.split(",")
separator = " / "
print(separator.join(cities))
```

| 表达式 | 点号前的对象 | 括号里的参数 | 返回值 |
| --- | --- | --- | --- |
| `text.split(",")` | 原文本 | 分隔符 | `["上海", "北京", "深圳"]`，列表 |
| `separator.join(cities)` | 分隔符 | 要连接的各段文字 | `"上海 / 北京 / 深圳"`，字符串 |
| `cities.join(",")` | 列表 | 分隔符 | 列表没有这个方法，报 `AttributeError` |

分隔符只放在相邻元素之间。参数也可以是字符串本身，例如 `"-".join("ABC")` 得到 `"A-B-C"`。如果想连接的是单词而非字母，先拆成单词列表。试一试，把上面的分隔符换成空串，预测结果再运行。

不指定分隔符的 `split()` 会合并连续空白，所以再用一个空格连接时，不一定能还原原来的空白。

```python
cities = ["上海", "北京", "深圳"]
print(", ".join(cities))
print("-".join(["2026", "12", "15"]))
print("".join(["A", "1024"]))            # 分隔符是空串：直接首尾相连
```

```text
上海, 北京, 深圳
2026-12-15
A1024
```

`join` 只在相邻元素**之间**插入分隔符，末尾不会多出一个。拼接多段文本时，遵循“代码示例”区 [把多个片段拼成一行](#snippet-py-str-join) 的推荐写法，用 `join` 代替循环 `+=`。

`join` 要求列表里**全部是字符串**，混进一个数字就报错：

```python
print(",".join(["A1024", 59.9]))
```

```text
Traceback (most recent call last):
  File "report.py", line 1, in <module>
    print(",".join(["A1024", 59.9]))
          ~~~~~~~~^^^^^^^^^^^^^^^^^
TypeError: sequence item 1: expected str instance, float found
```

报错的意思是“第 1 项（从 0 数）应该是 str，却拿到了 float”。先用 `str(59.9)` 把数字转成文本即可：`",".join(["A1024", str(59.9)])` 得到 `'A1024,59.9'`。

### in、startswith()、endswith()：判断包含、开头与结尾

这三个写法的结果都是 `True`（是）或 `False`（否），也就是上一课讲过的:term[布尔值]{id=py-term-bool}。

- `"10" in s`：`s` 里有没有 `"10"` 这一段（`in` 是运算符，不是方法，所以不写点号）；
- `s.startswith("A")`：是不是以 `"A"` 开头；
- `s.endswith(".csv")`：是不是以 `".csv"` 结尾。

```python
order_no = "A1024"
print("10" in order_no)
print("99" in order_no)
print(order_no.startswith("A"))
print("report.csv".endswith(".csv"))
print("report.CSV".endswith(".csv"))     # 大小写不同，不算
```

```text
True
False
True
True
False
```

**什么时候用**：按编号开头字母区分订单类型、按扩展名挑出 CSV 文件、检查一行日志里有没有 `"ERROR"`。最后一行说明比较是区分大小写的，后面的 `lower()` 一节会讲怎么处理。

### find()：查找位置，以及为什么判断“有没有”要用 in

`s.find(sub)` 返回 `sub` 第一次出现的**下标**，找不到时返回 `-1`。它适合“找到冒号在哪，再从那里往后切”这种需要位置的场景：

```python
s = "订单号:A1024"
pos = s.find(":")
print(pos)
print(s[pos + 1:])
print(s.find("#"))
```

```text
3
A1024
-1
```

但**不要用 `find` 判断“有没有”**。`find` 找到开头时返回 `0`，找不到时返回 `-1`，而上一课讲过：`0` 会被当成“假”，`-1` 却是“真”，结果正好颠倒。`bool(...)` 能显示一个值被当成真还是假：

```python
s = "订单号:A1024"
print(s.find("订单"), bool(s.find("订单")))   # 明明找到了，却被当成“假”
print(s.find("#"), bool(s.find("#")))         # 明明没找到，却被当成“真”
print("订单" in s, "#" in s)                  # 用 in 判断，结果直接正确
```

```text
0 False
-1 True
True False
```

### isdigit()：判断是不是全由数字组成

`s.isdigit()` 在非空且所有字符都是数字字符时返回 `True`，范围包含上标数字，例如 `"²".isdigit()` 为 `True`。小数点、负号和空格不属于数字字符。

```python
print("2024".isdigit())
print("20.5".isdigit())
print("-3".isdigit())
print(" 12".isdigit())
print("".isdigit())
```

```text
True
False
False
False
False
```

订单后缀只接受 ASCII 的 0 到 9 时，取 `tail = "A1024"[1:]`，再判断 `tail.isascii() and tail.isdecimal()`。如果想解析小数，请用 `float()` 并处理转换失败，见[异常处理](/learn/python/exceptions)。

### replace()：替换或删除一段文字

`s.replace(旧, 新)` 把**所有**出现的“旧”换成“新”。“新”写成空字符串 `""`，就是删除。第三个参数可以限制最多替换几次。

```python
phone = "138-0013-8000"
print(phone.replace("-", ""))                        # 删除所有短横线
print("满100减10，满200减30".replace("满", "每满", 1))   # 只换第 1 处

amount = "1,234.50"
print(float(amount.replace(",", "")))                # 先去千分位逗号再转小数
```

```text
13800138000
每满100减10，满200减30
1234.5
```

最后一行出现了上一课的 `float()`：它把文本 `"1234.50"` 转成:term[浮点数]{id=py-term-float}（float，带小数点的数）`1234.5`，转换后才能参与加减乘除。浮点数不保留末尾多余的 0，所以显示成 `1234.5`。千分位逗号必须先 `replace` 掉，`float("1,234.50")` 会直接报 `ValueError`。

### lower()、upper()：统一大小写

`lower()` 把英文字母全部转成小写，`upper()` 转成大写；中文、数字和符号不受影响。

```python
code = "Sku-k01"
print(code.upper())
print(code.lower())
print("Yes" == "yes")
print("Yes".lower() == "yes")
print("上海A".lower())
```

```text
SKU-K01
sku-k01
False
True
上海a
```

**什么时候用**：比较用户输入（`"YES"`、`"Yes"`、`"yes"` 都应该算同一个答案）时，先把两边都 `.lower()` 再用 `==` 比较；统一商品编码、邮箱这类不区分大小写的数据。

### len()：数一数有几个字符

`len(s)` 返回字符串里有几个字符。它是**函数**而不是方法，写成 `len(s)`，不是 `s.len()`。空格也算字符，一个汉字算一个字符：

```python
print(len("A1024"))
print(len("上海"))
print(len("  上海  "))
print(len(""))
```

```text
5
2
6
0
```

**什么时候用**：校验手机号是不是 11 位、编号长度对不对、输入是不是空的。

### 方法可以连着写

先看上一步的返回类型。下面三个方法都返回字符串，可以从左到右连写。换成 `raw.split().lower()` 会报错，因为列表没有 `lower()` 方法。

```python
raw = "  SKU-K01 \n"
clean = raw.strip().lower().replace("-", "_")
print(clean)
```

```text
sku_k01
```

执行顺序是：`raw.strip()` 得到 `"SKU-K01"`，对它 `.lower()` 得到 `"sku-k01"`，再 `.replace("-", "_")` 得到 `"sku_k01"`。连写超过三四个方法时，拆成几行分别赋值更容易排查。

### 一张表回顾

| 方法 | 一句话作用 | 例子 → 结果 |
| --- | --- | --- |
| `s.strip()` | 去掉两头空白（`lstrip` 左、`rstrip` 右） | `"  上海 \n".strip()` → `'上海'` |
| `s.removeprefix(p)` | 去掉固定开头，对不上就原样返回 | `"app-a.log".removeprefix("app-")` → `'a.log'` |
| `s.removesuffix(x)` | 去掉固定结尾 | `"a.log".removesuffix(".log")` → `'a'` |
| `s.split(sep)` | 按分隔符切成列表；不传参按连续空白切 | `"a,b".split(",")` → `['a', 'b']` |
| `sep.join(items)` | 用分隔符把字符串列表连起来 | `"-".join(["a", "b"])` → `'a-b'` |
| `sub in s` | 有没有这一段 | `"10" in "A1024"` → `True` |
| `s.startswith(p)` / `s.endswith(x)` | 是不是以它开头 / 结尾 | `"a.csv".endswith(".csv")` → `True` |
| `s.find(sub)` | 第一次出现的下标，找不到是 `-1` | `"a:b".find(":")` → `1` |
| `s.isdigit()` | 非空且全是数字字符（含非 ASCII） | `"20.5".isdigit()` → `False` |
| `s.replace(old, new)` | 全部替换，`new` 为 `""` 即删除 | `"1-2-3".replace("-", "")` → `'123'` |
| `s.lower()` / `s.upper()` | 英文转小写 / 大写 | `"Ab".lower()` → `'ab'` |
| `len(s)` | 字符个数（函数，不是方法） | `len("上海")` → `2` |

## f-string：把变量和格式写进字符串

在字符串引号前加字母 `f`，花括号 `{表达式:格式说明}` 内就能直接求值，并控制对齐、千分位与小数位（速查表见 [f-string 格式化](/cheatsheets#cs-py-cs-fstring)）：

```python
sku = "K-01"
revenue = 12345.6
rate = 0.1864

print(f"商品 {sku} | 营收 {revenue:,.2f} 元 | 转化率 {rate:.1%}")
print(f"调试自检: {sku=} {round(revenue)=}")
```

```text
商品 K-01 | 营收 12,345.60 元 | 转化率 18.6%
调试自检: sku='K-01' round(revenue)=12346
```

逐段拆开看：

- `{sku}`：花括号里只写变量名，就原样填进去；
- `{revenue:,.2f}`：冒号后面是格式说明，从左往右读。`,` 表示加千分位逗号，`.2` 表示保留 2 位小数，`f` 表示按普通小数显示（f 是 fixed-point，定点小数的缩写），所以 `12345.6` 显示成 `12,345.60`；
- `{rate:.1%}`：`%` 表示乘以 100 再加百分号，`.1` 保留 1 位小数，`0.1864` 显示成 `18.6%`；
- `{sku=}`：等号让 f-string 把“表达式本身”和“它的值”一起印出来，排错时很方便；
- `round(revenue)`：内置函数 `round` 把小数四舍五入成整数，`round(12345.6)` 得到 `12346`；`round(x, 2)` 则保留 2 位小数。

下表每一行都可以单独复制运行：

| 格式说明符 | 示例 | 输出结果 | 拆开读 | 典型场景 |
| --- | --- | --- | --- | --- |
| `:.2f` | `f"{1234.5:.2f}"` | `'1234.50'` | 2 位小数，按小数显示 | 保留两位小数（不足补 0） |
| `:,.2f` | `f"{1234.5:,.2f}"` | `'1,234.50'` | 千分位 + 2 位小数 | 财务报表金额 |
| `:.1%` | `f"{0.256:.1%}"` | `'25.6%'` | 乘 100 加 `%`，1 位小数 | 转化率、占比 |
| `:05d` | `f"{42:05d}"` | `'00042'` | 宽 5 位，不足补 `0`，`d` 表示整数 | 固定宽度流水号 |
| `:>6` | `f"{'上海':>6}"` | `'    上海'` | `>` 右对齐，总宽 6 | 终端对齐列 |
| `:<6` / `:^6` | `f"{'上海':^6}"` | `'  上海  '` | `<` 左对齐，`^` 居中 | 终端对齐列 |
| `{expr=}` | `f"{1234.5=}"` | `'1234.5=1234.5'` | 同时显示表达式与值 | 排错打印 |

格式说明可以组合：`{amount:>10,.2f}` 读作“右对齐占 10 格、加千分位、保留两位小数”，代码示例区的订单解析就用了这种写法。

:::tip{title="f-string 绝不能用来拼接 SQL 语句！"}
f-string 适合拼装展示给人看的日志、报表与提示文本；但把用户输入的变量拼进数据库查询时，使用 f-string 会制造致命的 **SQL 注入漏洞**（见 [参数化查询防 SQL 注入](/cheatsheets#cs-sql-cs-param-anti-injection)），数据库查询必须使用 `?` 或 `:name` 参数化占位符。
:::

:::deep-dive{title="Unicode 字符、UTF-8 字节与为什么循环 += 会变慢"}
**`str` 与 `bytes` 的严格区分。** Python 3 中，`str` 是抽象的 **Unicode 字符序列**，`len("上海")` 等于 `2`（两个字符）；而文件落盘、网络传输用的是编码后的字节序列 `bytes`。把文本转字节叫 `.encode("utf-8")`，把字节转回文本叫 `.decode("utf-8")`。UTF-8 中每个常用汉字占 3 字节，所以字节长度是 6：

```python
data = "上海".encode("utf-8")
print(data, len(data))
print(data.decode("utf-8"))
```

```text
b'\xe4\xb8\x8a\xe6\xb5\xb7' 6
上海
```

在 [pathlib：路径处理与文件读写](/learn/python/pathlib-files) 中要求读写文件显式写 `encoding="utf-8"`，正是为了跨操作系统统一这一层转换。

**为什么大量片段拼接要用 `"".join(parts)`？** 因为 `str` 不可变，循环执行 10,000 次 `s = s + piece`，理论上每次都要申请一块更大的内存并把前面已经拼好的所有字符重新拷贝一遍，累计拷贝次数高达 $1 + 2 + \dots + n = O(n^2)$。虽然 CPython 对局部变量引用计数为 1 的 `s += piece` 做了原地扩容优化，但在其它解释器（如 PyPy）或复杂引用下该优化并不保证生效；而 `"".join(parts)` 先遍历一遍算出总长度，**只分配一次内存**就把所有片段拷入，在任何 Python 实现中都稳定是 $O(n)$ 线性时间。
:::

## 动手小练习

编写一段 8 行以内的数据清洗代码并打印结果：

1. 给定一行脏日志 `line = "  [INFO] order=A009 amount=120.5  \n"`；
2. 用 `strip()` 去掉首尾空白与换行，用 `split()` 切成三段，再用 `removeprefix("order=")`、`removeprefix("amount=")` 取出订单号 `A009` 与金额文本 `"120.5"`；
3. 用 `float()` 把金额转成小数，用 f-string 输出对齐格式：`A009 ->   120.50 元`（提示：`{amount:>8.2f}`）；
4. 学完下一节循环和之后的数据结构后，你还可以在实战案例 [客服工单关键词统计](/projects/py-case-ticket-keywords) 中综合运用 `split()`、`startswith("A")` 与 `isdigit()` 完成真实工单分词清洗。

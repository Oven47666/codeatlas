## 两种最常见的数据交换格式

从业务系统导出的报表、从网站下载的数据、调用接口拿到的结果，十有八九是 :term[CSV]{id=py-term-csv} 或 :term[JSON]{id=py-term-json}。Python 标准库里的 `csv` 和 `json` 模块可以直接读写它们，不需要安装任何东西。

| | CSV | JSON |
| --- | --- | --- |
| 长什么样 | 一行一条记录，字段用逗号分隔，第一行通常是表头 | 花括号、方括号嵌套的键值结构 |
| 适合的数据 | 二维表格：每行字段都一样 | 嵌套结构：一个订单里有多个商品 |
| 常见来源 | Excel 导出、数据库导出、报表下载 | 网络接口返回、配置文件、日志 |
| 读进 Python 后 | 每行是一个字典（或列表），**所有值都是字符串** | 字典、列表、字符串、数字、`True`/`False`、`None` |
| 标准库 | `csv` | `json` |

## 读 CSV：按列名取值

`csv.DictReader` 把每一行读成一个字典，键是表头里的列名。下面先写出一个小文件，再把它读回来：

```python
import csv
from pathlib import Path

Path("orders.csv").write_text(
    "id,city,amount,paid\nA1,上海,120,yes\nA2,北京,85.5,no\nA3,上海,60,yes\n",
    encoding="utf-8",
)

with open("orders.csv", newline="", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))

print(rows[0])
paid_total = sum(float(r["amount"]) for r in rows if r["paid"] == "yes")
print(len(rows), paid_total)
```

```text
{'id': 'A1', 'city': '上海', 'amount': '120', 'paid': 'yes'}
3 180.0
```

两个要点：

1. **所有值都是字符串**。`'120'` 带着引号，必须用 `float()` 或 `int()` 转换后才能计算；`'yes'` 也只是文本，要自己和 `"yes"` 比较。
2. **打开文件时传 `newline=""`**。`csv` 模块自己处理换行符，这个参数告诉 `open` 不要插手，否则字段内含换行的数据会读错，Windows 上写文件还会多出空行（下面的“深入理解”解释了原因）。

为什么不直接用 `line.split(",")`？因为字段本身可能包含逗号，这时 CSV 会用双引号把整个字段括起来，简单的切分就会切错：

```python
import csv
import io

text = 'name,address\n张三,"上海市, 浦东新区"\n'
print(text.splitlines()[1].split(","))
print(next(csv.DictReader(io.StringIO(text))))
```

```text
['张三', '"上海市', ' 浦东新区"']
{'name': '张三', 'address': '上海市, 浦东新区'}
```

`io.StringIO` 把一个字符串包装成“像文件一样”的对象，方便演示；读真实文件时换成 `open(...)` 即可。`next(...)` 从读取器里取出**下一行**，这里第一次调用取到的就是第一行数据（表头已经被 `DictReader` 用作键了）。

| 读取方式 | 每行得到 | 适合 |
| --- | --- | --- |
| `csv.DictReader(f)` | 字典，按列名取值 `row["city"]` | 有表头的文件，**首选** |
| `csv.reader(f)` | 列表，按位置取值 `row[1]` | 没有表头，或列名重复 |

没有表头的文件用 `csv.reader`，每一行是一个列表，第一行也被当作普通数据：

```python
import csv
import io

text = "A1,上海,120\nA2,北京,85.5\n"
for row in csv.reader(io.StringIO(text)):
    print(row, row[1], float(row[2]))
```

```text
['A1', '上海', '120'] 上海 120.0
['A2', '北京', '85.5'] 北京 85.5
```

和 `DictReader` 一样，每个值都是字符串，`row[2]` 要 `float()` 之后才能计算；区别只是按位置 `row[1]` 取值，而不是按列名。

## 写 CSV：给 Excel 用户看的文件

“代码示例”区的 [按城市汇总 CSV 中的金额](#snippet-py-csv-dict) 演示了完整的“读取、汇总、写出”流程。写文件用 `csv.DictWriter`：先告诉它有哪些列（`fieldnames`），写表头，再逐行写入字典。

如果文件要给同事用 Excel 直接双击打开，:term[编码]{id=py-term-encoding}要用 `utf-8-sig`：

```python
import csv
from pathlib import Path

rows = [{"city": "上海", "total": 180.0}, {"city": "北京", "total": 85.5}]
with open("city_totals.csv", "w", newline="", encoding="utf-8-sig") as f:
    writer = csv.DictWriter(f, fieldnames=["city", "total"])
    writer.writeheader()
    writer.writerows(rows)

data = Path("city_totals.csv").read_bytes()   # 按字节读取，查看文件的原始内容
print(data[:3], data.count(b"\r\n"))
```

```text
b'\xef\xbb\xbf' 3
```

`utf-8-sig` 会在文件开头写入 3 个特殊字节（称为 BOM），Excel 看到它就知道这是 UTF-8 编码；没有 BOM 时，中文 Windows 上的 Excel 会按 GBK 解析，中文全部变成乱码。输出的第二个数字说明 `csv` 模块用 `\r\n` 作为每行的结尾，这是 CSV 规范的约定。

| `open` 参数 | 读 CSV | 写 CSV |
| --- | --- | --- |
| `newline` | `""` | `""` |
| `encoding` | 一般 `"utf-8"`；Excel 另存的文件可能是 `"utf-8-sig"` 或 `"gbk"` | 程序之间交换用 `"utf-8"`；给 Excel 打开用 `"utf-8-sig"` |
| 模式 | `"r"`（默认） | `"w"` 覆盖写；`"a"` 追加（不要重复写表头） |

:::warning{title="读到乱码或 UnicodeDecodeError 时"}
别人用 Excel 另存为“CSV（逗号分隔）”的文件，在中文 Windows 上通常是 GBK 编码。用 `encoding="utf-8"` 读取会报 `UnicodeDecodeError`，这时改成 `encoding="gbk"`；文件开头多出一个看不见的 `﻿` 字符（第一个列名变成 `'﻿id'`），说明文件带了 BOM，改用 `encoding="utf-8-sig"` 读取。编码的原理见 [pathlib 与文件读写](/learn/python/pathlib-files)。
:::

## JSON：Python 对象与文本之间的转换

JSON 的结构和 Python 的字典、列表几乎一一对应，转换规则如下：

| Python | JSON | 注意 |
| --- | --- | --- |
| `dict` | 对象 `{}` | 键会被转成字符串 |
| `list`、`tuple` | 数组 `[]` | 元组读回来会变成列表 |
| `str` | 字符串 | JSON 只能用双引号 |
| `int`、`float` | 数字 | |
| `True` / `False` | `true` / `false` | 小写 |
| `None` | `null` | |

```python
import json

data = {"id": 1, "tags": ("新品", "促销"), "paid": True, "coupon": None, 2026: "年份"}
text = json.dumps(data, ensure_ascii=False)
print(text)

back = json.loads(text)
print(back["tags"], back["2026"], back == data)
```

```text
{"id": 1, "tags": ["新品", "促销"], "paid": true, "coupon": null, "2026": "年份"}
['新品', '促销'] 年份 False
```

转换一来一回之后，元组变成了列表，整数键 `2026` 变成了字符串 `"2026"`，所以 `back == data` 是 `False`。保存到 JSON 的数据最好只用字符串作键、用列表而不是元组。

`json` 模块的四个函数很好记：**带 `s` 的处理字符串（string），不带 `s` 的处理文件。**

| 函数 | 方向 | 输入 → 输出 |
| --- | --- | --- |
| `json.dumps(obj)` | Python → JSON | 对象 → 字符串 |
| `json.loads(text)` | JSON → Python | 字符串 → 对象 |
| `json.dump(obj, f)` | Python → JSON | 对象 → 写入已打开的文件 |
| `json.load(f)` | JSON → Python | 从已打开的文件读取 → 对象 |

“代码示例”区的 [把订单写成 JSON](#snippet-py-json-ensure-ascii) 对比了 `ensure_ascii` 参数：默认值 `True` 会把中文转义成 `\u4e0a\u6d77` 这样的编码，数据没错但人读不懂。写文件时加上 `ensure_ascii=False, indent=2`，得到的 JSON 既保留中文，又带缩进便于阅读。

上面用的是处理字符串的 `dumps` / `loads`，下面是处理文件的 `dump` / `load`。`dump` 需要两个参数：要保存的对象和一个以写模式打开的文件；`load` 接收一个以读模式打开的文件，返回读出的对象：

```python
import json
from pathlib import Path

report = {"passed": ["小红", "小明"], "count": 2}
with open("report.json", "w", encoding="utf-8") as f:
    json.dump(report, f, ensure_ascii=False, indent=2)

print(Path("report.json").read_text(encoding="utf-8"))

with open("report.json", encoding="utf-8") as f:
    loaded = json.load(f)
print(loaded == report, loaded["count"])
```

```text
{
  "passed": [
    "小红",
    "小明"
  ],
  "count": 2
}
True 2
```

`indent=2` 让每一层缩进 2 个空格，文件打开就能读；读回来的字典和原来的完全相等（这里只用了字符串键和列表，没有上面提到的元组、整数键问题）。

### 无法直接转换的类型

日期、`Decimal`、集合等类型在 JSON 里没有对应物，直接转换会报错：

```python
import json
from datetime import date

record = {"day": date(2026, 12, 15), "amount": 99.5}
try:
    json.dumps(record)
except TypeError as err:
    print("TypeError:", err)

print(json.dumps(record, default=str))
```

```text
TypeError: Object of type date is not JSON serializable
{"day": "2026-12-15", "amount": 99.5}
```

`from datetime import date` 从标准库取出日期类型，`date(2026, 12, 15)` 创建一个“2026 年 12 月 15 日”的日期对象。`default=str` 的意思是“遇到不认识的类型，就调用 `str()` 把它转成字符串”，日期转成文本后是 `"2026-12-15"` 这种标准格式（ISO 格式）。读回来时它仍然是字符串，需要日期对象就用 `date.fromisoformat()` 转回去：

```python
import json
from datetime import date

text = json.dumps({"day": date(2026, 12, 15)}, default=str)
day_text = json.loads(text)["day"]
day = date.fromisoformat(day_text)
print(repr(day_text), type(day).__name__, day.year, day.month, day.day)
```

```text
'2026-12-15' date 2026 12 15
```

转回日期对象之后，才能取出年、月、日，或者和别的日期比较先后。

### JSON Lines：一行一个 JSON

日志、批量导出的接口数据、大模型的训练与评测数据集，经常使用 **JSON Lines**（扩展名 `.jsonl`）格式：每一行是一个独立的 JSON 对象。它可以一行一行地追加写入、逐行读取，不必把整个文件一次性读进内存。

```python
import json

events = [{"user": "u1", "action": "登录"}, {"user": "u2", "action": "下单"}]
with open("events.jsonl", "w", encoding="utf-8") as f:
    for event in events:
        f.write(json.dumps(event, ensure_ascii=False) + "\n")

with open("events.jsonl", encoding="utf-8") as f:
    loaded = [json.loads(line) for line in f if line.strip()]
print(len(loaded), loaded[1]["action"])
```

```text
2 下单
```

:::tip{title="数据一大，换 pandas"}
几千行以内的 CSV，用 `csv` 模块完全够用。需要筛选、分组、合并多个文件时，[pandas](/learn/python/pandas-basics) 的 `pd.read_csv()` 一行就能读成表格，还会自动推断数值类型；但理解了本节的“所有值都是字符串”“编码”“newline”，你才知道 pandas 帮你省掉了哪些步骤，出问题时也知道从哪里查。
:::

:::deep-dive{title="open 的 newline 参数到底在防什么"}
文本模式下，Python 的 `open` 默认开启“通用换行”：**读取**时把 `\r\n`、`\r` 都转换成 `\n`；**写入**时把 `\n` 转换成操作系统的换行符，Windows 上是 `\r\n`。

`csv` 模块遵循 CSV 规范（RFC 4180），写入时自己在每行末尾加上 `\r\n`。如果文件没有用 `newline=""` 打开，Windows 上 `\r\n` 中的 `\n` 会再被转换一次，变成 `\r\r\n`，Excel 打开时每行之间就多出一个空行。读取时，带引号的字段里可能本来就含有换行符（比如备注栏里的多行文字），通用换行的转换会破坏这些数据。`newline=""` 关闭了这两种转换，把换行符的处理完全交给 `csv` 模块。

JSON 这边也有一个细节：Python 的 `json.dumps(float("nan"))` 默认输出 `NaN`，这**不是**合法的 JSON，其他语言的解析器可能直接报错。数据里可能出现缺失值时，传入 `allow_nan=False` 让问题在写出时就暴露，或者先把 NaN 转换成 `None`（对应 `null`）。
:::

## 在实战中练习

1. 用 Excel 或记事本新建一个 `scores.csv`（列：`name,score`），用 `DictReader` 读取，打印最高分的学生。再用 `DictWriter` 写出一个只包含及格学生的新文件，用 Excel 打开检查中文是否正常。
2. 把练习 1 的结果整理成 `{"passed": [...], "count": 2}` 的结构，用 `json.dump` 写成带缩进的 JSON 文件，再用 `json.load` 读回并比较是否相等。
3. 试着 `json.dumps({"tags": {"a", "b"}})`，阅读报错，再想办法把集合转换成可以保存的形式。

下一节 [异常处理](/learn/python/exceptions) 会教你如何应对文件不存在、数字格式不对这类“读到一半出错”的情况。学完后去做本阶段的综合实战 [按月份归档历史日志](/projects/py-case-log-archive)。

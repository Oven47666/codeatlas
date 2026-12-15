## 手写一个“存数据的类”有多麻烦

上一节的类既有数据又有规则。但项目里还有大量的类**主要就是用来装数据的**：一条订单、一件商品、一行配置。为它们手写 `__init__`，要把每个字段名写三遍（参数、`self.x`、等号右边）；这还不够，打印出来是 `<__main__.Order object at 0x...>`，看不到内容；两个字段完全相同的实例用 `==` 比较，结果却是 `False`。

“代码示例”区的 [定义订单记录](#snippet-py-dataclass-order) 把手写版本和 `@dataclass` 版本放在一起对比。`dataclass` 根据你写的**:term[类型标注]{id=py-term-type-hint}**，自动生成这些方法：

| 自动生成 | 作用 | 手写类的默认行为 |
| --- | --- | --- |
| `__init__` | 按字段顺序接收参数并赋值 | 需要自己写 |
| `__repr__` | 打印成 `Order(order_id='A1', amount=59.9, ...)` | 只显示类名和内存地址 |
| `__eq__` | 所有字段都相等时，两个实例就相等 | 只有同一个对象才相等 |
| 排序方法（`order=True` 时） | 按字段顺序比较大小，可以直接 `sorted` | 不能比较大小 |
| `__hash__`（`frozen=True` 时） | 实例可以作为字典的键、放进集合 | 按对象身份计算 |

## 定义一个 dataclass

在类定义上方加 `@dataclass`，类体里用 `字段名: 类型` 的形式列出字段，可以给后面的字段写默认值：

```python
from dataclasses import dataclass

@dataclass
class Product:
    sku: str
    name: str
    price: float
    stock: int = 0

p = Product("K-01", "静音键盘", 199.0)
print(p)
print(p == Product("K-01", "静音键盘", 199.0), p.stock)
p.stock += 5
print(p)
```

```text
Product(sku='K-01', name='静音键盘', price=199.0, stock=0)
True 0
Product(sku='K-01', name='静音键盘', price=199.0, stock=5)
```

`@dataclass` 是一个**:term[装饰器]{id=py-term-decorator}**：写在 `class` 或 `def` 上方、以 `@` 开头，作用是对下面定义的东西进行加工，这里是给类添上自动生成的方法。dataclass 生成的仍然是普通的类，你可以照常给它添加方法和 `@property`。

两条书写规则：

1. **没有默认值的字段必须写在有默认值的字段前面**，和函数参数的规则一样。写反了会在定义类时报错：`TypeError: non-default argument 'amount' follows default argument 'status'`。
2. **类型标注只是说明，不会被检查**。`Product("K-01", "键盘", "199")` 不会报错，`price` 里存进的是字符串，直到计算时才出问题。需要校验时见下面的 `__post_init__`。

## 可变的默认值：field(default_factory=...)

还记得 [可变对象作默认参数](/learn/python/function-params) 的陷阱吗？dataclass 直接把这条路堵死了：字段默认值写成 `[]`，定义类时就会报错。正确写法是用 `field(default_factory=list)`，意思是“每创建一个实例，就调用一次 `list()` 生成一个新列表”：

```python
from dataclasses import dataclass, field

try:
    @dataclass
    class BadOrder:
        order_id: str
        tags: list = []
except ValueError as err:
    print("ValueError:", err)

@dataclass
class Order:
    order_id: str
    tags: list[str] = field(default_factory=list)

a, b = Order("A1"), Order("A2")
a.tags.append("加急")
print(a.tags, b.tags)
```

```text
ValueError: mutable default <class 'list'> for field tags is not allowed: use default_factory
['加急'] []
```

`default_factory` 接收的是一个**不带括号的函数名**：`list`、`dict`、`set`，或者你自己写的无参数函数。

## \_\_post\_init\_\_：创建后的校验与转换

自动生成的 `__init__` 只负责赋值。需要在创建实例时检查数据、转换类型，就定义 `__post_init__` 方法，它会在 `__init__` 赋值完成后被自动调用：

```python
from dataclasses import dataclass

@dataclass
class OrderLine:
    name: str
    price: float
    quantity: int = 1

    def __post_init__(self):
        if self.quantity < 1:
            raise ValueError(f"数量必须至少为 1，收到 {self.quantity}")
        self.price = round(float(self.price), 2)

    @property
    def subtotal(self):
        return round(self.price * self.quantity, 2)

line = OrderLine("鼠标", "59.9", 2)
print(line, line.subtotal)

try:
    OrderLine("键盘", 199, 0)
except ValueError as err:
    print(err)
```

```text
OrderLine(name='鼠标', price=59.9, quantity=2) 119.8
数量必须至少为 1，收到 0
```

从 CSV 读进来的价格是字符串 `"59.9"`，`__post_init__` 把它统一转成了浮点数；不合法的数量在创建时就被拒绝，而不是等到算账时才发现。

## frozen 与 order：不可变、可排序

`@dataclass(...)` 的括号里可以传参数，改变生成的行为：

| 参数 | 默认 | 打开后 |
| --- | --- | --- |
| `frozen=True` | `False` | 字段创建后不能修改，赋值会报 `FrozenInstanceError`；实例可哈希，能当字典的键 |
| `order=True` | `False` | 生成 `<`、`>` 等比较方法，按字段**定义的顺序**逐个比较，可以直接 `sorted`、`max` |
| `kw_only=True` | `False` | 所有字段只能用关键字传入，字段多时防止传错位置（Python 3.10+） |
| `slots=True` | `False` | 使用 `__slots__` 存储属性，更省内存，不能再随意添加新属性（Python 3.10+） |

“代码示例”区的 [不可变、可排序的版本号](#snippet-py-dataclass-frozen) 同时用了 `frozen` 和 `order`：版本号按“主版本、次版本、修订号”的顺序比较，所以 `1.10` 大于 `1.2.3`，这正是按字符串比较会弄错的地方。

不可变的实例需要“修改”时，用 `dataclasses.replace` 生成一个改了部分字段的新实例；需要保存成 JSON 时，用 `asdict` 先转成字典：

```python
import json
from dataclasses import asdict, dataclass, replace

@dataclass(frozen=True)
class Coupon:
    code: str
    discount: float
    min_spend: float = 0.0

c = Coupon("NEW10", 0.9)
c2 = replace(c, min_spend=99.0)
print(c2)
print(json.dumps(asdict(c2)))
print(c == c2, hash(c) == hash(Coupon("NEW10", 0.9)))
```

```text
Coupon(code='NEW10', discount=0.9, min_spend=99.0)
{"code": "NEW10", "discount": 0.9, "min_spend": 99.0}
False True
```

:::warning{title="frozen 只冻住第一层"}
`frozen=True` 禁止的是给字段重新赋值。如果某个字段本身是列表，列表里的内容仍然可以修改：`coupon.tags.append("x")` 不会报错。真正需要整体不可变时，这类字段改用元组 `tuple[str, ...]`。
:::

## 几种“装数据”的方式怎么选

| 方式 | 优点 | 局限 | 适合 |
| --- | --- | --- | --- |
| 字典 | 随手就写，和 JSON 天然对应 | 键名拼错不报错，没有类型说明 | 临时数据、原样转发的接口数据 |
| 元组 | 轻量、不可变 | 只能按位置取值，字段多了记不住 | 两三个值的短记录 |
| `@dataclass` | 字段清楚，自动生成方法，可以加方法 | 不校验类型 | 程序内部的数据模型，**首选** |
| 普通类 | 完全自由 | 样板代码多 | 行为复杂、需要精细控制的对象 |
| [Pydantic](/learn/python/pydantic) 模型 | 自动校验和转换类型，报错信息清楚 | 需要安装第三方库 | 处理外部输入：接口请求、配置文件、大模型的结构化输出 |

:::tip{title="让 AI 生成数据模型时"}
可以直接要求“用 `@dataclass` 定义，列表字段使用 `field(default_factory=list)`，需要当字典键的加 `frozen=True`”。验收时重点看三处：有没有把 `[]` 或 `{}` 写成默认值，没有默认值的字段是否排在前面，需要校验的字段有没有在 `__post_init__` 里检查。
:::

:::deep-dive{title="@dataclass 是怎么“写”出代码的"}
`@dataclass` 在类定义完成之后运行。它读取类的 `__annotations__`（类型标注组成的字典，保持书写顺序），把每个带标注的名字当作一个字段，再**拼出方法的源代码字符串并执行**，生成 `__init__`、`__repr__`、`__eq__` 等方法挂到类上。所以生成的 `__init__` 和你手写的版本在速度上没有区别。

几个由此而来的细节：

- 没有类型标注的类变量（如 `MAX = 10`）不是字段，不会出现在 `__init__` 里；需要“有标注但不是字段”的类变量时，写成 `MAX: ClassVar[int] = 10`。
- 默认 `eq=True` 时，dataclass 会把 `__hash__` 设为 `None`：可变的实例如果可以当字典的键，修改字段后哈希值就变了，键会“丢”在字典里。只有同时设置 `frozen=True`，才会生成基于字段的 `__hash__`。
- 继承一个 dataclass 时，父类的字段排在前面、子类的字段排在后面；父类字段有默认值而子类新增的字段没有，就会触发“非默认参数跟在默认参数后面”的错误，`kw_only=True` 可以绕开这个限制。
- `slots=True` 会让每个实例不再携带 `__dict__` 字典，而是用固定的槽位存放属性。实例数量达到几十万时，内存占用明显下降。
:::

## 在实战中练习

1. 用 `@dataclass` 定义 `Student(name: str, scores: list[int])`，加一个 `@property` 计算平均分；`scores` 为空时平均分返回 `0`。
2. 读取上一章写出的 `orders.csv`，把每一行转换成一个 `OrderLine` 实例，在 `__post_init__` 里把价格和数量转换成数字。
3. 用 `frozen=True, order=True` 定义 `Money(yuan: int, fen: int)`，对一组金额排序，并试着修改其中一个的 `yuan`。

学完这两节，去完成本阶段的综合实战 [小店库存台账：用类与 dataclass 管理商品](/projects/py-case-stock-ledger)。

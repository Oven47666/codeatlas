## 什么时候需要类

到目前为止，我们用字典保存数据，用函数处理数据。比如会员卡：用字典 `{"owner": "Ada", "points": 0}` 记录持卡人和积分，再写几个函数 `earn(card, amount)`、`redeem(card, cost)` 去修改它。规模一大，问题就来了：

- 每个函数都要记得把字典传进去，键名写错一个字母（`"point"`）也不会报错；
- 任何地方都能直接改 `card["points"] = -100`，没有人检查积分会不会变成负数；
- “会员卡”这个概念的数据和行为散落在各处，读代码的人要自己拼起来。

**类**（class）把一类事物的**数据**和**操作这些数据的函数**放在一起。类是模板，按模板造出来的一个个具体东西叫**对象**或**:term[实例]{id=py-term-instance}**。

| 术语 | 含义 | 会员卡的例子 |
| --- | --- | --- |
| 类 | 模板，描述这类东西有什么数据、能做什么 | `MemberCard` |
| 实例（对象） | 按模板造出来的具体一个 | Ada 的卡、Bob 的卡 |
| 属性 | 实例身上的数据 | `card.owner`、`card.points` |
| 方法 | 定义在类里的函数，操作实例的数据 | `card.earn(59.9)` |
| `__init__` | 创建实例时自动调用的初始化方法 | 设置持卡人和初始积分 |
| `self` | 方法的第一个参数，指“当前这个实例” | 调用 `ada.earn()` 时 `self` 就是 `ada` |

## 定义一个类：\_\_init\_\_ 与 self

```python
class MemberCard:
    """会员卡：记录持卡人和积分。"""

    def __init__(self, owner, points=0):
        self.owner = owner
        self.points = points

    def earn(self, amount):
        """每消费 1 元积 1 分，不足 1 元的部分不计。"""
        self.points += int(amount)
        return self.points

ada = MemberCard("Ada")
bob = MemberCard("Bob", points=100)
ada.earn(59.9)
bob.earn(20)
print(ada.owner, ada.points, bob.points)
print(MemberCard.earn(ada, 10), type(ada).__name__, isinstance(bob, MemberCard))
```

```text
Ada 59 120
69 MemberCard True
```

逐步看发生了什么：

1. `MemberCard("Ada")` 像调用函数一样调用类，Python 先创建一个空的实例，再自动调用 `__init__(新实例, "Ada")`。
2. `__init__` 里的 `self.owner = owner` 把值存到这个实例身上，成为它的**实例属性**。
3. `ada.earn(59.9)` 调用:term[方法]{id=py-term-method}时，Python 自动把 `ada` 作为第一个参数传进去，所以它等价于 `MemberCard.earn(ada, 59.9)`。输出第二行的 `69` 就是用这种写法又积了 10 分的结果。

`ada` 和 `bob` 是两个独立的实例，各自保存自己的 `points`，互不影响。“代码示例”区的 [购物车类](#snippet-py-class-cart) 是另一个完整的例子：购物车实例里保存着一个“商品 → (单价, 数量)”的字典，`add` 方法负责合并同名商品的数量。

## 方法：守住数据的规则

类的一大好处是可以把规则写在方法里，让数据只能通过方法以正确的方式修改。比如积分不能被扣成负数：

```python
class MemberCard:
    def __init__(self, owner, points=0):
        self.owner = owner
        self.points = points

    def redeem(self, cost):
        if cost > self.points:
            raise ValueError(f"{self.owner} 的积分不足：需要 {cost}，只有 {self.points}")
        self.points -= cost

card = MemberCard("Ada", points=80)
card.redeem(50)
try:
    card.redeem(50)
except ValueError as err:
    print(err)
print(card.points)
```

```text
Ada 的积分不足：需要 50，只有 30
30
```

所有兑换都经过 `redeem`，检查只需要写一次。外部代码仍然可以直接写 `card.points = -100`，Python 并不阻止；约定俗成的做法是：**修改数据一律调用方法，不直接改属性**。不希望外部访问的属性，名字前加一个下划线（如 `self._history`），表示“内部使用”。

:::warning{title="定义方法时漏写 self"}
方法的第一个参数必须留给实例本身。写成 `def earn(amount):` 后，调用 `card.earn(10)` 会报：

`TypeError: MemberCard.earn() takes 1 positional argument but 2 were given`

“明明只传了 1 个参数，怎么说给了 2 个？”因为 `card` 被自动作为第一个参数传了进去。看到这个报错，先检查方法定义里有没有 `self`。
:::

## 实例属性与类属性

| | 实例属性 | 类属性 |
| --- | --- | --- |
| 在哪里定义 | `__init__` 等方法里，`self.x = ...` | 类体中、方法之外，`x = ...` |
| 属于谁 | 每个实例各自一份 | 整个类共享一份 |
| 适合放什么 | 每个对象自己的数据：持卡人、积分 | 所有实例共用的常量：积分倍率、税率 |

```python
class MemberCard:
    POINTS_PER_YUAN = 1          # 类属性：所有会员卡共用的积分规则

    def __init__(self, owner):
        self.owner = owner       # 实例属性：每张卡各自一份
        self.points = 0

    def earn(self, amount):
        self.points += int(amount * self.POINTS_PER_YUAN)

a, b = MemberCard("Ada"), MemberCard("Bob")
MemberCard.POINTS_PER_YUAN = 2   # 双倍积分活动：改一处，所有卡生效
a.earn(10)
b.earn(10)
print(a.points, b.points, vars(a))
```

```text
20 20 {'owner': 'Ada', 'points': 20}
```

`vars(a)` 显示实例自己保存的属性，里面没有 `POINTS_PER_YUAN`。读取 `self.POINTS_PER_YUAN` 时，Python 先在实例身上找，找不到再去类上找，所以所有实例都能读到同一个类属性。

正因为类属性是共享的，**千万不要把列表、字典这样的可变对象定义成类属性**。“代码示例”区的 [团队成员列表放在哪里](#snippet-py-class-attr-shared) 展示了后果：`members = []` 写在类体中，前端团队加入的成员也出现在了后端团队里。每个实例各自的数据，一律在 `__init__` 中创建。

## @property：按需计算的属性

会员等级完全由积分决定。如果把等级也存成一个属性，每次积分变化都要记得同步更新它，很容易漏掉。`@property` 让一个方法可以像属性一样读取，每次读取时现算：

```python
class MemberCard:
    def __init__(self, owner, points=0):
        self.owner = owner
        self.points = points

    @property
    def level(self):
        if self.points >= 1000:
            return "金卡"
        if self.points >= 200:
            return "银卡"
        return "普通卡"

card = MemberCard("Ada", points=180)
print(card.level)
card.points += 50
print(card.level)

try:
    card.level = "金卡"
except AttributeError as err:
    print("AttributeError:", err)
```

```text
普通卡
银卡
AttributeError: property 'level' of 'MemberCard' object has no setter
```

注意读取时写的是 `card.level`，没有括号。只定义了读取方法的 property 是只读的，给它赋值会报错，这正好防止了“手动把等级改成金卡”这种破坏数据一致性的操作。

## 类、字典和函数怎么选

| 情况 | 推荐 |
| --- | --- |
| 只是临时装几个值，用完就扔 | 字典或元组 |
| 一段独立的计算，输入决定输出 | 函数 |
| 一组数据总是和几个操作它的函数一起出现，还要守住规则 | 类 |
| 主要用来存放数据、方法很少 | [dataclass](/learn/python/dataclasses)（下一节） |

不要为了“面向对象”而写类。一个只有 `__init__` 和一个方法的类，往往写成一个函数更简单。

:::tip{title="让 AI 写类时，先说清楚数据和规则"}
给 AI 的描述最好包含三部分：这个类保存哪些数据（属性及类型）、提供哪些操作（方法名、参数、返回值）、必须守住哪些规则（积分不能为负、数量必须是正整数）。拿到代码后，重点检查两件事：可变对象有没有被写成类属性，规则是不是在每个修改数据的方法里都检查了。
:::

:::deep-dive{title="属性查找与绑定方法"}
每个实例都有一个字典 `__dict__`（`vars(实例)` 返回的就是它），保存着实例属性；类本身也有一个 `__dict__`，保存着类属性和所有方法。读取 `card.xxx` 时，Python 按“实例的 `__dict__` → 类的 `__dict__` → 父类……”的顺序查找。

这解释了类属性的两个现象：

- 读取 `self.POINTS_PER_YUAN` 时实例上没有，于是在类上找到；
- 如果写 `self.POINTS_PER_YUAN = 3`，这是**给实例新增了一个同名属性**，只遮住这一个实例的读取，类上的值和其他实例都不受影响。

方法本质上就是定义在类上的函数。通过实例访问 `card.earn` 时，Python 返回一个**绑定方法**对象：它把函数 `MemberCard.earn` 和实例 `card` 包在一起。调用它时，实例被自动塞到第一个参数位置，这就是 `self` 的来历，打印出来能看到 `<bound method MemberCard.earn of <__main__.MemberCard object at 0x...>>` 这样的内容。

在 Python 中类本身也是对象，它的类型是 `type`：`type(MemberCard)` 的结果是 `<class 'type'>`。所以类可以赋值给变量、作为参数传递，这正是很多框架能“根据你写的类自动生成功能”的基础。
:::

## 在实战中练习

1. 写一个 `ClickCounter` 类，有 `click()` 方法让计数加 1、`reset()` 方法清零，用 `@property` 提供 `is_zero`。
2. 给本节的 `MemberCard` 加一个 `history` 列表，每次 `earn` 和 `redeem` 都记录一条 `("earn", 59)` 这样的元组。注意 `history` 应该定义在哪里。
3. 把“代码示例”区购物车类的 `add` 改成：数量小于 1 时抛出 `ValueError`。

下一节 [dataclass](/learn/python/dataclasses) 会告诉你如何用几行代码定义“主要用来存数据”的类。两节学完后，去做本阶段的综合实战 [小店库存台账：用类与 dataclass 管理商品](/projects/py-case-stock-ledger)。

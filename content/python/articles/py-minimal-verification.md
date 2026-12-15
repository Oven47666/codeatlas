## 能跑通不等于写对了

自己写的函数、AI 生成的函数，大多数都“能跑”：给一个正常的输入，得到一个看起来合理的输出。问题藏在不正常的输入里：空列表、0、恰好等于阈值的值、负数。这些情况在测试数据里很少出现，在真实数据里却一定会出现。

这一节教三件小工具，成本从低到高：

| 工具 | 花多少时间 | 能发现什么 |
| --- | --- | --- |
| 类型标注 | 写函数时多打几个字 | 编辑器提前提示“这里传的类型不对” |
| `assert` | 写完函数后 3 行代码 | 当场发现函数在某个输入上算错了 |
| pytest | 一个 5 行的测试文件 | 每次修改后自动重跑所有检查，防止改 A 坏 B |

验证时，固定凑齐四类输入，这比随手试几个数有效得多：

| 输入类型 | 以“满 99 元包邮，否则收 8 元运费”为例 |
| --- | --- |
| 典型正常值 | 50 元 → 8 元；150 元 → 0 元 |
| 空值 / 零值 | 0 元的空单 → 不收运费 |
| 临界值 | 98.99 元 → 8 元；99 元整 → 0 元 |
| 非法输入 | -10 元 → 报错 |

## 类型标注：把约定写在函数签名上

:term[类型标注]{id=py-term-type-hint}用冒号标注参数类型，用 `->` 标注返回值类型：

| 写法 | 含义 |
| --- | --- |
| `amount: float` | 参数 `amount` 应该是浮点数 |
| `-> float` | 函数返回浮点数 |
| `items: list[str]` | 字符串组成的列表 |
| `prices: dict[str, float]` | 键是字符串、值是浮点数的字典 |
| `note: str \| None = None` | 字符串或 `None`，默认是 `None`（Python 3.10+） |

标注写出了函数的“使用说明”，编辑器（如 VS Code、PyCharm）读到它之后，会在你传错类型时画出波浪线，补全也更准确。但要记住：**Python 运行时不会检查类型标注**。

```python
def total_price(prices: list[float], discount: float = 1.0) -> float:
    return round(sum(prices) * discount, 2)

print(total_price([100, 50], 0.9))
print(total_price((1, 2, 3)))
print(total_price.__annotations__)
```

```text
135.0
6.0
{'prices': list[float], 'discount': <class 'float'>, 'return': <class 'float'>}
```

第二次调用传入的是元组、元素是整数，和标注的 `list[float]` 不符，程序照样运行。标注被保存在函数的 `__annotations__` 里，供编辑器和 mypy、pyright 这类**静态检查工具**在运行之前读取。想在运行时真正校验外部输入（接口请求、配置文件），要用 `if` + `raise`，或者 [Pydantic](/learn/python/pydantic)。

## assert：最便宜的自检

`assert 条件, "说明"` 的意思是“我断定这个条件成立”。条件为真时什么也不发生；为假时立即抛出 `AssertionError`，并带上你写的说明。写完一个函数，顺手用几行 `assert` 把四类输入过一遍：

```python
def calc_shipping_fee(order_amount: float) -> float:
    """满 99 元包邮；不满收 8 元运费；0 元空单不收运费；负数报错。"""
    if order_amount < 0:
        raise ValueError("订单金额不能为负数")
    if order_amount == 0 or order_amount >= 99:
        return 0.0
    return 8.0

assert calc_shipping_fee(50) == 8.0
assert calc_shipping_fee(99) == 0.0
assert calc_shipping_fee(0) == 0.0
assert calc_shipping_fee(98.99) == 8.0, "差 1 分钱也要收运费"
print("4 项自检通过")
```

```text
4 项自检通过
```

如果函数写错了，比如把“满 99 元”写成了 `> 99`，临界值的检查立刻就会失败：

```python
def calc_shipping_fee(order_amount: float) -> float:
    if order_amount > 99:        # 错误：99 元整也应该包邮
        return 0.0
    return 8.0

assert calc_shipping_fee(150) == 0.0
assert calc_shipping_fee(99) == 0.0, "满 99 元应包邮"
```

```text
Traceback (most recent call last):
  File "C:\code\py-practice\shipping.py", line 7, in <module>
    assert calc_shipping_fee(99) == 0.0, "满 99 元应包邮"
           ^^^^^^^^^^^^^^^^^^^^^^^^^^^^
AssertionError: 满 99 元应包邮
```

150 元的检查通过了，只测“正常值”根本发现不了这个错误。**临界值是 Bug 最集中的地方**，`>` 和 `>=` 写错是最常见的一类。

### assert 只用于自检，不能用来校验用户输入

| | `assert` | `if ...: raise ValueError(...)` |
| --- | --- | --- |
| 用途 | 检查“程序自己的逻辑”有没有错：测试代码、开发期的自检 | 拒绝“外部传进来的”不合法数据：用户输入、文件内容、接口参数 |
| 能否被关闭 | 能：用 `python -O` 运行时，所有 `assert` 被直接跳过 | 不能，始终执行 |
| 失败时抛出 | `AssertionError` | 你选择的异常类型，如 `ValueError` |

“代码示例”区的 [内部自检用 assert，外部输入校验用 if + raise](#snippet-py-mvp-assert-vs-raise) 展示了用 `assert` 检查取款金额的隐患：一旦以 `-O` 优化模式运行，校验就悄悄消失了。

## pytest：把自检变成自动化测试

`assert` 写在脚本里，每次都要手动运行、看输出。**:term[pytest]{id=py-term-unit-test}** 是 Python 最流行的测试框架，它会自动找到所有测试、逐个运行，最后告诉你哪些通过、哪些失败。在项目中把它安装为开发依赖：

```shellsession
$ uv add --dev pytest
```

`--dev` 表示它只在开发时使用，不属于程序运行所需的依赖。然后把被测函数和测试分别放在两个文件里：

```python
# shipping.py
def calc_shipping_fee(order_amount: float) -> float:
    """满 99 元包邮；不满收 8 元运费；0 元空单不收运费；负数报错。"""
    if order_amount < 0:
        raise ValueError("订单金额不能为负数")
    if order_amount == 0 or order_amount >= 99:
        return 0.0
    return 8.0
```

```python
# test_shipping.py
import pytest
from shipping import calc_shipping_fee

def test_shipping_boundaries() -> None:
    assert calc_shipping_fee(0) == 0.0
    assert calc_shipping_fee(98.99) == 8.0
    assert calc_shipping_fee(99.0) == 0.0

def test_negative_amount_rejected() -> None:
    with pytest.raises(ValueError):
        calc_shipping_fee(-10)
```

pytest 只认符合命名规则的测试：

| 规则 | 例子 |
| --- | --- |
| 测试文件名以 `test_` 开头（或以 `_test.py` 结尾） | `test_shipping.py` |
| 测试函数名以 `test_` 开头 | `def test_shipping_boundaries():` |
| 用普通的 `assert` 写检查 | `assert calc_shipping_fee(0) == 0.0` |
| 检查“应该报错”用 `pytest.raises` | `with pytest.raises(ValueError):` |

在项目目录中运行 `uv run pytest -q`（`-q` 表示精简输出），两个测试都通过时会看到类似这样的结果：

```shellsession
$ uv run pytest -q
..                                                                       [100%]
2 passed in 0.01s
```

每个点代表一个通过的测试。如果有测试失败，pytest 会显示失败的那一行，以及等号两边的实际值，例如 `assert 8.0 == 0.0`，并标出左边的 `8.0` 是 `calc_shipping_fee(99.0)` 的返回值，不需要你自己加 `print` 去找。（本节的 pytest 输出按 pytest 8 的格式整理，本站的核对环境没有安装 pytest，未实际运行；耗时等数字以你自己的运行结果为准。）

“代码示例”区的 [5 行 pytest 守住业务函数的正常值与边界值](#snippet-py-mvp-five-line-pytest) 把四类输入压缩在了一个测试函数里。以后每次修改 `shipping.py`，跑一遍 `uv run pytest`，几秒钟就知道有没有把原来正确的地方改坏。

:::warning{title="浮点数不要直接用 == 比较计算结果"}
`0.1 + 0.2 == 0.3` 的结果是 `False`，所以 `assert total(...) == 0.3` 可能因为浮点误差而失败，即使函数是对的。比较计算出来的小数时：

```python
import math

print(0.1 + 0.2 == 0.3, math.isclose(0.1 + 0.2, 0.3), round(0.1 + 0.2, 2) == 0.3)
```

```text
False True True
```

用标准库的 `math.isclose` 判断“足够接近”，或者先 `round` 到需要的位数（金额到分）。pytest 中也可以写成 `assert result == pytest.approx(0.3)`。
:::

## 用这套方法验收 AI 写的代码

| 步骤 | 做法 |
| --- | --- |
| 1. 先写下规则 | 用一两句话写清输入、输出和特殊情况，这既是给 AI 的需求，也是你的验收标准 |
| 2. 列出四类输入 | 典型值、空值和零值、临界值、非法输入，每类至少一个 |
| 3. 写成测试 | 让 AI 写函数，**测试自己写**（或者至少自己逐条审过），不要让同一个 AI 既出题又阅卷 |
| 4. 运行并读失败信息 | 失败时先判断是函数错了还是测试写错了，再决定改哪边 |

:::tip{title="提示词里直接给出验收用例"}
“写一个 `calc_shipping_fee(order_amount: float) -> float`，满 99 元包邮，不满收 8 元，0 元不收，负数抛出 ValueError。它必须通过以下断言：……”把你列的四类输入直接写进提示词，AI 生成的代码会更贴合边界，你也可以把这些断言原样放进测试文件。
:::

:::deep-dive{title="pytest 为什么能显示出 assert 两边的值"}
普通的 `assert a == b` 失败时，Python 只会抛出一个不带细节的 `AssertionError`，看不出 `a` 和 `b` 分别是多少。pytest 在导入测试文件时做了一件事：**改写 `assert` 语句**。它在编译测试模块时修改语法树，把每个 `assert` 展开成会记录中间结果的代码，失败时就能把表达式里每一部分的值都打印出来。这种改写只作用于测试文件（以及 `conftest.py` 等 pytest 管理的模块），你的业务代码不受影响。

`python -O` 会跳过 `assert` 的原因也在编译阶段：以 `-O` 运行时，内置常量 `__debug__` 为 `False`，编译器直接不为 `assert` 语句生成任何字节码。所以 `assert` 永远不能承担业务校验的责任。

类型标注则完全不参与运行。mypy、pyright 这类工具在**运行之前**读取代码，根据标注推断每个变量的类型，发现“把可能为 `None` 的值当字符串用”这类问题。它们和测试是互补的：类型检查一次覆盖所有代码路径但只能发现类型问题，测试只覆盖你写到的输入但能发现逻辑错误。
:::

## 在实战中练习

1. 给上一节的任意一个函数补上类型标注，再用四类输入各写一行 `assert`。
2. 把 `calc_shipping_fee` 的规则改成“满 99 元包邮，会员满 59 元包邮”（增加参数 `is_member: bool = False`），先改测试、再改函数，直到测试全部通过。
3. 故意把函数里的 `>=` 改成 `>`，运行测试，阅读失败信息，确认它准确指出了临界值的问题。

本章到这里就学完了，去做阶段综合实战 [网店结算器：把计价规则拆成函数与模块](/projects/py-case-checkout-calculator)：把运费、优惠券、会员折扣写成函数放进模块，并用测试守住每一条规则。

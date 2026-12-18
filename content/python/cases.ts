import { code, type ICaseStudy } from '@/types';

const ORDERS = code`
  # 一行一笔订单，字段依次是编号、金额和状态。先学文本拆分与循环，下一阶段再用字典。
  orders = """A001,59.9,paid
  A002,128.0,cancelled
  A003,35.5,paid
  A004,210.0,paid
  A005,18.8,cancelled"""

  paid_count = 0
  paid_total = 0.0
  cancelled_count = 0
  top_order = "无"
  top_amount = None
`;

const REPORT = code`
  print(f"已支付 {paid_count} 单，合计 {paid_total:.2f} 元")
  print(f"已取消 {cancelled_count} 单")
  print(f"最高金额订单：{top_order}")
`;

const TICKETS = code`
  tickets = [
      "订单 A1024 退款 没有 到账",
      "物流 太慢 了 催 一下 物流",
      "退款 申请 被 拒绝",
      "优惠券 无法 使用",
      "物流 信息 不 更新",
      "退款 到账 时间",
  ]
  STOP_WORDS = {"了", "一下", "被", "不", "没有"}
`;

const LOG_ARCHIVE_HEADER = code`
  from datetime import date
  from pathlib import Path

  LOG_DIR = Path("logs")
  ARCHIVE_DIR = Path("archive")
  CUTOFF = date(2026, 12, 1)   # 早于这一天的日志需要归档
`;

const WEATHER_HEADER = code`
  import requests

  API_URL = "https://api.open-meteo.com/v1/forecast"
  CITIES = {"上海": (31.23, 121.47), "北京": (39.90, 116.40), "广州": (23.13, 113.26)}
`;

const API_MODELS = code`
  from typing import Annotated

  from fastapi import Depends, FastAPI, HTTPException, Query, status
  from pydantic import BaseModel, ConfigDict, Field
  from sqlalchemy import String, create_engine, select
  from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column
  from sqlalchemy.pool import StaticPool

  # 内存数据库 + StaticPool：所有连接共享同一个数据库，便于演示与测试；正式环境换成文件或服务器连接串
  engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)


  class Base(DeclarativeBase):
      pass


  class Product(Base):
      __tablename__ = "products"
      id: Mapped[int] = mapped_column(primary_key=True)
      sku: Mapped[str] = mapped_column(String(20), unique=True)
      name: Mapped[str] = mapped_column(String(100))
      price: Mapped[float]
      stock: Mapped[int] = mapped_column(default=0)


  Base.metadata.create_all(engine)
`;

const API_SELF_CHECK = code`
  if __name__ == "__main__":
      from fastapi.testclient import TestClient

      client = TestClient(app)
      print(client.post("/products", json={"sku": "K-01", "name": "静音键盘", "price": 199}).status_code)
      print(client.post("/products", json={"sku": "K-01", "name": "重复商品", "price": 99}).status_code)
      print(client.post("/products", json={"sku": "bad", "name": "", "price": -1}).status_code)
      print(client.get("/products/1").json())
      print(client.get("/products/42").status_code)
      print([p["sku"] for p in client.get("/products", params={"min_price": 100}).json()])
      for invalid in (-1, 0, 101):
          assert client.get("/products", params={"limit": invalid}).status_code == 422
`;

const DASHBOARD_HEADER = code`
  from datetime import timedelta

  import pandas as pd
  import plotly.express as px
  import streamlit as st

  st.set_page_config(page_title="销售看板", layout="wide")


  @st.cache_data
  def load_orders(path: str) -> pd.DataFrame:
      df = pd.read_csv(path, parse_dates=["order_date"])
      return df.assign(order_date=lambda d: d["order_date"].dt.date)


  orders = load_orders("orders.csv")
  min_day, max_day = orders["order_date"].min(), orders["order_date"].max()
`;

const CHECKOUT_STARTER = code`
  """网店结算器：每条计价规则一个函数，每个函数都能单独测试。"""

  MEMBER_RATE = 0.95                       # 会员 95 折
  COUPON_THRESHOLD, COUPON_OFF = 200, 20   # 满 200 减 20
  FREE_SHIPPING_LINE, SHIPPING_FEE = 99, 8 # 满 99 包邮，否则 8 元


  def subtotal(items: list[tuple[str, float, int]]) -> float:
      # TODO: 单价为负或数量小于 1 时抛出 ValueError，否则返回单价 × 数量之和（保留两位小数）
      raise NotImplementedError


  def member_price(amount: float, *, is_member: bool = False) -> float:
      # TODO: 会员按 MEMBER_RATE 打折，非会员原价
      raise NotImplementedError


  def apply_coupon(amount: float) -> float:
      # TODO: 满 COUPON_THRESHOLD 元减 COUPON_OFF 元
      raise NotImplementedError


  def shipping_fee(amount: float) -> float:
      # TODO: 空单不收运费；满 FREE_SHIPPING_LINE 元包邮；否则收 SHIPPING_FEE 元
      raise NotImplementedError


  def checkout(items: list[tuple[str, float, int]], *, is_member: bool = False) -> dict[str, float]:
      # TODO: 依次调用上面的函数，返回 {"goods": ..., "shipping": ..., "total": ...}
      raise NotImplementedError


  if __name__ == "__main__":
      cart = [("静音键盘", 199.0, 1), ("鼠标垫", 19.9, 2)]
      print(checkout(cart))
      print(checkout(cart, is_member=True))
      print(checkout([("数据线", 29.9, 1)]))
      print(checkout([]))
`;

const CHECKOUT_SOLUTION = code`
  """网店结算器：每条计价规则一个函数，每个函数都能单独测试。"""

  MEMBER_RATE = 0.95                       # 会员 95 折
  COUPON_THRESHOLD, COUPON_OFF = 200, 20   # 满 200 减 20
  FREE_SHIPPING_LINE, SHIPPING_FEE = 99, 8 # 满 99 包邮，否则 8 元


  def subtotal(items: list[tuple[str, float, int]]) -> float:
      """购物车小计：单价 × 数量之和；单价为负或数量小于 1 时报错。"""
      for name, price, quantity in items:
          if price < 0 or quantity < 1:
              raise ValueError(f"商品 {name} 的单价或数量不合法")
      return round(sum((price * quantity for _, price, quantity in items), start=0.0), 2)


  def member_price(amount: float, *, is_member: bool = False) -> float:
      """会员打折，非会员原价。"""
      return round(amount * MEMBER_RATE, 2) if is_member else amount


  def apply_coupon(amount: float) -> float:
      """满 COUPON_THRESHOLD 元减 COUPON_OFF 元，按折后金额判断。"""
      return round(amount - COUPON_OFF, 2) if amount >= COUPON_THRESHOLD else amount


  def shipping_fee(amount: float) -> float:
      """空单不收运费；满 FREE_SHIPPING_LINE 元包邮；否则收 SHIPPING_FEE 元。"""
      if amount == 0 or amount >= FREE_SHIPPING_LINE:
          return 0.0
      return float(SHIPPING_FEE)


  def checkout(items: list[tuple[str, float, int]], *, is_member: bool = False) -> dict[str, float]:
      goods = apply_coupon(member_price(subtotal(items), is_member=is_member))
      fee = shipping_fee(goods)
      return {"goods": goods, "shipping": fee, "total": round(goods + fee, 2)}


  if __name__ == "__main__":
      cart = [("静音键盘", 199.0, 1), ("鼠标垫", 19.9, 2)]
      print(checkout(cart))
      print(checkout(cart, is_member=True))
      print(checkout([("数据线", 29.9, 1)]))
      print(checkout([]))

      assert shipping_fee(98.99) == 8.0
      assert shipping_fee(99) == 0.0
      assert apply_coupon(199.99) == 199.99
      assert apply_coupon(200) == 180
      print("全部自检通过")
`;

const LEDGER_STARTER = code`
  from dataclasses import dataclass


  @dataclass
  class Product:
      sku: str
      name: str
      price: float
      stock: int = 0
      # TODO: 用 __post_init__ 拒绝负数的单价和库存


  # TODO: 用 frozen=True 的 dataclass 定义流水记录 Movement（sku、change、reason）


  class Inventory:
      """库存台账：所有出入库都经过方法，并留下流水记录。"""

      def __init__(self):
          self._products: dict[str, Product] = {}
          # TODO: 准备保存流水的列表 self.history

      # TODO: 实现 add、stock_in、sell、low_stock 方法与只读属性 total_value


  shop = Inventory()
  shop.add(Product("K-01", "静音键盘", 199.0, stock=10))
  shop.add(Product("M-02", "无线鼠标", 59.0, stock=3))
  shop.add(Product("C-03", "数据线", 19.9))
  shop.stock_in("C-03", 20)
  shop.sell("K-01", 4)
  shop.sell("C-03", 18)
  try:
      shop.sell("M-02", 5)
  except ValueError as err:
      print("拒绝：", err)
  print("库存预警：", shop.low_stock())
  print("库存总值：", shop.total_value)
  print("流水条数：", len(shop.history), shop.history[-1])
`;

const LEDGER_SOLUTION = code`
  from dataclasses import dataclass


  @dataclass
  class Product:
      sku: str
      name: str
      price: float
      stock: int = 0

      def __post_init__(self):
          if self.price < 0 or self.stock < 0:
              raise ValueError(f"{self.sku}：单价和库存不能为负数")


  @dataclass(frozen=True)
  class Movement:
      """一条库存流水：正数为入库，负数为出库。"""
      sku: str
      change: int
      reason: str


  class Inventory:
      """库存台账：所有出入库都经过方法，并留下流水记录。"""

      def __init__(self):
          self._products: dict[str, Product] = {}
          self.history: list[Movement] = []

      def add(self, product: Product) -> None:
          if product.sku in self._products:
              raise ValueError(f"商品编号重复：{product.sku}")
          self._products[product.sku] = product

      def stock_in(self, sku: str, quantity: int) -> None:
          if quantity <= 0:
              raise ValueError("入库数量必须为正数")
          self._products[sku].stock += quantity
          self.history.append(Movement(sku, quantity, "入库"))

      def sell(self, sku: str, quantity: int) -> None:
          product = self._products[sku]
          if quantity <= 0:
              raise ValueError("销售数量必须为正数")
          if quantity > product.stock:
              raise ValueError(f"{product.name} 库存不足：剩 {product.stock}，要卖 {quantity}")
          product.stock -= quantity
          self.history.append(Movement(sku, -quantity, "销售"))

      def low_stock(self, threshold: int = 5) -> list[str]:
          return [p.name for p in self._products.values() if p.stock <= threshold]

      @property
      def total_value(self) -> float:
          return round(sum(p.price * p.stock for p in self._products.values()), 2)


  shop = Inventory()
  shop.add(Product("K-01", "静音键盘", 199.0, stock=10))
  shop.add(Product("M-02", "无线鼠标", 59.0, stock=3))
  shop.add(Product("C-03", "数据线", 19.9))
  shop.stock_in("C-03", 20)
  shop.sell("K-01", 4)
  shop.sell("C-03", 18)
  try:
      shop.sell("M-02", 5)
  except ValueError as err:
      print("拒绝：", err)
  print("库存预警：", shop.low_stock())
  print("库存总值：", shop.total_value)
  print("流水条数：", len(shop.history), shop.history[-1])
`;

const SALES_SETUP = code`
  from pathlib import Path

  Path("sales.csv").write_text(
      "store,order_date,amount,status\n"
      " 徐汇店,2026-11-03,128.5,paid\n"
      '徐汇店,2026/11/15,"1,299",paid\n'
      "徐汇店,2026-12-02,,paid\n"
      "静安店,2026-11-08,59.9,PAID\n"
      "静安店,2026-11-08,59.9,PAID\n"
      "静安店,2026-12-01,300,refunded\n"
      "静安店 ,2026-12-20,88,paid\n"
      "浦东店,2026-12-05,450,paid\n"
      "浦东店,2026-12-18,abc,paid\n",
      encoding="utf-8",
  )
  print("已生成 sales.csv")
`;

const SALES_STARTER = code`
  import pandas as pd

  raw = pd.read_csv("sales.csv", dtype=str)

  # TODO: 统一门店名称与订单状态的写法，把金额和日期转换为数字与日期类型
  # TODO: 剔除无法识别的金额并统计行数，只保留已支付订单，删除重复记录
  # TODO: 按门店、月份汇总单数与营业额，打印结果并保存为 monthly_summary.csv
`;

const SALES_SOLUTION = code`
  import pandas as pd

  raw = pd.read_csv("sales.csv", dtype=str)   # 先全部按文本读入，再逐列转换

  df = raw.assign(
      store=raw["store"].str.strip(),
      status=raw["status"].str.strip().str.lower(),
      amount=pd.to_numeric(raw["amount"].str.replace(",", ""), errors="coerce"),
      order_date=pd.to_datetime(raw["order_date"].str.replace("/", "-"), format="%Y-%m-%d"),
  )

  bad = int(df["amount"].isna().sum())
  paid = df[df["amount"].notna() & (df["status"] == "paid")]
  deduped = paid.drop_duplicates()

  summary = (
      deduped.assign(month=deduped["order_date"].dt.strftime("%Y-%m"))
      .groupby(["store", "month"], as_index=False)
      .agg(orders=("amount", "size"), revenue=("amount", "sum"))
      .sort_values(["store", "month"])
  )

  print(f"原始 {len(raw)} 行，金额无法识别 {bad} 行，重复 {len(paid) - len(deduped)} 行，进入汇总 {len(deduped)} 行")
  for row in summary.itertuples(index=False):
      print(f"{row.store} {row.month} {row.orders} 单 {row.revenue:.2f} 元")

  summary.round({"revenue": 2}).to_csv("monthly_summary.csv", index=False, encoding="utf-8-sig")
`;

export const cases: ICaseStudy[] = [
  {
    id: 'py-case-project-workspace',
    subjectId: 'python',
    title: '搭建自己的 Python 练习工作区',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 30,
    businessContext:
      '接下来的每一课都要写代码、装第三方包、反复运行脚本。与其每次临时找个文件夹，不如现在就用 uv 建一个专门的练习项目：依赖有记录，换一台电脑也能一条命令还原。再配一个“环境体检”脚本，以后遇到“明明装了包却导入失败”时，先运行它确认问题出在哪里。',
    requirements: [
      '用 uv init 新建名为 py-practice 的项目，并在项目目录中用 uv add 安装 rich',
      '在项目根目录新建 check_env.py，依次输出三项检查：Python 版本是否不低于 3.12、是否运行在项目的虚拟环境中、rich 是否已经安装',
      '用 uv run check_env.py 运行，三项检查都显示 True',
      '说出 pyproject.toml、uv.lock、.venv 中哪些要提交到 Git，哪些不提交',
    ],
    hints: [
      'sys.version_info 可以像元组一样比较大小：sys.version_info >= (3, 12)',
      '上一阶段的 venv_check.py 已经演示过：sys.prefix 与 sys.base_prefix 不相同，就说明正运行在虚拟环境中',
      'importlib.util.find_spec("rich") 找不到 rich 时返回 None；要写 import importlib.util，只写 import importlib 并不保证能用 importlib.util',
      'print 可以一次输出多个值，用逗号隔开，输出时中间自动加一个空格',
    ],
    relatedLessonIds: ['py-uv-venv', 'py-first-script'],
    techStack: ['uv', 'Python 标准库'],
    starterCode: {
      language: 'python',
      filename: 'check_env.py',
      code: code`
        # 先在终端依次执行：uv init py-practice、cd py-practice、uv add rich
        import sys

        # TODO: 输出 Python 版本是否不低于 3.12
        # TODO: 输出当前是否运行在虚拟环境中
        # TODO: 输出 rich 是否已经安装
      `,
    },
    solutionCode: {
      language: 'python',
      filename: 'check_env.py',
      code: code`
        # 终端命令（只需执行一次）：
        #   uv init py-practice
        #   cd py-practice
        #   uv add rich
        # 之后每次体检：uv run check_env.py
        import importlib.util
        import sys

        print("Python 版本不低于 3.12：", sys.version_info >= (3, 12))
        print("正在虚拟环境中运行：", sys.prefix != sys.base_prefix)
        print("已安装 rich：", importlib.util.find_spec("rich") is not None)
      `,
    },
    expectedOutput: {
      status: 'success',
      stdout: 'Python 版本不低于 3.12： True\n正在虚拟环境中运行： True\n已安装 rich： True\n',
    },
    dirtyDataScenarios: [
      {
        name: '绕过 uv，直接用 python check_env.py 运行',
        description: '没有使用 uv run，也没有激活虚拟环境，脚本由系统中的 Python 执行。',
        expectedBehavior:
          '第二项输出 False，系统 Python 中通常也没有安装 rich，第三项同样是 False。体检脚本直接指出“没有在项目环境中运行”，不必等到 import 时才看到 ModuleNotFoundError。',
      },
      {
        name: '换一台电脑，克隆项目后直接运行',
        description: '新电脑上只有 pyproject.toml、uv.lock 和 check_env.py，没有 .venv 目录。',
        expectedBehavior: '执行 uv run check_env.py 时，uv 按 uv.lock 自动创建虚拟环境并安装同一版本的 rich，三项检查仍然全部为 True。',
      },
    ],
    evaluationMetrics: [
      {
        metric: '新电脑还原环境的步骤',
        baseline: '凭记忆逐个 pip install，经常漏装或装错版本',
        target: '克隆项目后一条 uv run 命令自动还原',
      },
      {
        metric: '环境问题的定位',
        baseline: '看到 ModuleNotFoundError 就反复重装',
        target: '先运行体检脚本，从三项结果中直接看出是哪一环出了问题',
      },
    ],
    reviewNotes: [
      '提交到 Git 的是 pyproject.toml、uv.lock、.python-version 和代码；.venv 体积大，而且与操作系统有关，不提交，uv init 生成的 .gitignore 已经把它排除在外。',
      'importlib.util.find_spec 只检查能否找到这个包，并不真正导入它，所以缺包时检查本身不会报错。',
      '三项都是 True 说明终端里的环境已经就绪；如果编辑器仍然提示找不到 rich，检查编辑器选择的解释器是不是项目中的 .venv。',
      '以后每完成一个阶段的实战，都可以在这个工作区里新建一个文件夹存放代码，继续用 uv add 按需添加依赖。',
    ],
    tags: ['uv', '虚拟环境', '环境检查'],
  },
  {
    id: 'py-case-order-summary',
    subjectId: 'python',
    title: '社区团购日结：按状态统计订单',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 30,
    businessContext:
      '一家社区团购小店每天从后台导出订单列表。店主想在打烊前快速知道：今天成交了多少单、总金额多少、有多少单被取消，以及金额最高的一单是哪笔，以便第二天优先备货。',
    requirements: [
      '只统计状态为 paid 的订单数量与总金额',
      '单独统计状态为 cancelled 的订单数量',
      '找出金额最高的已支付订单并输出它的编号',
      '金额保留两位小数输出',
    ],
    hints: [
      '用 orders.split() 依次取出不含空格的订单行。每行用 row.split(",") 切开，用下标 0、1、2 取出编号、金额、状态。金额需要转成 float。',
      '最高金额 top_amount 先设为 None。遇到第一笔已支付订单时同时记下金额和编号。',
      '用 if / elif 区分订单状态，避免同一笔订单被重复统计',
    ],
    relatedLessonIds: ['py-control-flow'],
    techStack: ['Python 标准库'],
    starterCode: {
      language: 'python',
      filename: 'daily_summary.py',
      code: `${ORDERS}\n\n${code`
        for row in orders.split():
            parts = row.split(",")
            order_id = parts[0]
            amount = float(parts[1])
            status = parts[2]
            # TODO：按状态更新统计量。这里的输入是简单文本，不含引号、字段内逗号和空格。
      `}\n\n${REPORT}`,
    },
    solutionCode: {
      language: 'python',
      filename: 'daily_summary.py',
      code: `${ORDERS}\n\n${code`
        for row in orders.split():
            parts = row.split(",")
            order_id = parts[0]
            amount = float(parts[1])
            status = parts[2]
            if status == "paid":
                paid_count += 1
                paid_total += amount
                if top_amount is None or amount > top_amount:
                    top_amount = amount
                    top_order = order_id
            elif status == "cancelled":
                cancelled_count += 1
      `}\n\n${REPORT}`,
    },
    expectedOutput: {
      status: 'success',
      stdout: '已支付 3 单，合计 305.40 元\n已取消 2 单\n最高金额订单：A004\n',
    },
    dirtyDataScenarios: [
      {
        name: '当天 0 笔已支付订单（全部取消或为空列表）',
        description: 'orders 为空字符串或所有订单状态均为 cancelled。',
        expectedBehavior: '不抛 TypeError / KeyError，输出“已支付 0 单，合计 0.00 元”与“最高金额订单：无”。',
      },
      {
        name: '混入未知订单状态（如 refunded / pending）',
        description: '后台升级后导出的列表中出现 status 为 refunded 的记录。',
        expectedBehavior: '既不混入 paid 总额，也不误计入 cancelled 单数，严格按显式 elif 状态分支过滤。',
      },
    ],
    evaluationMetrics: [
      {
        metric: '日结金额与订单数核对误差',
        baseline: 'else 分支兜底把退款单误计入取消单',
        target: 'paid 3 单（305.40 元）、cancelled 2 单，0 分钱偏差',
      },
      {
        metric: '空数据集稳健性',
        baseline: 'max() 空序列抛 ValueError 或下标越界',
        target: '没有已支付订单时保留默认的“无”',
      },
    ],
    reviewNotes: [
      '累加变量和计数器必须在循环外初始化，否则每一轮都会被重置为 0。',
      '先记录最高金额和编号。学完字典后，再把每笔订单改成含 id、amount、status 三个键的字典，用同样的测试核对结果。',
      '状态判断使用 elif，未知状态（例如 refunded）会被自然忽略，不会混入任何一项统计。',
    ],
    tags: ['循环', '字符串', '统计'],
  },
  {
    id: 'py-case-ticket-keywords',
    subjectId: 'python',
    title: '客服工单关键词统计',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 35,
    businessContext:
      '客服团队每天会收到大量工单，工单内容已经按词分好（以空格分隔）。客服主管想知道本周哪些问题被最多的客户提及，以便安排专人跟进。同一位客户在一条工单里重复抱怨同一件事，只应计为一次。',
    requirements: [
      '把每条工单拆分成词，过滤掉停用词',
      '过滤掉订单号：以大写字母 A 开头、后面全部是数字的词',
      '统计每个关键词出现在多少条工单中（同一条工单中重复出现只计一次）',
      '按出现次数从高到低输出前 3 个关键词；次数相同时按关键词本身排序，保证结果稳定',
    ],
    hints: [
      '用集合推导式把每条工单变成“去重后的关键词集合”',
      'collections.Counter 可以直接接收一个可迭代对象完成计数',
      'sorted 的 key 可以返回元组：(-次数, 关键词) 表示先按次数降序、再按关键词升序',
    ],
    relatedLessonIds: ['py-dict-set', 'py-comprehensions'],
    techStack: ['Python 标准库', 'collections.Counter'],
    starterCode: {
      language: 'python',
      filename: 'ticket_keywords.py',
      code: `${TICKETS}\n\n${code`
        # TODO: 1. 写一个函数判断某个词是否为订单号
        # TODO: 2. 用推导式得到每条工单去重后的关键词集合
        # TODO: 3. 统计关键词出现的工单数，按要求排序后输出前 3 名，格式：退款: 3 条工单
      `}\n`,
    },
    solutionCode: {
      language: 'python',
      filename: 'ticket_keywords.py',
      code: `from collections import Counter\n\n${TICKETS}\n\n${code`
        def is_order_no(word):
            return word.startswith("A") and word[1:].isdigit()


        keyword_sets = [
            {word for word in ticket.split() if word not in STOP_WORDS and not is_order_no(word)}
            for ticket in tickets
        ]
        counts = Counter(word for words in keyword_sets for word in words)
        top3 = sorted(counts.items(), key=lambda item: (-item[1], item[0]))[:3]

        for word, count in top3:
            print(f"{word}: {count} 条工单")
      `}\n`,
    },
    expectedOutput: {
      status: 'success',
      stdout: '退款: 3 条工单\n到账: 2 条工单\n物流: 2 条工单\n',
    },
    dirtyDataScenarios: [
      {
        name: '单条工单内同一关键词高频刷屏',
        description: '情绪激动的客户在一条工单里连续写 10 次“物流 物流 物流 太慢”。',
        expectedBehavior: '单条工单先经 set 去重，该工单对“物流”只贡献 1 次工单提及计数，不会扭曲全周排行。',
      },
      {
        name: '词频并列与形似订单号的普通词',
        description: '“到账”与“物流”同为 2 条工单；工单中出现单独字母 "A" 或混合词 "A12B"。',
        expectedBehavior: '并列词按 (-count, word) 稳定输出；is_order_no("A") 为 False（要求 A 后至少一位纯数字），不误删正常词汇。',
      },
    ],
    evaluationMetrics: [
      {
        metric: '口径准确性（工单覆盖数 vs 总词频）',
        baseline: '直接拆词累加导致刷屏单污染 Top3',
        target: '严格按“提及该词的去重工单数”统计',
      },
      {
        metric: '跨平台排序可复现性',
        baseline: '依赖集合无序遍历导致并列项名次随机跳动',
        target: '使用 (-次数, 关键词) 复合键 100% 输出确定顺序',
      },
    ],
    reviewNotes: [
      '先把每条工单转成集合再计数，第二条工单中出现两次的“物流”只计一次，统计的是“提及该问题的工单数”而不是“词频”。',
      'Counter.most_common(3) 在次数相同时按首次出现的顺序排列，结果依赖输入顺序；用 (-次数, 关键词) 排序可以得到稳定、可复现的结果。',
      '中文字符串的比较按 Unicode 码点进行，“到账”排在“物流”之前；如果业务要求按拼音排序，需要借助第三方库生成拼音再排序。',
    ],
    tags: ['推导式', '集合', 'Counter', '排序'],
  },
  {
    id: 'py-case-checkout-calculator',
    subjectId: 'python',
    title: '网店结算器：把计价规则拆成函数与模块',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 45,
    businessContext:
      '一家小网店的结算规则越来越多：会员打 95 折、满 200 元减 20 元、满 99 元包邮。原来的结算代码是一大段 if 嵌套，每次调整活动都要改好几处，上周还因为把“满 99 元”写成了“大于 99 元”，少收了一批订单的运费。请把每条规则写成一个独立的函数，放进 checkout.py 模块，并用断言守住每一条规则的临界值。',
    requirements: [
      '购物车是“(商品名, 单价, 数量)”元组组成的列表；单价为负数或数量小于 1 时抛出 ValueError，并指出是哪件商品',
      '计价顺序：小计 → 会员 95 折 → 满 200 元减 20 元（按折后金额判断）→ 满 99 元包邮，否则运费 8 元；空购物车不收运费',
      'is_member 只能用关键字传入，防止调用时传错位置',
      'checkout 返回包含商品金额 goods、运费 shipping、应付总额 total 的字典，金额保留两位小数',
      '在 if __name__ == "__main__": 中打印 4 个示例购物车的结算结果，并用 assert 覆盖运费与满减的临界值',
    ],
    hints: [
      '先写四个最小的函数：subtotal、member_price、apply_coupon、shipping_fee，每个只做一件事，最后由 checkout 按顺序组合',
      '把 95 折、满 200 减 20、满 99 包邮这些数字定义成模块顶部的常量，调整活动时只改一处',
      '在参数列表中单独写一个 *，它后面的参数就只能用关键字传入',
      'sum(生成器, start=0.0) 能让空购物车的小计也是浮点数 0.0',
    ],
    relatedLessonIds: ['py-functions', 'py-function-params', 'py-modules-imports', 'py-minimal-verification'],
    techStack: ['Python 标准库'],
    starterCode: { language: 'python', filename: 'checkout.py', code: CHECKOUT_STARTER },
    solutionCode: { language: 'python', filename: 'checkout.py', code: CHECKOUT_SOLUTION },
    expectedOutput: { status: 'success', stdout: '{\'goods\': 218.8, \'shipping\': 0.0, \'total\': 218.8}\n{\'goods\': 206.86, \'shipping\': 0.0, \'total\': 206.86}\n{\'goods\': 29.9, \'shipping\': 8.0, \'total\': 37.9}\n{\'goods\': 0.0, \'shipping\': 0.0, \'total\': 0.0}\n全部自检通过\n' },
    dirtyDataScenarios: [
      {
        name: '空购物车',
        description: 'items 为空列表 []。',
        expectedBehavior: '小计为 0.0，不收运费，应付 0.0；不报错，金额的类型也始终是浮点数。',
      },
      {
        name: '数量为 0 或单价为负的商品',
        description: '前端漏了校验，购物车中出现 ("降噪耳机", 899.0, 0)。',
        expectedBehavior: 'subtotal 抛出 ValueError 并指出是哪件商品，而不是悄悄按 0 元结算。',
      },
      {
        name: '金额恰好落在临界值上',
        description: '折后金额正好是 99.00 元或 200.00 元。',
        expectedBehavior: '99 元整包邮、200 元整可以使用满减：判断一律写成 >=，并有断言覆盖 98.99 / 99 与 199.99 / 200 两组临界值。',
      },
      {
        name: '按位置传入会员标记',
        description: '调用方写成 checkout(cart, True)。',
        expectedBehavior: '立即抛出 TypeError，提醒 is_member 必须写成关键字参数，避免把会员价算给非会员。',
      },
    ],
    evaluationMetrics: [
      {
        metric: '调整规则时的改动范围',
        baseline: '活动规则散落在一大段 if 嵌套中，改一条要找好几处',
        target: '每条规则一个函数、数字集中为常量，调整活动只改一行',
      },
      {
        metric: '临界值覆盖',
        baseline: '只拿一两个“正常”的购物车试一下',
        target: '98.99 / 99、199.99 / 200 等临界值全部有断言',
      },
    ],
    reviewNotes: [
      '每个函数只负责一条规则，checkout 只负责按顺序组合它们。以后增加“新人券”，只需新增一个函数，再把它插入组合顺序中。',
      '计价顺序本身就是业务规则：先打折再判断满减，和先满减再打折，算出的金额不同。把顺序集中写在 checkout 里，比分散在各处更不容易出错。',
      '每一步都用 round 保留两位小数，避免浮点误差在连续计算中累积；真实的支付系统通常以“分”为单位用整数计算，或者使用 Decimal。',
      '其他脚本导入 checkout 模块时，if __name__ == "__main__": 下的示例与断言不会执行；学完 pytest 后，可以把这些断言搬进 test_checkout.py。',
    ],
    tags: ['函数', '模块', '断言', '计价规则'],
  },
  {
    id: 'py-case-log-archive',
    subjectId: 'python',
    title: '按月份归档历史日志',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 40,
    businessContext:
      '服务器的 logs 目录每天生成一个形如 app-2026-11-02.log 的日志文件，几个月下来目录里堆满了文件，排查问题时很难找到目标。运维同事希望写一个脚本，把指定日期之前的日志按月份移动到 archive/年-月/ 目录中，并输出归档结果。',
    requirements: [
      '只处理文件名形如 app-YYYY-MM-DD.log 的文件，其他文件保持不动',
      '文件名中的日期无法解析时，输出提示并跳过该文件',
      '日期早于 CUTOFF 的日志移动到 archive/YYYY-MM/ 目录，目录不存在时自动创建',
      '输出归档的文件数量、每个归档目录中的文件，以及 logs 中保留的文件',
    ],
    hints: [
      'Path.glob("app-*.log") 可以筛出候选文件，path.stem 得到去掉扩展名的文件名',
      'str.removeprefix("app-") 去掉前缀后，用 date.fromisoformat 解析日期，解析失败会抛出 ValueError',
      '用 f"{log_date:%Y-%m}" 得到年-月格式的目录名；Path.rename 可以移动文件',
    ],
    relatedLessonIds: ['py-pathlib-files', 'py-exceptions'],
    techStack: ['pathlib', 'datetime'],
    setupCode: {
      language: 'python',
      filename: 'make_logs.py',
      code: code`
        from pathlib import Path

        logs = Path("logs")
        logs.mkdir(exist_ok=True)
        names = ["app-2026-10-30.log", "app-2026-11-02.log", "app-2026-11-28.log", "app-2026-12-13.log", "app-latest.log", "readme.txt"]
        for name in names:
            (logs / name).write_text(f"{name} 的日志内容\n", encoding="utf-8")
        print(f"已在 logs 目录生成 {len(names)} 个示例文件")
      `,
    },
    starterCode: {
      language: 'python',
      filename: 'archive_logs.py',
      code: `${LOG_ARCHIVE_HEADER}\n\n${code`
        moved = []

        # TODO: 遍历 LOG_DIR 中的 app-*.log 文件，解析日期，把早于 CUTOFF 的文件移动到 ARCHIVE_DIR / "YYYY-MM"

        print(f"归档 {len(moved)} 个文件")
        # TODO: 输出每个归档目录中的文件名列表，以及 LOG_DIR 中保留的文件名列表（都按名称排序）
      `}\n`,
    },
    solutionCode: {
      language: 'python',
      filename: 'archive_logs.py',
      code: `${LOG_ARCHIVE_HEADER}\n\n${code`
        ARCHIVE_DIR.mkdir(parents=True, exist_ok=True)
        moved = []
        for path in sorted(LOG_DIR.glob("app-*.log")):
            if not path.is_file() or path.is_symlink():
                continue
            try:
                log_date = date.fromisoformat(path.stem.removeprefix("app-"))
            except ValueError:
                print(f"跳过无法识别日期的文件：{path.name}")
                continue
            if path.name != f"app-{log_date.isoformat()}.log" or log_date >= CUTOFF:
                continue
            target_dir = ARCHIVE_DIR / f"{log_date:%Y-%m}"
            target_dir.mkdir(parents=True, exist_ok=True)
            target = target_dir / path.name
            if target.exists() or target.is_symlink():
                print(f"跳过同名文件：{target}")
                continue
            path.rename(target)
            moved.append(path.name)

        print(f"归档 {len(moved)} 个文件")
        for folder in sorted(ARCHIVE_DIR.iterdir()):
            if folder.is_dir() and not folder.is_symlink():
                print(folder.name, sorted(p.name for p in folder.iterdir() if p.is_file()))
        print("保留：", sorted(p.name for p in LOG_DIR.iterdir()))
      `}\n`,
    },
    expectedOutput: {
      status: 'success',
      stdout:
        "跳过无法识别日期的文件：app-latest.log\n归档 3 个文件\n2026-10 ['app-2026-10-30.log']\n2026-11 ['app-2026-11-02.log', 'app-2026-11-28.log']\n保留： ['app-2026-12-13.log', 'app-latest.log', 'readme.txt']\n",
    },
    dirtyDataScenarios: [
      {
        name: '匹配通配符但日期非法的干扰文件',
        description: '目录中存在 app-latest.log、app-2026-13-99.log 等符合 app-*.log 模式却并非合法日期的文件。',
        expectedBehavior: '精准捕获 ValueError 打印跳过提示并保留原位，绝不中断后续正常日志归档。',
      },
      {
        name: '非日志文件与当天/临界日日志',
        description: '目录中混有 readme.txt 以及日期恰好等于 CUTOFF（2026-12-01）的日志。',
        expectedBehavior: '非 app-*.log 文件分毫不改；等于或晚于 CUTOFF 的近期日志继续留在 logs 目录供线上排查。',
      },
    ],
    evaluationMetrics: [
      {
        metric: '异常文件名容错率',
        baseline: '遇到 app-latest.log 未捕获异常直接崩溃退出',
        target: '坏文件名 100% 安全跳过并输出明确告警，其余 3 个历史文件正常归档',
      },
      {
        metric: '误移动非目标文件数',
        baseline: '用 os.listdir 全量移动误伤说明文档与当月新日志',
        target: '0 误移（保留区严格剩余 3 个非归档文件）',
      },
    ],
    reviewNotes: [
      '截止日期写成常量 CUTOFF 而不是直接使用 date.today()，脚本的行为可重复、可测试；实际部署时可以改为“今天往前 30 天”。',
      '先 sorted 再遍历，处理顺序与输出都稳定；glob 本身返回的顺序取决于文件系统，不能依赖。',
      '解析失败只跳过当前文件并给出提示，不会让一个命名不规范的文件中断整个归档任务。',
      'Path.rename 在目标已存在时，Windows 上会报错而 Linux 上会直接覆盖；正式使用前应先检查 target.exists() 并决定跳过还是重命名。',
    ],
    tags: ['pathlib', '文件整理', '自动化'],
  },
  {
    id: 'py-case-stock-ledger',
    subjectId: 'python',
    title: '小店库存台账：用类与 dataclass 管理商品',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 45,
    businessContext:
      '一家文具小店一直用 Excel 记库存：进货、卖货都靠手改数字，月底盘点总对不上，也说不清某件商品的库存是怎么变成现在这个数的。请用 Python 写一个库存台账：商品用 dataclass 表示，台账类负责入库和销售，每一次变动都留下一条流水，库存不足时拒绝出库。',
    requirements: [
      '用 @dataclass 定义 Product（编号、名称、单价、库存，库存默认为 0），创建时单价或库存为负数就抛出 ValueError',
      '用 frozen=True 的 dataclass 定义流水记录 Movement（编号、变动数量、原因），创建后不可修改',
      'Inventory 类提供 add、stock_in、sell 三个方法：商品编号不能重复，入库和销售数量必须为正数，库存不足时拒绝销售并说明原因',
      '每次成功的入库或销售都追加一条流水，被拒绝的操作不留下流水',
      '提供 low_stock(threshold=5) 方法列出需要补货的商品名称，并提供只读属性 total_value 计算库存总值',
    ],
    hints: [
      '库存数字只在 stock_in 和 sell 两个方法里修改，外部代码不直接改 product.stock',
      '__post_init__ 会在 dataclass 自动生成的 __init__ 执行完后被调用，适合放校验逻辑',
      '用一个字典按编号保存商品：self._products[product.sku] = product，属性名前的下划线表示“仅供内部使用”',
      '先检查、后修改：库存不足时先抛出异常，库存数字和流水都不应发生任何变化',
    ],
    relatedLessonIds: ['py-classes-objects', 'py-dataclasses'],
    techStack: ['dataclasses', 'Python 标准库'],
    starterCode: { language: 'python', filename: 'ledger.py', code: LEDGER_STARTER },
    solutionCode: { language: 'python', filename: 'ledger.py', code: LEDGER_SOLUTION },
    expectedOutput: { status: 'success', stdout: '拒绝： 无线鼠标 库存不足：剩 3，要卖 5\n库存预警： [\'无线鼠标\', \'数据线\']\n库存总值： 1410.8\n流水条数： 3 Movement(sku=\'C-03\', change=-18, reason=\'销售\')\n' },
    dirtyDataScenarios: [
      {
        name: '销售数量超过库存',
        description: '无线鼠标只剩 3 件，却要卖 5 件。',
        expectedBehavior: '抛出 ValueError 并说明“剩 3，要卖 5”；库存仍然是 3，流水中也不出现这次操作。',
      },
      {
        name: '重复录入同一编号的商品',
        description: '编号 K-01 的商品被 add 了两次。',
        expectedBehavior: '第二次 add 抛出 ValueError，原有商品的库存不会被覆盖。',
      },
      {
        name: '用负数入库冒充出库',
        description: 'stock_in("C-03", -5)。',
        expectedBehavior: '抛出 ValueError：出库必须走 sell，流水中的原因才可信。',
      },
      {
        name: '创建单价为负的商品',
        description: 'Product("X-9", "测试品", -1.0)。',
        expectedBehavior: '__post_init__ 在创建时就拒绝，不合法的商品进不了台账。',
      },
    ],
    evaluationMetrics: [
      {
        metric: '库存变动可追溯',
        baseline: '在 Excel 中直接改数字，看不出库存是怎么来的',
        target: '逐个商品核对：期末库存 = 期初库存 + 本期流水变动量之和。拒绝的销售不得改变库存或增加流水。',
      },
      {
        metric: '非法操作拦截',
        baseline: '卖超、负数入库要到月底盘点才发现',
        target: '在调用 sell / stock_in 的当下就拒绝并说明原因',
      },
    ],
    reviewNotes: [
      'Product 主要用来装数据，用 dataclass 省去了手写 __init__ 和 __repr__；Inventory 要守住“库存不能为负”这样的规则，所以写成普通类，把数据和修改它的方法放在一起。',
      'Movement 设为 frozen=True：流水是已经发生的事实，不应被修改。需要更正时追加一条反向流水，而不是改旧记录。',
      'sell 先检查再修改，保证失败时什么都没有变化；如果先扣库存再检查，出错时还得手动把库存加回去，很容易遗漏。',
      'total_value 用 @property 实时计算，而不是保存成一个属性，因此永远和当前库存一致。',
    ],
    tags: ['类', 'dataclass', '库存'],
  },
  {
    id: 'py-case-weather-report',
    subjectId: 'python',
    title: '多城市天气日报',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 45,
    businessContext:
      '一家同城配送公司在上海、北京、广州都有站点。调度主管每天早上需要知道未来三天各城市的气温与降水概率，提前为骑手准备雨具。请调用免费、无需密钥的 Open-Meteo 天气预报接口，生成一份文本日报；某个城市请求失败时，其余城市的结果仍要正常输出。',
    requirements: [
      '对每个城市调用接口获取未来 3 天的最高气温、最低气温与最大降水概率',
      '每个请求都设置超时，并在状态码异常时抛出错误',
      '降水概率达到 60% 及以上的日期追加“记得带伞”提示',
      '单个城市请求失败时记录失败原因并继续处理下一个城市，最后汇总列出失败的城市',
    ],
    hints: [
      '接口地址为 https://api.open-meteo.com/v1/forecast，查询参数 daily 用逗号连接多个指标：temperature_2m_max,temperature_2m_min,precipitation_probability_max',
      '传入 timezone=Asia/Shanghai 与 forecast_days=3，返回 JSON 的 daily 字段中，time 与各指标是等长的列表',
      'requests.RequestException 是 requests 所有异常的基类，可以同时捕获超时、连接失败与 HTTPError',
      '用 requests.Session() 在多个请求之间复用连接',
    ],
    relatedLessonIds: ['py-requests-api'],
    techStack: ['requests', 'Open-Meteo 公共接口'],
    starterCode: {
      language: 'python',
      filename: 'weather_report.py',
      code: `${WEATHER_HEADER}\n\n${code`
        def fetch_forecast(session, latitude, longitude):
            """请求接口并返回 JSON 中的 daily 字段。"""
            # TODO: 使用 params 传入查询参数，设置 timeout，并检查状态码


        def format_city(city, daily):
            """把一个城市的 daily 数据整理成多行文本。"""
            # TODO: 用 zip 同时遍历日期、最高温、最低温与降水概率


        def main():
            # TODO: 遍历 CITIES，单个城市失败时记录下来继续处理，最后统一输出
            pass


        if __name__ == "__main__":
            main()
      `}\n`,
    },
    solutionCode: {
      language: 'python',
      filename: 'weather_report.py',
      code: `${WEATHER_HEADER}\n\n${code`
        def fetch_forecast(session, latitude, longitude):
            """请求接口并返回 JSON 中的 daily 字段。"""
            resp = session.get(
                API_URL,
                params={
                    "latitude": latitude,
                    "longitude": longitude,
                    "daily": "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
                    "timezone": "Asia/Shanghai",
                    "forecast_days": 3,
                },
                timeout=10,
            )
            resp.raise_for_status()
            return resp.json()["daily"]


        def format_city(city, daily):
            """把一个城市的 daily 数据整理成多行文本。"""
            lines = [f"【{city}】"]
            if not isinstance(daily, dict):
                raise ValueError("daily 应为对象")
            for key in ("time", "temperature_2m_max", "temperature_2m_min"):
                if not isinstance(daily.get(key), list) or len(daily[key]) != 3:
                    raise ValueError(f"{key} 日期数异常")
            probs = daily.get("precipitation_probability_max")
            if probs is None:
                probs = [None] * 3
            if not isinstance(probs, list) or len(probs) != 3:
                raise ValueError("降水概率长度异常")
            rows = zip(
                daily["time"],
                daily["temperature_2m_max"],
                daily["temperature_2m_min"],
                probs,
                strict=True,
            )
            for day, high, low, rain in rows:
                if not isinstance(day, str) or not all(type(t) in (float, int) for t in (high, low)):
                    raise ValueError("日期或温度字段异常")
                if rain is not None and (type(rain) not in (float, int) or not 0 <= rain <= 100):
                    raise ValueError("降水概率异常")
                tip = "，记得带伞" if rain is not None and rain >= 60 else ""
                chance = "暂无数据" if rain is None else f"{rain}%"
                lines.append(f"{day}  {low:.0f}~{high:.0f}°C  降水概率 {chance}{tip}")
            return "\n".join(lines)


        def main():
            reports, failed = [], []
            with requests.Session() as session:
                for city, (latitude, longitude) in CITIES.items():
                    try:
                        reports.append(format_city(city, fetch_forecast(session, latitude, longitude)))
                    except (requests.RequestException, KeyError, TypeError, ValueError) as error:
                        failed.append(f"{city}（{type(error).__name__}）")
            print("\n\n".join(reports))
            if failed:
                print("\n以下城市获取失败：" + "、".join(failed))


        if __name__ == "__main__":
            main()
      `}\n`,
    },
    reviewNotes: [
      '把“请求数据”和“整理文本”拆成两个函数：format_city 是纯函数，可以用固定的 daily 数据单独测试，不依赖网络。',
      'zip(..., strict=True) 在几个列表长度不一致时直接报错，避免接口返回异常数据时悄悄截断。',
      '降水概率在部分日期可能为 None（数据缺失），比较前先判断，避免 TypeError。',
      '只捕获 requests.RequestException：网络与状态码问题按城市降级处理，而代码本身的错误（例如 KeyError）仍会暴露出来。',
    ],
    tags: ['requests', '接口调用', '错误处理'],
  },
  {
    id: 'py-case-store-sales-cleanup',
    subjectId: 'python',
    title: '门店销售表清洗与月度汇总',
    difficulty: 'beginner',
    track: 'mvp',
    estimatedMinutes: 60,
    businessContext:
      '一家连锁咖啡店的三家门店每月从收银系统导出销售流水，再由店长手工整理后汇总给总部。导出的表格问题不少：门店名称前后带空格，日期有的用横杠有的用斜杠，金额里有千分位逗号甚至乱码，状态大小写不统一，同一笔订单还会被重复导出。请用 pandas 写一段可以每月重复执行的清洗脚本，按门店和月份汇总已支付订单的单数与营业额。',
    requirements: [
      '读取 sales.csv，统一门店名称（去掉两端空格）与订单状态（去掉空格并转为小写）',
      '金额去掉千分位逗号后转换为数字；无法识别的金额视为无效记录剔除，并打印剔除了多少行',
      '统一日期分隔符后转换为日期类型，并生成“年-月”列',
      '只统计状态为 paid 的订单，统一格式后删除完全重复的记录',
      '按门店、月份输出单数与营业额（保留两位小数），并把汇总表保存为 Excel 可以直接打开的 monthly_summary.csv',
    ],
    hints: [
      'pd.read_csv(path, dtype=str) 把所有列先读成文本，清洗时再逐列转换，避免类型被猜错',
      'pd.to_numeric(..., errors="coerce") 会把无法识别的值变成 NaN，转换后立刻用 isna().sum() 统计数量',
      '日期先 .str.replace("/", "-")，再 pd.to_datetime(..., format="%Y-%m-%d")，最后用 .dt.strftime("%Y-%m") 得到月份',
      'groupby(["store", "month"], as_index=False).agg(orders=("amount", "size"), revenue=("amount", "sum"))',
    ],
    relatedLessonIds: ['py-pandas-basics', 'py-pandas-cleaning'],
    techStack: ['pandas'],
    setupCode: { language: 'python', filename: 'make_sales.py', code: SALES_SETUP },
    starterCode: { language: 'python', filename: 'clean_sales.py', code: SALES_STARTER },
    solutionCode: { language: 'python', filename: 'clean_sales.py', code: SALES_SOLUTION },
    expectedOutput: { status: 'success', stdout: '原始 9 行，金额无法识别 2 行，重复 1 行，进入汇总 5 行\n徐汇店 2026-11 2 单 1427.50 元\n浦东店 2026-12 1 单 450.00 元\n静安店 2026-11 1 单 59.90 元\n静安店 2026-12 1 单 88.00 元\n' },
    dirtyDataScenarios: [
      {
        name: '金额带千分位逗号',
        description: '“1,299” 被双引号括起来，作为一个完整的字段。',
        expectedBehavior: '去掉逗号后正确转换为 1299，计入徐汇店 11 月的营业额，而不是被当作无效金额剔除。',
      },
      {
        name: '金额为空或乱码',
        description: '一行金额为空，一行金额为 abc。',
        expectedBehavior: '转换为 NaN 后剔除，并在汇总前打印“金额无法识别 2 行”，而不是悄悄当作 0 元。',
      },
      {
        name: '同一笔订单导出两次',
        description: '静安店 11 月 8 日 59.90 元的订单出现了两行。',
        expectedBehavior: '统一格式后用 drop_duplicates 删除重复行，营业额只计一次。',
      },
      {
        name: '大小写与空格不统一',
        description: '状态写成“PAID”，门店写成“静安店 ”和“ 徐汇店”。',
        expectedBehavior: '统一为 paid 和标准门店名之后再分组，不会多出一个带空格的“静安店 ”分组。',
      },
    ],
    evaluationMetrics: [
      {
        metric: '可重复执行',
        baseline: '每月在 Excel 中手工查找替换、删除重复行',
        target: '新一个月的数据用同一份脚本几秒钟完成清洗与汇总',
      },
      {
        metric: '可对账',
        baseline: '汇总结果说不清剔除了哪些记录',
        target: '打印原始行数、无效行数与重复行数，每一步的行数变化都能解释',
      },
    ],
    reviewNotes: [
      '先用 dtype=str 把所有列按文本读入，pandas 就不会自作主张地猜测类型，清洗的每一步都由你的代码控制。',
      '无法识别的金额选择剔除而不是填 0：营业额是确定收到的钱，说不清金额的订单应该单独列出来人工核实。',
      '去重放在统一文本之后，否则“静安店”和“静安店 ”会被当成两家门店，重复订单也删不干净。',
      '参考输出已用标准库按同一套规则重新计算核对；本站的核对环境没有安装 pandas，这段 pandas 代码没有在本站实际运行。',
    ],
    tags: ['pandas', '数据清洗', '分组汇总'],
  },
  {
    id: 'py-case-multi-sheet-cleaning',
    subjectId: 'python',
    title: '多区域订单表自动清洗与汇总',
    difficulty: 'intermediate',
    track: 'full',
    estimatedMinutes: 90,
    businessContext:
      '公司的华东、华南两个大区每月各自在同一个 Excel 文件中维护一张订单表，另有一张“商品”工作表记录商品编码、品类与标准单价。各大区录入习惯不同：商品编码大小写不一、带多余空格，部分单价填成了“暂无”，还有重复录入的订单。财务希望每月一键生成清洗后的明细、区域 × 月份汇总与品类汇总，交付为格式规范的 Excel 报表。',
    requirements: [
      '读取除“商品”以外的所有工作表，合并为一张明细表，并新增“区域”列记录来源工作表名',
      '商品编码去除首尾空格并统一为大写；删除完全重复的订单行',
      '单价无法解析为数字时，用“商品”表中的标准单价补全；分别统计原本缺价、实际补全与补全后仍缺价的行数',
      '补全后仍有缺价的订单（例如商品编码在商品表中不存在）时，列出这些订单号并停止生成正式报表',
      '计算金额（数量 × 单价）与月份（YYYY-MM）',
      '生成区域 × 月份的金额透视表，以及按品类的金额汇总（降序）',
      '把明细、区域月度、品类汇总写入 report.xlsx 的三个工作表，所有表头加粗',
      '在终端输出清洗后行数、原缺价 / 补全 / 待处理行数、总金额与各品类金额',
    ],
    hints: [
      'pd.ExcelFile 可以先拿到全部工作表名，再用 read_excel 的 sheet_name 传入列表一次读取多个工作表',
      '读取时用 dtype={"单价": str} 保留原始文本，再用 pd.to_numeric(errors="coerce") 转换',
      '与商品表 merge 时传入 validate="many_to_one"，防止商品表中的重复编码放大订单行数',
      '“补全了几行”不等于“原来缺几行”：商品表里查不到的编码，补全后仍是缺失值，要用补全后的 isna() 再数一次',
      'pivot_table 的 fill_value=0 可以把没有销售的区域月份补成 0',
      '用 pandas 写出数据后，再用 openpyxl 的 load_workbook 打开文件设置样式',
    ],
    relatedLessonIds: ['py-pandas-cleaning', 'py-pandas-merge-pivot', 'py-openpyxl-excel'],
    techStack: ['pandas', 'openpyxl'],
    setupCode: {
      language: 'python',
      filename: 'make_workbook.py',
      code: code`
        import pandas as pd

        east = pd.DataFrame({
            "订单号": ["E001", "E002", "E002", "E003", "E004"],
            "下单日期": ["2026-11-03", "2026-11-05", "2026-11-05", "2026-11-18", "2026-12-02"],
            "商品编码": ["K-01", "M-02", "M-02", " k-01", "H-03"],
            "数量": [2, 1, 1, 3, 1],
            "单价": ["199", "59", "59", "199", "暂无"],
        })
        south = pd.DataFrame({
            "订单号": ["S001", "S002", "S003"],
            "下单日期": ["2026-11-10", "2026-12-01", "2026-12-08"],
            "商品编码": ["H-03", "K-01", "M-02 "],
            "数量": [1, 1, 4],
            "单价": ["899", "199", "59"],
        })
        products = pd.DataFrame({
            "商品编码": ["K-01", "M-02", "H-03"],
            "品类": ["键盘", "鼠标", "耳机"],
            "标准单价": [199.0, 59.0, 899.0],
        })

        with pd.ExcelWriter("regional_orders.xlsx", engine="openpyxl") as writer:
            east.to_excel(writer, sheet_name="华东", index=False)
            south.to_excel(writer, sheet_name="华南", index=False)
            products.to_excel(writer, sheet_name="商品", index=False)
        print("已生成 regional_orders.xlsx")
      `,
    },
    starterCode: {
      language: 'python',
      filename: 'clean_report.py',
      code: code`
        import pandas as pd
        from openpyxl import load_workbook
        from openpyxl.styles import Font

        SOURCE = "regional_orders.xlsx"

        # TODO: 1. 读取“商品”表与其余区域表，合并区域表并新增“区域”列
        # TODO: 2. 清洗商品编码、转换单价与日期类型、删除重复行
        # TODO: 3. 关联商品表，用标准单价补全缺失单价，计算金额与月份
        # TODO: 4. 生成区域 × 月份透视表与品类汇总
        # TODO: 5. 写出 report.xlsx 并加粗表头，最后在终端输出汇总信息
      `,
    },
    solutionCode: {
      language: 'python',
      filename: 'clean_report.py',
      code: code`
        import pandas as pd
        from openpyxl import load_workbook
        from openpyxl.styles import Font

        SOURCE = "regional_orders.xlsx"

        with pd.ExcelFile(SOURCE) as book:
            products = pd.read_excel(book, sheet_name="商品")
            region_names = [name for name in book.sheet_names if name != "商品"]
            regions = pd.read_excel(book, sheet_name=region_names, dtype={"单价": str})

        orders = pd.concat([df.assign(区域=name) for name, df in regions.items()], ignore_index=True)

        orders = (
            orders.assign(
                商品编码=lambda df: df["商品编码"].str.strip().str.upper(),
                单价=lambda df: pd.to_numeric(df["单价"], errors="coerce"),
                下单日期=lambda df: pd.to_datetime(df["下单日期"]),
            )
            .drop_duplicates()
            .merge(products, on="商品编码", how="left", validate="many_to_one", indicator=True)
        )

        unknown = orders["_merge"].ne("both") | orders["商品编码"].isna() | orders["品类"].fillna("").str.strip().eq("")
        if unknown.any():
            raise SystemExit("未匹配商品或缺品类：" + "、".join(orders.loc[unknown, "订单号"].astype(str)))
        orders = orders.drop(columns="_merge")
        missing_price = orders["单价"].isna()
        orders.loc[missing_price, "单价"] = orders.loc[missing_price, "标准单价"]
        still_missing = orders["单价"].isna()
        filled = int((missing_price & ~still_missing).sum())
        print(
            f"清洗后 {len(orders)} 行；原缺价 {int(missing_price.sum())} 行，"
            f"补全 {filled} 行，待处理 {int(still_missing.sum())} 行"
        )
        if still_missing.any():
            pending = "、".join(orders.loc[still_missing, "订单号"].astype(str))
            raise SystemExit(f"以下订单的单价无法补全，已停止生成正式报表：{pending}")

        orders["金额分"] = (orders["数量"] * orders["单价"] * 100).round().astype("int64")
        orders["金额"] = orders["金额分"] / 100
        orders["月份"] = orders["下单日期"].dt.strftime("%Y-%m")

        monthly = orders.pivot_table(index="区域", columns="月份", values="金额分", aggfunc="sum", fill_value=0)
        by_category = (
            orders.groupby("品类", as_index=False)["金额分"].sum().sort_values("金额分", ascending=False)
        )

        if not (orders["金额分"].sum() == monthly.sum().sum() == by_category["金额分"].sum()):
            raise SystemExit("区域月度、品类与明细金额不一致，停止导出")
        monthly = monthly / 100
        by_category["金额"] = by_category.pop("金额分") / 100
        with pd.ExcelWriter("report.xlsx", engine="openpyxl") as writer:
            orders.drop(columns=["标准单价", "金额分"]).to_excel(writer, sheet_name="明细", index=False)
            monthly.to_excel(writer, sheet_name="区域月度")
            by_category.to_excel(writer, sheet_name="品类汇总", index=False)

        wb = load_workbook("report.xlsx")
        for ws in wb.worksheets:
            for cell in ws[1]:
                cell.font = Font(bold=True)
            ws.column_dimensions["A"].width = 14
        wb.save("report.xlsx")

        print(f"总金额 {orders['金额'].sum():.2f} 元")
        for category, amount in by_category.itertuples(index=False):
            print(f"{category} {amount:.2f}")
      `,
    },
    expectedOutput: {
      status: 'success',
      stdout: '清洗后 7 行；原缺价 1 行，补全 1 行，待处理 0 行\n总金额 3287.00 元\n耳机 1798.00\n键盘 1194.00\n鼠标 295.00\n',
    },
    reviewNotes: [
      '先统一商品编码再去重：E003 的“ k-01”在清洗后与 K-01 一致，能正确关联到商品表；顺序反过来就会漏掉匹配。',
      '单价以文本读取后再统一转换，“暂无”这类值变成 NaN 后才能被识别和补全；直接按数字读取时整列可能被识别为 object 类型。',
      'merge 时的 validate="many_to_one" 是一道保险：商品表一旦出现重复编码，脚本会立刻报错，而不是生成金额翻倍的错误报表。',
      '把每一步写成代码而不是在 Excel 中手工处理，下个月只需替换源文件重新运行，结果可复现、可审计。',
      '“补全了几行”必须在补全之后重新数：只用补全前的缺价行数当作“已补全”，商品编码查不到时报告会谎称已补全，总金额却悄悄少了一单。仍有缺价时停止生成报表，比交出一份少算了钱的正式报表更安全。',
    ],
    dirtyDataScenarios: [
      {
        name: '缺价订单的商品编码在商品表中不存在',
        description: '把 E004 的商品编码从 H-03 改成 X-99，它的单价仍是“暂无”，商品表里也查不到标准单价。',
        expectedBehavior: '输出“原缺价 1 行，补全 0 行，待处理 1 行”，列出 E004，并停止生成 report.xlsx；不能报告“已补全 1 行”，也不能交出少算了 E004 的总金额。',
      },
    ],
    tags: ['pandas', 'Excel', '数据清洗', '报表自动化'],
  },
  {
    id: 'py-case-validated-api',
    subjectId: 'python',
    title: '带校验与持久化的商品 REST API',
    difficulty: 'advanced',
    track: 'full',
    estimatedMinutes: 120,
    businessContext:
      '电商团队需要一个商品服务供前端与其他系统调用：可以创建商品、按编号查询、按最低价格筛选列表。商品编码有固定格式，价格必须为正数，同一个编码不能重复创建。接口要对非法输入返回清晰的错误，并且所有行为都有自动化测试保障。',
    requirements: [
      '用 SQLAlchemy 2.0 定义 products 表：id、sku（唯一）、name、price、stock',
      '用 Pydantic 定义请求模型：sku 形如 K-01（一个大写字母、连字符、两位数字），name 长度 1~100，price 大于 0，stock 不小于 0',
      'POST /products 创建商品，成功返回 201；sku 已存在返回 409',
      'GET /products/{id} 查询单个商品，不存在返回 404',
      'GET /products 支持 min_price 与 limit，limit 只允许 1 到 100 的整数',
      '通过依赖注入为每个请求提供独立的数据库会话',
      '用 TestClient 覆盖创建成功、重复创建、校验失败、查询不存在与列表筛选五种情况',
    ],
    hints: [
      'Field(pattern=r"^[A-Z]-\\d{2}$") 可以用正则约束字符串格式',
      '响应模型设置 model_config = ConfigDict(from_attributes=True) 后，可以直接返回 ORM 对象',
      '会话依赖写成生成器函数：with Session(engine) as session: yield session，请求结束后自动关闭',
      '用 Annotated[int, Query(ge=1, le=100)] = 20 约束分页大小，测试 -1、0、101 均返回 422',
      'StaticPool 在同一引擎内共享数据。每个测试单独创建内存引擎，通过依赖覆盖注入会话，结束后清除覆盖并释放引擎。',
    ],
    relatedLessonIds: ['py-pydantic', 'py-fastapi', 'py-sqlalchemy', 'py-pytest'],
    techStack: ['FastAPI', 'Pydantic v2', 'SQLAlchemy 2.0', 'SQLite', 'pytest'],
    starterCode: {
      language: 'python',
      filename: 'main.py',
      code: `${API_MODELS}\n\n${code`
        # TODO: 定义请求模型 ProductIn 与响应模型 ProductOut，加上字段约束


        # TODO: 定义 get_session 依赖，为每个请求提供独立的 Session

        app = FastAPI(title="商品服务")

        # TODO: 实现 POST /products、GET /products/{product_id}、GET /products 三个接口
      `}\n\n${API_SELF_CHECK}\n`,
    },
    solutionCode: {
      language: 'python',
      filename: 'main.py',
      code: `${API_MODELS}\n\n${code`
        class ProductIn(BaseModel):
            sku: str = Field(pattern=r"^[A-Z]-\d{2}$")
            name: str = Field(min_length=1, max_length=100)
            price: float = Field(gt=0)
            stock: int = Field(default=0, ge=0)


        class ProductOut(ProductIn):
            model_config = ConfigDict(from_attributes=True)
            id: int


        def get_session():
            with Session(engine) as session:
                yield session


        SessionDep = Annotated[Session, Depends(get_session)]
        app = FastAPI(title="商品服务")


        @app.post("/products", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
        def create_product(payload: ProductIn, session: SessionDep):
            if session.scalar(select(Product).where(Product.sku == payload.sku)) is not None:
                raise HTTPException(status_code=409, detail=f"SKU {payload.sku} 已存在")
            product = Product(**payload.model_dump())
            session.add(product)
            session.commit()
            session.refresh(product)
            return product


        @app.get("/products/{product_id}", response_model=ProductOut)
        def get_product(product_id: int, session: SessionDep):
            product = session.get(Product, product_id)
            if product is None:
                raise HTTPException(status_code=404, detail="商品不存在")
            return product


        @app.get("/products", response_model=list[ProductOut])
        def list_products(session: SessionDep, min_price: float = 0, limit: Annotated[int, Query(ge=1, le=100)] = 20):
            stmt = select(Product).where(Product.price >= min_price).order_by(Product.id).limit(limit)
            return session.scalars(stmt).all()
      `}\n\n${API_SELF_CHECK}\n`,
    },
    expectedOutput: {
      status: 'success',
      stdout: "201\n409\n422\n{'sku': 'K-01', 'name': '静音键盘', 'price': 199.0, 'stock': 0, 'id': 1}\n404\n['K-01']\n",
    },
    reviewNotes: [
      '请求模型与响应模型分离：ProductOut 只在 ProductIn 的基础上增加 id，以后为数据库表增加内部字段时不会意外暴露给调用方。',
      '重复 SKU 先查询再返回 409，给出明确的业务错误；数据库上的 unique 约束仍然保留，作为并发情况下的最后一道防线。',
      '格式校验交给 Pydantic，业务规则（是否重复）写在接口函数中，两类错误分别对应 422 与 409，调用方可以据此区别处理。',
      '文件底部的自检代码可以整体移到 tests/test_products.py 中，改写为多个 pytest 测试函数，并通过 app.dependency_overrides 为每个测试注入独立的数据库。',
    ],
    tags: ['FastAPI', 'REST API', '数据校验', 'ORM'],
  },
  {
    id: 'py-case-sales-dashboard',
    subjectId: 'python',
    title: '交互式销售数据看板',
    difficulty: 'intermediate',
    track: 'full',
    estimatedMinutes: 90,
    businessContext:
      '运营团队每周例会都要手工从订单系统导出数据、在 Excel 中做图，耗时且口径不一。现在希望有一个网页看板：可以按日期范围和城市筛选，看到销售额、订单数、客单价及其与上一周期的对比，查看每日趋势、城市排名与商品排行，并能下载筛选后的明细。',
    requirements: [
      '侧边栏提供日期范围（默认最近 30 天）与城市多选筛选',
      '展示销售额、订单数、客单价三个指标卡片，销售额与订单数显示相对上一个等长周期的变化',
      '折线图展示每日销售额及完整 7 个自然日的移动平均。假设已确认日期范围内数据完整，没有订单的日期计零。缺报须单独核查。',
      '柱状图展示各城市销售额排名，表格展示商品的销量与销售额排行',
      '提供“下载筛选后的明细 CSV”按钮，文件用 Excel 打开中文不乱码',
      '读取数据的函数使用缓存，切换筛选条件时不重复读取文件',
    ],
    hints: [
      'st.date_input 传入二元组作为默认值时返回日期区间；用户只选了开始日期时返回长度为 1 的元组，需要提示并 st.stop()',
      '上一周期 = 与当前周期等长、紧邻其之前的日期区间',
      '用 date_range 补齐日历，向前多取 6 天，rolling(7) 计算后再裁剪到选择范围',
      'to_csv(...).encode("utf-8-sig") 生成带 BOM 的 UTF-8 文件，Excel 打开不乱码',
    ],
    relatedLessonIds: ['py-streamlit', 'py-visualization'],
    techStack: ['Streamlit', 'pandas', 'plotly'],
    setupCode: {
      language: 'python',
      filename: 'make_orders.py',
      code: code`
        import csv
        from datetime import date, timedelta

        cities = ["上海", "北京", "深圳", "杭州"]
        products = [("K-01", "静音键盘", 199.0), ("M-02", "无线鼠标", 59.0), ("H-03", "降噪耳机", 899.0)]
        start = date(2026, 9, 1)

        with open("orders.csv", "w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(["order_id", "order_date", "city", "sku", "product", "quantity", "amount"])
            order_no = 1
            for day in range(91):
                current = start + timedelta(days=day)
                for i in range(3 + day % 5):                  # 每天 3~7 单，制造波动
                    city = cities[(day + i) % len(cities)]
                    sku, name, price = products[(day * 7 + i) % len(products)]
                    quantity = 1 + (day + i * 3) % 3
                    writer.writerow([f"O{order_no:05d}", current.isoformat(), city, sku, name, quantity, price * quantity])
                    order_no += 1
        print(f"已生成 orders.csv，共 {order_no - 1} 行")
      `,
    },
    starterCode: {
      language: 'python',
      filename: 'app.py',
      code: `${DASHBOARD_HEADER}\n\n${code`
        # TODO: 1. 侧边栏：日期范围（默认最近 30 天）与城市多选
        # TODO: 2. 按筛选条件得到当前周期与上一周期的数据
        # TODO: 3. 三个指标卡片：销售额、订单数、客单价
        # TODO: 4. 每日销售额折线图（含 7 日均线）、城市柱状图、商品排行表
        # TODO: 5. 下载筛选后的明细
      `}\n`,
    },
    solutionCode: {
      language: 'python',
      filename: 'app.py',
      code: `${DASHBOARD_HEADER}\n\n${code`
        def filter_orders(df, start, end, cities):
            mask = df["order_date"].between(start, end)
            if cities:
                mask &= df["city"].isin(cities)
            return df[mask]


        with st.sidebar:
            st.header("筛选")
            picked = st.date_input(
                "日期范围",
                value=(max(min_day, max_day - timedelta(days=29)), max_day),
                min_value=min_day,
                max_value=max_day,
            )
            cities = st.multiselect("城市", sorted(orders["city"].unique()))

        if len(picked) != 2:
            st.info("请在日历中继续选择结束日期")
            st.stop()
        start, end = picked

        current = filter_orders(orders, start, end, cities)
        span = end - start + timedelta(days=1)
        previous = filter_orders(orders, start - span, start - timedelta(days=1), cities)

        st.title("销售看板")
        revenue, prev_revenue = current["amount"].sum(), previous["amount"].sum()
        c1, c2, c3 = st.columns(3)
        c1.metric("销售额", f"{revenue:,.0f} 元", f"{(revenue - prev_revenue) / prev_revenue:.1%}" if prev_revenue else None)
        c2.metric("订单数", len(current), len(current) - len(previous))
        c3.metric("客单价", f"{revenue / len(current):,.1f} 元" if len(current) else "无订单")

        since = max(min_day, start - timedelta(days=6))
        history = filter_orders(orders, since, end, cities)
        calendar = pd.date_range(since, end).date
        sales = history.groupby("order_date")["amount"].sum().reindex(calendar, fill_value=0)
        daily = sales.rename_axis("order_date").reset_index()
        daily["7日均线"] = daily["amount"].rolling(7).mean()
        daily = daily[daily["order_date"] >= start]
        st.plotly_chart(
            px.line(
                daily,
                x="order_date",
                y=["amount", "7日均线"],
                title="每日销售额",
                labels={"order_date": "日期", "value": "金额（元）", "variable": "指标"},
            )
        )

        left, right = st.columns(2)
        by_city = current.groupby("city", as_index=False)["amount"].sum().sort_values("amount", ascending=False)
        left.plotly_chart(px.bar(by_city, x="city", y="amount", title="各城市销售额", text_auto=".0f"))
        top_products = (
            current.groupby("product", as_index=False)
            .agg(销量=("quantity", "sum"), 销售额=("amount", "sum"))
            .sort_values("销售额", ascending=False)
        )
        right.subheader("商品排行")
        right.dataframe(top_products, hide_index=True)

        st.download_button(
            "下载筛选后的明细 CSV",
            current.to_csv(index=False).encode("utf-8-sig"),
            file_name="orders_filtered.csv",
            mime="text/csv",
        )
      `}\n`,
    },
    reviewNotes: [
      '筛选逻辑写成 filter_orders 函数，当前周期与上一周期复用同一套条件，环比口径天然一致。',
      '指标的“变化值”在上一周期为 0 时无法计算百分比，此时不显示 delta，避免出现除以零或无穷大。',
      'Streamlit 每次交互都会重新运行脚本，只有 load_orders 被缓存；筛选与汇总都基于内存中的 DataFrame，速度很快。',
      '下载按钮输出的是筛选后的明细而不是汇总结果，方便业务同事在 Excel 中继续核对。',
    ],
    tags: ['Streamlit', '数据看板', '可视化'],
  },
];

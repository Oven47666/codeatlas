import { code, type ILesson } from '@/types';

export const webLessons: ILesson[] = [
  {
    id: 'py-pydantic',
    slug: 'pydantic',
    subjectId: 'python',
    moduleId: 'py-mod-web',
    order: 1,
    title: 'Pydantic：数据校验与序列化',
    summary: '用类型标注声明数据结构，Pydantic 在创建对象时自动校验与转换外部输入，并能把对象导出为字典或 JSON；它也是 FastAPI 请求校验的基础。',
    keyTakeaway:
      '所有来自外部的数据（请求体、配置文件、第三方接口响应）先经过 Pydantic 模型再进入业务逻辑；校验失败时读取 errors() 中的字段位置与错误类型，而不是解析错误字符串。',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    priority: 'ecosystem',
    tags: ['Pydantic', '数据校验', 'BaseModel', 'Field', '序列化'],
    prerequisites: ['py-typing'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-pydantic-validate',
        title: '校验下单请求',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'schemas.py',
            kind: 'neutral',
            language: 'python',
            filename: 'schemas.py',
            code: code`
              from pydantic import BaseModel, Field, ValidationError

              class OrderIn(BaseModel):
                  sku: str = Field(min_length=1)
                  quantity: int = Field(gt=0, le=99)
                  coupon: str | None = None

              order = OrderIn.model_validate({"sku": "K-01", "quantity": "2"})
              print(order.quantity, type(order.quantity).__name__)
              print(order.model_dump())

              try:
                  OrderIn.model_validate({"sku": "", "quantity": 0})
              except ValidationError as error:
                  for item in error.errors():
                      print(item["loc"], item["type"])
            `,
            highlightLines: [4, 5, 15],
            explanation:
              '默认的宽松模式会把字符串 "2" 转换成整数 2；不满足约束时一次性收集所有字段的错误，每条错误都带有字段位置 loc 与错误类型 type。',
            preset: {
              status: 'success',
              stdout: "2 int\n{'sku': 'K-01', 'quantity': 2, 'coupon': None}\n('sku',) string_too_short\n('quantity',) greater_than\n",
            },
          },
        ],
        tags: ['BaseModel', 'Field', 'ValidationError'],
      },
      {
        id: 'py-pydantic-vs-dataclass',
        title: 'dataclass 与 Pydantic 的区别',
        layout: 'split',
        variants: [
          {
            id: 'dataclass',
            label: 'dataclass',
            kind: 'neutral',
            language: 'python',
            code: code`
              from dataclasses import dataclass

              @dataclass
              class OrderIn:
                  sku: str
                  quantity: int

              print(OrderIn(sku="K-01", quantity="两件"))
            `,
            explanation: 'dataclass 不做任何运行时校验，错误类型的数据原样存了进去。适合程序内部、数据来源可信的场景。',
            preset: { status: 'success', stdout: "OrderIn(sku='K-01', quantity='两件')\n" },
          },
          {
            id: 'pydantic',
            label: 'Pydantic',
            kind: 'good',
            language: 'python',
            code: code`
              from pydantic import BaseModel, ValidationError

              class OrderIn(BaseModel):
                  sku: str
                  quantity: int

              try:
                  OrderIn(sku="K-01", quantity="两件")
              except ValidationError as error:
                  print(error.error_count(), error.errors()[0]["type"])
            `,
            explanation: '无法转换为整数的输入在创建对象时就被拒绝，错误不会流入后续的计算与数据库。',
            preset: { status: 'success', stdout: '1 int_parsing\n' },
          },
        ],
        tags: ['dataclass', '运行时校验'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-arjan-pydantic', focus: '完整观看' }],
    references: [{ resourceId: 'res-pydantic-docs', focus: 'Concepts › Models、Fields 与 Validators' }],
    caseIds: ['py-case-validated-api'],
    pitfalls: [
      {
        title: '照搬 Pydantic v1 的写法',
        description: '网上很多教程使用 .dict()、.parse_obj()、@validator 等 v1 接口，在 v2 中已弃用或行为不同。',
        fix: 'v2 中使用 model_dump()、model_validate()、@field_validator；参考官方迁移指南对照修改。',
      },
      {
        title: '把校验失败的原始信息直接返回给用户',
        description: '错误信息里包含内部字段名和输入值，可能暴露实现细节甚至敏感数据。',
        fix: '根据 errors() 中的 loc 与 type 生成面向用户的提示文案；FastAPI 中可以自定义 RequestValidationError 的处理函数。',
      },
    ],
    checklist: [
      { id: 'define-model', text: '能用 BaseModel 与 Field 定义带约束的数据模型' },
      { id: 'handle-errors', text: '能读取 ValidationError 中的字段位置与错误类型' },
      { id: 'vs-dataclass', text: '能说明 dataclass 与 Pydantic 各自适合的场景' },
    ],
  },
  {
    id: 'py-fastapi',
    slug: 'fastapi',
    subjectId: 'python',
    moduleId: 'py-mod-web',
    order: 2,
    title: 'FastAPI：编写 REST API',
    summary: '用类型标注声明路径参数、查询参数与请求体，FastAPI 自动完成校验、序列化并生成交互式接口文档；用依赖注入共享数据库会话等资源。',
    keyTakeaway:
      '请求模型与响应模型分开定义，用 response_model 控制返回字段，避免把密码等内部字段返回给客户端；资源不存在时抛出 HTTPException(404)，而不是返回 200 和空对象。',
    difficulty: 'intermediate',
    estimatedMinutes: 55,
    priority: 'ecosystem',
    tags: ['FastAPI', 'REST API', '依赖注入', 'OpenAPI', 'TestClient'],
    prerequisites: ['py-pydantic', 'py-requests-api'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-fastapi-crud',
        title: '订单接口与测试',
        layout: 'tabs',
        variants: [
          {
            id: 'app',
            label: 'main.py',
            kind: 'neutral',
            language: 'python',
            filename: 'main.py',
            code: code`
              from fastapi import FastAPI, HTTPException, status
              from pydantic import BaseModel, Field

              app = FastAPI(title="订单服务")

              class OrderIn(BaseModel):
                  sku: str = Field(min_length=1)
                  quantity: int = Field(gt=0, le=99)

              class OrderOut(OrderIn):
                  id: int

              ORDERS: dict[int, OrderOut] = {}

              @app.post("/orders", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
              def create_order(payload: OrderIn):
                  order = OrderOut(id=len(ORDERS) + 1, **payload.model_dump())
                  ORDERS[order.id] = order
                  return order

              @app.get("/orders/{order_id}", response_model=OrderOut)
              def get_order(order_id: int):
                  if order_id not in ORDERS:
                      raise HTTPException(status_code=404, detail="订单不存在")
                  return ORDERS[order_id]
            `,
            highlightLines: [15, 16, 21, 24],
            explanation:
              '请求体按 OrderIn 校验，不合法时自动返回 422；路径参数 order_id 声明为 int，传入 abc 同样返回 422。启动后访问 /docs 即可看到自动生成的交互式文档。',
          },
          {
            id: 'test',
            label: 'test_main.py',
            kind: 'neutral',
            language: 'python',
            filename: 'test_main.py',
            code: code`
              from fastapi.testclient import TestClient

              from main import app

              client = TestClient(app)

              created = client.post("/orders", json={"sku": "K-01", "quantity": 2})
              print(created.status_code, created.json())

              print(client.post("/orders", json={"sku": "K-01", "quantity": 0}).status_code)
              print(client.get("/orders/99").status_code, client.get("/orders/99").json())
            `,
            explanation: 'TestClient 在进程内直接调用应用，不需要启动服务器，适合配合 pytest 编写接口测试。',
            preset: {
              status: 'success',
              stdout: "201 {'sku': 'K-01', 'quantity': 2, 'id': 1}\n422\n404 {'detail': '订单不存在'}\n",
            },
          },
          {
            id: 'run',
            label: '运行',
            kind: 'neutral',
            language: 'bash',
            code: code`
              uv add "fastapi[standard]"
              uv run fastapi dev main.py      # 开发模式，代码修改后自动重启
              # 浏览器打开 http://127.0.0.1:8000/docs 查看并调试接口
            `,
          },
        ],
        tags: ['路由', 'response_model', 'HTTPException'],
      },
      {
        id: 'py-fastapi-depends',
        title: '用依赖注入共享资源',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'deps.py',
            kind: 'neutral',
            language: 'python',
            filename: 'deps.py',
            code: code`
              from typing import Annotated

              from fastapi import Depends, FastAPI, Header, HTTPException

              app = FastAPI()

              def get_current_user(x_api_key: Annotated[str, Header()]) -> str:
                  users = {"key-ada": "ada"}          # 实际项目中查询数据库或校验令牌
                  if x_api_key not in users:
                      raise HTTPException(status_code=401, detail="无效的 API Key")
                  return users[x_api_key]

              CurrentUser = Annotated[str, Depends(get_current_user)]

              @app.get("/me/orders")
              def my_orders(user: CurrentUser, limit: int = 20):
                  return {"user": user, "limit": limit, "orders": []}
            `,
            explanation:
              'Depends 声明“这个接口需要先执行 get_current_user”，多个接口复用同一段鉴权逻辑；Header() 从请求头 X-API-Key 读取值；limit 未出现在路径中，因此是查询参数。',
          },
        ],
        tags: ['Depends', '鉴权'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-arjan-fastapi', focus: '完整观看' },
      { resourceId: 'res-py-video-fcc-fastapi', focus: '路由、请求体校验与数据库集成章节' },
    ],
    references: [{ resourceId: 'res-fastapi-docs', focus: 'Tutorial - User Guide 前 12 节与 Testing' }],
    caseIds: ['py-case-validated-api'],
    pitfalls: [
      {
        title: '在 async def 接口中调用阻塞代码',
        description: '用 async def 定义接口却在里面调用 requests 或同步数据库驱动，整个服务在等待期间无法处理其他请求。',
        fix: '使用同步库时直接用 def 定义接口，FastAPI 会把它放到线程池中执行；需要 async def 时配套使用异步库。',
      },
      {
        title: '直接返回数据库模型',
        description: '返回包含 password_hash 等字段的对象，没有设置 response_model，内部字段被原样发给客户端。',
        fix: '为响应单独定义 Pydantic 模型，并在路由上声明 response_model。',
      },
    ],
    checklist: [
      { id: 'routes', text: '能定义带路径参数、查询参数与请求体的接口' },
      { id: 'status-codes', text: '能为创建、未找到、校验失败返回正确的状态码' },
      { id: 'testclient', text: '能用 TestClient 为接口编写测试' },
    ],
  },
  {
    id: 'py-sqlalchemy',
    slug: 'sqlalchemy',
    subjectId: 'python',
    moduleId: 'py-mod-web',
    order: 3,
    title: 'SQLAlchemy 2.0：用 ORM 访问数据库',
    summary: '用 Mapped 类型标注定义数据表模型，用 Session 管理事务，用 select() 构造查询；同一套代码可以切换 SQLite、PostgreSQL、MySQL。',
    keyTakeaway:
      '每个请求或任务使用一个 Session，用 with Session(engine) 与 session.begin() 管理事务边界；ORM 不是不学 SQL 的理由，用 echo=True 观察它实际生成的语句。',
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    priority: 'ecosystem',
    tags: ['SQLAlchemy', 'ORM', 'Session', '数据库', 'select'],
    prerequisites: ['py-typing', 'py-classes-objects'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-sqlalchemy-orm',
        title: '定义模型、写入并查询',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'models.py',
            kind: 'neutral',
            language: 'python',
            filename: 'models.py',
            code: code`
              from sqlalchemy import ForeignKey, String, create_engine, func, select
              from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship

              class Base(DeclarativeBase):
                  pass

              class Customer(Base):
                  __tablename__ = "customers"
                  id: Mapped[int] = mapped_column(primary_key=True)
                  name: Mapped[str] = mapped_column(String(50))
                  orders: Mapped[list["Order"]] = relationship(back_populates="customer")

              class Order(Base):
                  __tablename__ = "orders"
                  id: Mapped[int] = mapped_column(primary_key=True)
                  customer_id: Mapped[int] = mapped_column(ForeignKey("customers.id"))
                  amount: Mapped[float]
                  customer: Mapped[Customer] = relationship(back_populates="orders")

              engine = create_engine("sqlite://")          # 内存数据库，正式项目换成连接串即可
              Base.metadata.create_all(engine)

              with Session(engine) as session, session.begin():   # 块结束时自动提交，出错自动回滚
                  ada = Customer(name="ada", orders=[Order(amount=120.0), Order(amount=60.0)])
                  bob = Customer(name="bob", orders=[Order(amount=85.5)])
                  session.add_all([ada, bob])

              with Session(engine) as session:
                  stmt = (
                      select(Customer.id, Customer.name, func.sum(Order.amount).label("total"))
                      .join(Customer.orders)
                      .group_by(Customer.id, Customer.name)
                      .order_by(func.sum(Order.amount).desc())
                  )
                  for customer_id, name, total in session.execute(stmt):
                      print(customer_id, name, total)
            `,
            highlightLines: [9, 23, 29],
            explanation:
              'Mapped[int] 同时声明 Python 类型与列类型；relationship 让 ada.orders 直接得到她的订单列表；select(...).join(...).group_by(...) 对应 SQL 的 SELECT ... JOIN ... GROUP BY。',
            preset: { status: 'success', stdout: '1 ada 180.0\n2 bob 85.5\n' },
          },
        ],
        tags: ['DeclarativeBase', 'Mapped', 'select'],
      },
      {
        id: 'py-sqlalchemy-n-plus-1',
        title: '遍历客户及其订单',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '默认延迟加载',
            kind: 'bad',
            language: 'python',
            code: code`
              customers = session.scalars(select(Customer)).all()        # 1 条查询
              for customer in customers:
                  print(customer.name, len(customer.orders))              # 每个客户再查 1 次
            `,
            explanation: '有 N 个客户就会额外执行 N 条查询（N+1 问题）。开启 create_engine(..., echo=True) 就能在日志中看到大量重复的 SELECT。',
          },
          {
            id: 'good',
            label: 'selectinload',
            kind: 'good',
            language: 'python',
            code: code`
              from sqlalchemy.orm import selectinload

              stmt = select(Customer).options(selectinload(Customer.orders))
              customers = session.scalars(stmt).all()                   # 共 2 条查询
              for customer in customers:
                  print(customer.name, len(customer.orders))
            `,
            explanation: 'selectinload 先查出全部客户，再用一条 WHERE customer_id IN (...) 查询一次性加载所有订单。',
          },
        ],
        tags: ['N+1', 'selectinload'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-corey-sqlite', focus: '先理解 Python 直接执行 SQL 的方式，再对照 ORM 写法' }],
    references: [
      { resourceId: 'res-sqlalchemy-docs', focus: 'ORM Quick Start 与 Unified Tutorial' },
      { resourceId: 'res-realpython', focus: '在站内搜索 SQLAlchemy 专题' },
    ],
    caseIds: ['py-case-validated-api'],
    pitfalls: [
      {
        title: 'N+1 查询',
        description: '循环中访问关联属性触发延迟加载，列表页的数据库查询次数随数据量线性增长，接口越来越慢。',
        fix: '查询时用 selectinload 或 joinedload 预先加载需要的关联；开发环境开启 echo=True 观察实际执行的 SQL。',
      },
      {
        title: '整个应用共享一个 Session',
        description: 'Session 不是线程安全的，多个请求共用会导致数据错乱，一个请求的失败也会影响其他请求。',
        fix: 'Engine 全局共享一个，Session 每个请求或任务各自创建；在 FastAPI 中通过依赖注入提供 Session。',
      },
    ],
    checklist: [
      { id: 'define-models', text: '能用 Mapped 与 mapped_column 定义模型及关联关系' },
      { id: 'session-tx', text: '能用 Session 与 begin() 管理事务' },
      { id: 'n-plus-1', text: '能识别并用 selectinload 解决 N+1 查询' },
    ],
  },
  {
    id: 'py-streamlit',
    slug: 'streamlit',
    subjectId: 'python',
    moduleId: 'py-mod-web',
    order: 4,
    title: 'Streamlit：快速搭建数据应用',
    summary: '只写 Python 就能把数据分析变成可交互的网页：侧边栏筛选、指标卡片、表格与图表，并用缓存避免重复加载数据。',
    keyTakeaway:
      'Streamlit 每次交互都会从头重新运行整个脚本：读取数据等耗时操作用 @st.cache_data 缓存，需要跨次运行保留的值放进 st.session_state。',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    priority: 'ecosystem',
    tags: ['Streamlit', '数据应用', '看板', 'cache_data'],
    prerequisites: ['py-pandas-basics', 'py-visualization'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-streamlit-app',
        title: '带筛选的销售看板',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'app.py',
            kind: 'neutral',
            language: 'python',
            filename: 'app.py',
            code: code`
              import pandas as pd
              import plotly.express as px
              import streamlit as st

              st.set_page_config(page_title="销售看板", layout="wide")

              @st.cache_data
              def load_orders(path: str) -> pd.DataFrame:
                  return pd.read_csv(path, parse_dates=["order_date"])

              orders = load_orders("orders.csv")

              cities = st.sidebar.multiselect("城市", sorted(orders["city"].unique()))
              if cities:
                  orders = orders[orders["city"].isin(cities)]

              col1, col2 = st.columns(2)
              col1.metric("订单数", len(orders))
              col2.metric("销售额", f"{orders['amount'].sum():,.2f} 元")

              daily = orders.groupby(orders["order_date"].dt.date)["amount"].sum().reset_index()
              st.plotly_chart(px.line(daily, x="order_date", y="amount", title="每日销售额"))
              st.dataframe(orders, hide_index=True)
            `,
            highlightLines: [7, 13],
            explanation:
              '@st.cache_data 让 CSV 只在第一次或文件参数变化时读取；侧边栏的多选框每次变化都会触发脚本重新运行，筛选后的数据自动流向下方的指标、图表与表格。',
          },
        ],
        tags: ['cache_data', 'sidebar', 'metric'],
      },
      {
        id: 'py-streamlit-run',
        title: '运行与会话状态',
        layout: 'tabs',
        variants: [
          {
            id: 'run',
            label: '运行',
            kind: 'neutral',
            language: 'bash',
            code: code`
              uv add streamlit plotly pandas
              uv run streamlit run app.py      # 默认在 http://localhost:8501 打开
            `,
          },
          {
            id: 'state',
            label: 'session_state',
            kind: 'neutral',
            language: 'python',
            filename: 'counter_app.py',
            code: code`
              import streamlit as st

              if "clicks" not in st.session_state:
                  st.session_state.clicks = 0

              if st.button("记录一次回访"):
                  st.session_state.clicks += 1

              st.write(f"本次会话已记录 {st.session_state.clicks} 次回访")
            `,
            explanation: '普通变量在每次重新运行时都会被重置，st.session_state 中的值会在同一个浏览器会话内保留。',
          },
        ],
        tags: ['session_state'],
      },
    ],
    videos: [],
    references: [
      { resourceId: 'res-streamlit-docs', focus: 'Get started › Fundamentals 与 Caching overview' },
    ],
    caseIds: ['py-case-sales-dashboard'],
    pitfalls: [
      {
        title: '每次交互都重新读取全部数据',
        description: '读取大文件或查询数据库的代码没有缓存，每点一次筛选都要等好几秒。',
        fix: '把加载数据的函数加上 @st.cache_data；数据库连接等不可序列化的资源用 @st.cache_resource。',
      },
      {
        title: '用普通变量保存需要累积的状态',
        description: '计数器、已选中的记录等写在普通变量里，脚本每次重新运行都会被重置为初始值。',
        fix: '跨次运行需要保留的值放进 st.session_state。',
      },
    ],
    checklist: [
      { id: 'layout', text: '能用侧边栏、列布局、指标卡片与图表搭建页面' },
      { id: 'rerun-model', text: '能说明 Streamlit 的重新运行模型' },
      { id: 'cache-state', text: '能正确使用 cache_data 与 session_state' },
    ],
  },
];

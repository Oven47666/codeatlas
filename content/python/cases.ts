import { code, type ICaseStudy } from '@/types';

const ORDERS = code`
  orders = [
      {"id": "A001", "amount": 59.9, "status": "paid"},
      {"id": "A002", "amount": 128.0, "status": "cancelled"},
      {"id": "A003", "amount": 35.5, "status": "paid"},
      {"id": "A004", "amount": 210.0, "status": "paid"},
      {"id": "A005", "amount": 18.8, "status": "cancelled"},
  ]

  paid_count = 0
  paid_total = 0.0
  cancelled_count = 0
  top_order = None
`;

const REPORT = code`
  print(f"已支付 {paid_count} 单，合计 {paid_total:.2f} 元")
  print(f"已取消 {cancelled_count} 单")
  print(f"最高金额订单：{top_order['id'] if top_order else '无'}")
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

export const cases: ICaseStudy[] = [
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
      '计数器与累加变量要在循环外初始化，循环内只做更新',
      '最高金额订单可以先记为 None，遇到第一笔已支付订单时再赋值',
      '用 if / elif 区分订单状态，避免同一笔订单被重复统计',
    ],
    relatedLessonIds: ['py-control-flow'],
    techStack: ['Python 标准库'],
    starterCode: {
      language: 'python',
      filename: 'daily_summary.py',
      code: `${ORDERS}\n\n# TODO: 遍历 orders，按订单状态更新上面四个统计变量\n\n${REPORT}`,
    },
    solutionCode: {
      language: 'python',
      filename: 'daily_summary.py',
      code: `${ORDERS}\n\n${code`
        for order in orders:
            if order["status"] == "paid":
                paid_count += 1
                paid_total += order["amount"]
                if top_order is None or order["amount"] > top_order["amount"]:
                    top_order = order
            elif order["status"] == "cancelled":
                cancelled_count += 1
      `}\n\n${REPORT}`,
    },
    expectedOutput: {
      status: 'success',
      stdout: '已支付 3 单，合计 305.40 元\n已取消 2 单\n最高金额订单：A004\n',
    },
    reviewNotes: [
      '累加变量和计数器必须在循环外初始化，否则每一轮都会被重置为 0。',
      '用 top_order is None 表示“还没有候选订单”，比把最大金额初始化为 0 更稳妥：遇到金额为负数的退款单时也不会出错。',
      '状态判断使用 elif，未知状态（例如 refunded）会被自然忽略，不会混入任何一项统计。',
    ],
    tags: ['循环', '字典', '统计'],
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
    reviewNotes: [
      '先把每条工单转成集合再计数，第二条工单中出现两次的“物流”只计一次，统计的是“提及该问题的工单数”而不是“词频”。',
      'Counter.most_common(3) 在次数相同时按首次出现的顺序排列，结果依赖输入顺序；用 (-次数, 关键词) 排序可以得到稳定、可复现的结果。',
      '中文字符串的比较按 Unicode 码点进行，“到账”排在“物流”之前；如果业务要求按拼音排序，需要借助第三方库生成拼音再排序。',
    ],
    tags: ['推导式', '集合', 'Counter', '排序'],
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
        moved = []
        for path in sorted(LOG_DIR.glob("app-*.log")):
            try:
                log_date = date.fromisoformat(path.stem.removeprefix("app-"))
            except ValueError:
                print(f"跳过无法识别日期的文件：{path.name}")
                continue
            if log_date >= CUTOFF:
                continue
            target_dir = ARCHIVE_DIR / f"{log_date:%Y-%m}"
            target_dir.mkdir(parents=True, exist_ok=True)
            path.rename(target_dir / path.name)
            moved.append(path.name)

        print(f"归档 {len(moved)} 个文件")
        for folder in sorted(ARCHIVE_DIR.iterdir()):
            print(folder.name, sorted(p.name for p in folder.iterdir()))
        print("保留：", sorted(p.name for p in LOG_DIR.iterdir()))
      `}\n`,
    },
    expectedOutput: {
      status: 'success',
      stdout:
        "跳过无法识别日期的文件：app-latest.log\n归档 3 个文件\n2026-10 ['app-2026-10-30.log']\n2026-11 ['app-2026-11-02.log', 'app-2026-11-28.log']\n保留： ['app-2026-12-13.log', 'app-latest.log', 'readme.txt']\n",
    },
    reviewNotes: [
      '截止日期写成常量 CUTOFF 而不是直接使用 date.today()，脚本的行为可重复、可测试；实际部署时可以改为“今天往前 30 天”。',
      '先 sorted 再遍历，处理顺序与输出都稳定；glob 本身返回的顺序取决于文件系统，不能依赖。',
      '解析失败只跳过当前文件并给出提示，不会让一个命名不规范的文件中断整个归档任务。',
      'Path.rename 在目标已存在时，Windows 上会报错而 Linux 上会直接覆盖；正式使用前应先检查 target.exists() 并决定跳过还是重命名。',
    ],
    tags: ['pathlib', '文件整理', '自动化'],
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
            rows = zip(
                daily["time"],
                daily["temperature_2m_max"],
                daily["temperature_2m_min"],
                daily["precipitation_probability_max"],
                strict=True,
            )
            for day, high, low, rain in rows:
                tip = "，记得带伞" if rain is not None and rain >= 60 else ""
                lines.append(f"{day}  {low:.0f}~{high:.0f}°C  降水概率 {rain}%{tip}")
            return "\n".join(lines)


        def main():
            reports, failed = [], []
            with requests.Session() as session:
                for city, (latitude, longitude) in CITIES.items():
                    try:
                        reports.append(format_city(city, fetch_forecast(session, latitude, longitude)))
                    except requests.RequestException as error:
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
      '单价无法解析为数字时，用“商品”表中的标准单价补全，并统计补全了多少行',
      '计算金额（数量 × 单价）与月份（YYYY-MM）',
      '生成区域 × 月份的金额透视表，以及按品类的金额汇总（降序）',
      '把明细、区域月度、品类汇总写入 report.xlsx 的三个工作表，所有表头加粗',
      '在终端输出清洗后行数、补全单价行数、总金额与各品类金额',
    ],
    hints: [
      'pd.ExcelFile 可以先拿到全部工作表名，再用 read_excel 的 sheet_name 传入列表一次读取多个工作表',
      '读取时用 dtype={"单价": str} 保留原始文本，再用 pd.to_numeric(errors="coerce") 转换',
      '与商品表 merge 时传入 validate="many_to_one"，防止商品表中的重复编码放大订单行数',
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
            .merge(products, on="商品编码", how="left", validate="many_to_one")
        )

        missing_price = orders["单价"].isna()
        orders.loc[missing_price, "单价"] = orders.loc[missing_price, "标准单价"]
        orders["金额"] = orders["数量"] * orders["单价"]
        orders["月份"] = orders["下单日期"].dt.strftime("%Y-%m")

        monthly = orders.pivot_table(index="区域", columns="月份", values="金额", aggfunc="sum", fill_value=0)
        by_category = (
            orders.groupby("品类", as_index=False)["金额"].sum().sort_values("金额", ascending=False)
        )

        with pd.ExcelWriter("report.xlsx", engine="openpyxl") as writer:
            orders.drop(columns=["标准单价"]).to_excel(writer, sheet_name="明细", index=False)
            monthly.to_excel(writer, sheet_name="区域月度")
            by_category.to_excel(writer, sheet_name="品类汇总", index=False)

        wb = load_workbook("report.xlsx")
        for ws in wb.worksheets:
            for cell in ws[1]:
                cell.font = Font(bold=True)
            ws.column_dimensions["A"].width = 14
        wb.save("report.xlsx")

        print(f"清洗后 {len(orders)} 行，补全单价 {int(missing_price.sum())} 行")
        print(f"总金额 {orders['金额'].sum():.2f} 元")
        for category, amount in by_category.itertuples(index=False):
            print(f"{category} {amount:.2f}")
      `,
    },
    expectedOutput: {
      status: 'success',
      stdout: '清洗后 7 行，补全单价 1 行\n总金额 3287.00 元\n耳机 1798.00\n键盘 1194.00\n鼠标 295.00\n',
    },
    reviewNotes: [
      '先统一商品编码再去重：E003 的“ k-01”在清洗后与 K-01 一致，能正确关联到商品表；顺序反过来就会漏掉匹配。',
      '单价以文本读取后再统一转换，“暂无”这类值变成 NaN 后才能被识别和补全；直接按数字读取时整列可能被识别为 object 类型。',
      'merge 时的 validate="many_to_one" 是一道保险：商品表一旦出现重复编码，脚本会立刻报错，而不是生成金额翻倍的错误报表。',
      '把每一步写成代码而不是在 Excel 中手工处理，下个月只需替换源文件重新运行，结果可复现、可审计。',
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
      'GET /products 支持 min_price 与 limit 查询参数，limit 最大为 100',
      '通过依赖注入为每个请求提供独立的数据库会话',
      '用 TestClient 覆盖创建成功、重复创建、校验失败、查询不存在与列表筛选五种情况',
    ],
    hints: [
      'Field(pattern=r"^[A-Z]-\\d{2}$") 可以用正则约束字符串格式',
      '响应模型设置 model_config = ConfigDict(from_attributes=True) 后，可以直接返回 ORM 对象',
      '会话依赖写成生成器函数：with Session(engine) as session: yield session，请求结束后自动关闭',
      'Query(default=20, le=100) 为查询参数设置默认值与上限',
      '测试时使用内存 SQLite 与 StaticPool，测试之间互不影响且无需清理文件',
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
        def list_products(session: SessionDep, min_price: float = 0, limit: Annotated[int, Query(le=100)] = 20):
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
      '折线图展示每日销售额及 7 日移动平均',
      '柱状图展示各城市销售额排名，表格展示商品的销量与销售额排行',
      '提供“下载筛选后的明细 CSV”按钮，文件用 Excel 打开中文不乱码',
      '读取数据的函数使用缓存，切换筛选条件时不重复读取文件',
    ],
    hints: [
      'st.date_input 传入二元组作为默认值时返回日期区间；用户只选了开始日期时返回长度为 1 的元组，需要提示并 st.stop()',
      '上一周期 = 与当前周期等长、紧邻其之前的日期区间',
      'rolling(7, min_periods=1).mean() 在前几天数据不足 7 天时也能给出均值',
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
                value=(max_day - timedelta(days=29), max_day),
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

        daily = current.groupby("order_date", as_index=False)["amount"].sum()
        daily["7日均线"] = daily["amount"].rolling(7, min_periods=1).mean()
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

import { code, type ILesson } from '@/types';

export const engineeringLessons: ILesson[] = [
  {
    id: 'py-dependency-management',
    slug: 'dependency-management',
    subjectId: 'python',
    moduleId: 'py-mod-engineering',
    order: 1,
    title: '依赖管理：pyproject.toml、锁文件与 uv',
    summary: '用 pyproject.toml 声明项目元数据与依赖，用 uv.lock 锁定精确版本，区分运行依赖与开发依赖，并了解 pip + requirements.txt 的传统做法。',
    keyTakeaway:
      'pyproject.toml 写“允许的版本范围”，锁文件记录“实际安装的精确版本”；两者都提交到仓库，团队成员与服务器用 uv sync 得到完全一致的环境。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'ecosystem',
    tags: ['uv', 'pip', 'pyproject.toml', '锁文件', '依赖管理'],
    prerequisites: ['py-uv-venv', 'py-modules-imports'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-pyproject-toml',
        title: '一个典型的 pyproject.toml',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'pyproject.toml',
            kind: 'neutral',
            language: 'toml',
            filename: 'pyproject.toml',
            code: code`
              [project]
              name = "order-report"
              version = "0.1.0"
              requires-python = ">=3.12"
              dependencies = [
                  "pandas>=2.2",
                  "httpx>=0.27",
                  "python-dotenv>=1.0",
              ]

              [dependency-groups]
              dev = [
                  "pytest>=8",
                  "ruff>=0.6",
                  "mypy>=1.11",
              ]

              [tool.ruff]
              line-length = 100
            `,
            highlightLines: [5, 11],
            explanation:
              'dependencies 是运行所需的依赖；dependency-groups 中的 dev 组只在开发时安装（uv add --dev 会写到这里）；各类工具的配置也集中放在 [tool.xxx] 小节。',
          },
        ],
        tags: ['pyproject.toml'],
      },
      {
        id: 'py-deps-workflow',
        title: 'uv 与 pip 的日常命令对照',
        layout: 'tabs',
        variants: [
          {
            id: 'uv',
            label: 'uv',
            kind: 'neutral',
            language: 'bash',
            code: code`
              uv add "pandas>=2.2"          # 添加依赖，同时更新 pyproject.toml 与 uv.lock
              uv add --dev pytest ruff      # 添加到 dev 依赖组
              uv lock --upgrade-package pandas   # 只升级某一个包
              uv sync                       # 让 .venv 与 uv.lock 完全一致（多余的包会被移除）
              uv sync --no-dev              # 部署时不安装开发依赖
              uv tree                       # 查看依赖树，排查“谁引入了这个包”
            `,
          },
          {
            id: 'pip',
            label: 'pip + requirements.txt',
            kind: 'neutral',
            language: 'bash',
            code: code`
              python -m venv .venv
              # 激活虚拟环境后：
              python -m pip install "pandas>=2.2"
              python -m pip freeze > requirements.txt     # 导出当前环境中所有包的精确版本
              python -m pip install -r requirements.txt   # 在另一台机器上还原
            `,
            explanation:
              'pip freeze 会把间接依赖也一并列出，分不清哪些是直接依赖；用 python -m pip 而不是 pip，可以确保操作的是当前解释器对应的环境。',
          },
        ],
        tags: ['uv sync', 'pip freeze'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-corey-venv', focus: '导出与还原依赖清单的部分' }],
    references: [
      { resourceId: 'res-uv-docs', focus: 'Concepts › Projects › Managing dependencies 与 Locking and syncing' },
      { resourceId: 'res-py-docs-zh', focus: 'Python 安装与使用指南：venv 与 pip 章节' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '不提交锁文件',
        description: '只提交 pyproject.toml，每个人安装时解析出的间接依赖版本不同，出现“我这里能运行、服务器上报错”。',
        fix: '把 uv.lock 提交到仓库；部署与持续集成中使用 uv sync --locked，锁文件与 pyproject.toml 不一致时直接失败。',
      },
      {
        title: '把依赖装进了全局 Python',
        description: '在没有激活虚拟环境的终端里执行 pip install，包被装进系统 Python，不同项目的版本互相冲突。',
        fix: '使用 uv add / uv run，或确认终端提示符显示了 (.venv) 再安装；用 python -m pip --version 查看安装位置。',
      },
    ],
    checklist: [
      { id: 'pyproject', text: '能读懂并编辑 pyproject.toml 中的依赖与工具配置' },
      { id: 'lockfile', text: '能说明锁文件的作用并在部署时使用 uv sync --locked' },
      { id: 'dev-deps', text: '能区分运行依赖与开发依赖' },
    ],
  },
  {
    id: 'py-env-secrets',
    slug: 'env-secrets',
    subjectId: 'python',
    moduleId: 'py-mod-engineering',
    order: 2,
    title: '环境变量与密钥安全',
    summary: '把数据库密码、API 密钥等敏感配置放进环境变量，本地开发用 .env 文件加载，并确保它们永远不会进入代码仓库。',
    keyTakeaway:
      '代码里只出现配置的“名字”，不出现配置的“值”；.env 写进 .gitignore，仓库里只提交不含真实值的 .env.example，缺少必需配置时启动即报错。',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    priority: 'advanced',
    tags: ['环境变量', '.env', 'python-dotenv', '密钥', '安全'],
    prerequisites: ['py-dependency-management'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-secret-hardcode',
        title: '读取支付接口密钥',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '写死在代码里',
            kind: 'bad',
            language: 'python',
            code: code`
              PAYMENT_API_KEY = "sk_live_9f2c...（真实密钥）"
              DATABASE_URL = "postgresql://admin:P@ssw0rd@10.0.0.5/shop"
            `,
            explanation:
              '密钥一旦提交，就会永久留在 Git 历史中，即使之后删除这一行也能被找回；所有能访问仓库的人、以及仓库被意外公开后的任何人都能使用它。',
          },
          {
            id: 'good',
            label: '环境变量 + .env',
            kind: 'good',
            language: 'python',
            filename: 'settings.py',
            code: code`
              import os

              from dotenv import load_dotenv

              load_dotenv()   # 读取当前目录的 .env；已存在的系统环境变量不会被覆盖

              def require_env(name: str) -> str:
                  value = os.environ.get(name)
                  if not value:
                      raise RuntimeError(f"缺少环境变量 {name}，请在 .env 或系统环境中配置")
                  return value

              PAYMENT_API_KEY = require_env("PAYMENT_API_KEY")
              DATABASE_URL = require_env("DATABASE_URL")
            `,
            highlightLines: [5, 10],
            explanation: '启动时一次性读取并校验所有必需配置，缺少时立刻给出明确提示，而不是在第一次调用支付接口时才失败。',
          },
        ],
        tags: ['dotenv', 'os.environ'],
      },
      {
        id: 'py-env-files',
        title: '.env、.env.example 与 .gitignore',
        layout: 'tabs',
        variants: [
          {
            id: 'env',
            label: '.env（不提交）',
            kind: 'neutral',
            language: 'dotenv',
            filename: '.env',
            code: code`
              PAYMENT_API_KEY=sk_test_只在本机使用的测试密钥
              DATABASE_URL=postgresql://dev:dev@localhost:5432/shop_dev
            `,
          },
          {
            id: 'example',
            label: '.env.example（提交）',
            kind: 'neutral',
            language: 'dotenv',
            filename: '.env.example',
            code: code`
              # 复制为 .env 并填入你自己的值
              PAYMENT_API_KEY=
              DATABASE_URL=postgresql://用户名:密码@localhost:5432/数据库名
            `,
            explanation: '.env.example 告诉新成员需要配置哪些变量，但不包含任何真实值。',
          },
          {
            id: 'gitignore',
            label: '.gitignore',
            kind: 'neutral',
            language: 'text',
            filename: '.gitignore',
            code: code`
              .venv/
              __pycache__/
              .env
              .env.*
              !.env.example
            `,
            explanation: '忽略所有 .env 开头的文件，再用 ! 规则把示例文件加回来。',
          },
        ],
        tags: ['.env', '.gitignore'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-corey-env-vars', focus: '完整观看' }],
    references: [
      { resourceId: 'res-python-dotenv', focus: '项目说明中的 Getting Started 与变量覆盖规则' },
      { resourceId: 'res-py-docs-zh', focus: '标准库 os.environ 文档' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '密钥已经提交到仓库',
        description: '发现后只在新提交中删除，密钥仍然保存在 Git 历史里，任何能克隆仓库的人都能看到。',
        fix: '第一时间到服务商后台吊销并重新生成密钥，然后再清理代码；把 .env 加入 .gitignore 防止再次发生。',
      },
      {
        title: '把密钥打印到日志里',
        description: '调试时 print(settings) 或在异常信息中带上完整连接串，密钥随日志进入日志平台，被更多人看到。',
        fix: '日志中只记录配置是否存在或末尾几位；为配置对象实现会隐藏敏感字段的 __repr__。',
      },
    ],
    checklist: [
      { id: 'no-hardcode', text: '代码中不出现任何真实密钥与密码' },
      { id: 'dotenv', text: '能用 python-dotenv 在本地加载 .env 并校验必需配置' },
      { id: 'gitignore', text: '能配置 .gitignore 并提供 .env.example' },
    ],
  },
  {
    id: 'py-pytest',
    slug: 'pytest',
    subjectId: 'python',
    moduleId: 'py-mod-engineering',
    order: 3,
    title: 'pytest：编写自动化测试',
    summary: '用普通函数与 assert 编写测试，用 parametrize 覆盖多组输入，用 fixture 准备测试数据，用 pytest.raises 断言异常。',
    keyTakeaway:
      '每个测试只验证一件事，名字说明“在什么情况下应该得到什么结果”；把要测的逻辑写成不依赖网络、文件和当前时间的纯函数，测试就会又快又稳定。',
    difficulty: 'intermediate',
    estimatedMinutes: 45,
    priority: 'ecosystem',
    tags: ['pytest', '单元测试', 'fixture', 'parametrize', 'assert'],
    prerequisites: ['py-exceptions', 'py-modules-imports'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-pytest-basics',
        title: '为折扣计算函数编写测试',
        layout: 'tabs',
        variants: [
          {
            id: 'source',
            label: 'pricing.py',
            kind: 'neutral',
            language: 'python',
            filename: 'pricing.py',
            code: code`
              def apply_coupon(amount: float, coupon: str | None) -> float:
                  """满 100 减 20；VIP 券打 8 折；未知券码报错。"""
                  if amount < 0:
                      raise ValueError("金额不能为负数")
                  if coupon is None:
                      return amount
                  if coupon == "FULL100":
                      return amount - 20 if amount >= 100 else amount
                  if coupon == "VIP":
                      return round(amount * 0.8, 2)
                  raise ValueError(f"未知券码：{coupon}")
            `,
          },
          {
            id: 'tests',
            label: 'test_pricing.py',
            kind: 'neutral',
            language: 'python',
            filename: 'test_pricing.py',
            code: code`
              import pytest

              from pricing import apply_coupon

              @pytest.mark.parametrize(
                  ("amount", "coupon", "expected"),
                  [
                      (100, None, 100),
                      (100, "FULL100", 80),
                      (99.9, "FULL100", 99.9),     # 边界：差一点不满 100
                      (59.9, "VIP", 47.92),
                  ],
              )
              def test_apply_coupon(amount, coupon, expected):
                  assert apply_coupon(amount, coupon) == pytest.approx(expected)

              def test_unknown_coupon_raises():
                  with pytest.raises(ValueError, match="未知券码"):
                      apply_coupon(100, "FREE")

              def test_negative_amount_raises():
                  with pytest.raises(ValueError):
                      apply_coupon(-1, None)
            `,
            highlightLines: [5, 15, 18],
            explanation:
              'parametrize 用一个测试函数覆盖多组输入，失败时报告会指出是哪一组；浮点数比较使用 pytest.approx；pytest.raises 断言抛出了预期的异常。',
          },
          {
            id: 'run',
            label: '运行',
            kind: 'neutral',
            language: 'bash',
            code: code`
              uv add --dev pytest
              uv run pytest -q                 # 运行全部测试，简洁输出
              uv run pytest -k coupon -x       # 只运行名字含 coupon 的测试，遇到第一个失败就停止
            `,
          },
        ],
        tags: ['parametrize', 'raises'],
      },
      {
        id: 'py-pytest-fixture',
        title: '用 fixture 准备测试文件',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'test_report.py',
            kind: 'neutral',
            language: 'python',
            filename: 'test_report.py',
            code: code`
              import pytest

              from report import load_totals

              @pytest.fixture
              def orders_csv(tmp_path):
                  path = tmp_path / "orders.csv"
                  path.write_text("city,amount\n上海,120\n北京,85.5\n上海,60\n", encoding="utf-8")
                  return path

              def test_load_totals_groups_by_city(orders_csv):
                  assert load_totals(orders_csv) == {"上海": 180.0, "北京": 85.5}
            `,
            explanation:
              'fixture 是可复用的测试准备代码，测试函数通过同名参数获取它；内置的 tmp_path 为每个测试提供独立的临时目录，测试结束后不会在项目里留下文件。',
          },
        ],
        tags: ['fixture', 'tmp_path'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-arjan-pytest', focus: '完整观看' }],
    references: [{ resourceId: 'res-pytest-docs', focus: 'Get Started、How to parametrize 与 About fixtures' }],
    caseIds: ['py-case-validated-api'],
    pitfalls: [
      {
        title: '测试依赖外部环境',
        description: '测试里直接请求真实接口、读取开发者电脑上的文件或使用当前时间，换一台机器或换一天就失败。',
        fix: '把业务逻辑抽成纯函数单独测试；外部依赖用 fixture 构造假数据，或用 monkeypatch 替换。',
      },
      {
        title: '测试文件或函数命名不符合约定',
        description: '文件叫 pricing_test_cases.py、函数叫 check_coupon，pytest 根本没有收集到它们，看起来“全部通过”。',
        fix: '测试文件以 test_ 开头或 _test 结尾，测试函数以 test_ 开头；运行时留意输出中收集到的测试数量。',
      },
    ],
    checklist: [
      { id: 'write-test', text: '能为纯函数编写包含边界情况的测试' },
      { id: 'parametrize', text: '能用 parametrize 与 pytest.raises 覆盖多组输入与异常' },
      { id: 'fixture', text: '能用 fixture 与 tmp_path 准备测试数据' },
    ],
  },
  {
    id: 'py-ruff',
    slug: 'ruff',
    subjectId: 'python',
    moduleId: 'py-mod-engineering',
    order: 4,
    title: 'ruff：代码检查与格式化',
    summary: 'ruff 用一个工具完成代码风格检查、常见错误检测、导入排序与自动格式化，速度极快，可以在保存文件时和提交前自动运行。',
    keyTakeaway:
      '让工具决定代码格式，团队不再为风格争论；在 pyproject.toml 中启用规则集，本地用编辑器插件实时提示，持续集成中用 ruff check 与 ruff format --check 把关。',
    difficulty: 'beginner',
    estimatedMinutes: 25,
    priority: 'ecosystem',
    tags: ['ruff', 'lint', '格式化', '代码规范'],
    prerequisites: ['py-dependency-management'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-ruff-catches',
        title: 'ruff 能发现的典型问题',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '检查前',
            kind: 'bad',
            language: 'python',
            filename: 'report.py',
            code: code`
              import os
              import json
              from pathlib import *

              def add_tag(tag, tags=[]):
                  tags.append(tag)
                  return tags

              def is_missing(value):
                  if value == None:
                      return True
                  return False
            `,
            explanation:
              'ruff 会报告：未使用的导入 os、json（F401）；通配导入（F403）；可变默认参数（B006，需启用 flake8-bugbear 规则集）；与 None 比较应使用 is（E711）。',
          },
          {
            id: 'good',
            label: '修复后',
            kind: 'good',
            language: 'python',
            filename: 'report.py',
            code: code`
              def add_tag(tag, tags=None):
                  if tags is None:
                      tags = []
                  tags.append(tag)
                  return tags

              def is_missing(value):
                  return value is None
            `,
            explanation: '其中一部分问题可以通过 ruff check --fix 自动修复，其余的按提示手动修改。',
          },
        ],
        tags: ['lint', '规则'],
      },
      {
        id: 'py-ruff-config',
        title: '配置与常用命令',
        layout: 'tabs',
        variants: [
          {
            id: 'config',
            label: 'pyproject.toml',
            kind: 'neutral',
            language: 'toml',
            filename: 'pyproject.toml',
            code: code`
              [tool.ruff]
              line-length = 100
              target-version = "py312"

              [tool.ruff.lint]
              # E/F：pycodestyle 与 Pyflakes；I：导入排序；B：bugbear 常见陷阱；UP：升级到新语法
              select = ["E", "F", "I", "B", "UP"]
            `,
          },
          {
            id: 'commands',
            label: '命令',
            kind: 'neutral',
            language: 'bash',
            code: code`
              uv add --dev ruff
              uv run ruff check .            # 检查问题
              uv run ruff check . --fix      # 自动修复可安全修复的问题
              uv run ruff format .           # 格式化代码
              uv run ruff format --check .   # 只检查格式，持续集成中使用
            `,
          },
        ],
        tags: ['配置', 'format'],
      },
    ],
    videos: [],
    references: [
      { resourceId: 'res-ruff-docs', focus: 'Tutorial、The Ruff Linter 与 Rules 列表' },
      { resourceId: 'res-realpython', focus: '在站内搜索 Ruff 专题' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '一次启用全部规则',
        description: 'select = ["ALL"] 在已有项目上产生成百上千条提示，大家很快就开始忽略它们。',
        fix: '从 E、F、I 开始，逐步增加 B、UP 等规则集；确实不适用的规则在配置中用 ignore 显式关闭并注明原因。',
      },
      {
        title: '只在本地运行',
        description: '依赖每个人自觉运行检查，总有不符合规范的代码被合并。',
        fix: '在持续集成中运行 ruff check 与 ruff format --check；也可以配合 pre-commit 在提交前自动运行。',
      },
    ],
    checklist: [
      { id: 'configure', text: '能在 pyproject.toml 中配置 ruff 规则集' },
      { id: 'check-format', text: '能用 ruff check --fix 与 ruff format 修复问题和格式' },
    ],
  },
  {
    id: 'py-logging',
    slug: 'logging',
    subjectId: 'python',
    moduleId: 'py-mod-engineering',
    order: 5,
    title: '日志：logging 与结构化日志',
    summary: '用 logging 替代 print 记录程序运行状态：按级别过滤、统一格式、记录异常堆栈，并输出便于检索分析的 JSON 结构化日志。',
    keyTakeaway:
      '每个模块用 logging.getLogger(__name__) 获取自己的 logger，只在程序入口处配置一次输出格式与级别；出现异常时用 logger.exception 记录完整堆栈。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'advanced',
    tags: ['logging', '日志级别', '结构化日志', 'JSON'],
    prerequisites: ['py-exceptions', 'py-modules-imports'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-logging-basic',
        title: '记录扣款过程',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: 'print',
            kind: 'bad',
            language: 'python',
            code: code`
              def charge(order_id, amount):
                  print("开始扣款", order_id, amount)
                  if amount <= 0:
                      print("金额异常！！！", order_id)
                      return False
                  print("调试：金额检查通过")
                  return True

              charge("A1", 59.9)
              charge("A2", 0)
            `,
            explanation: '所有信息混在一起，没有级别、来源与统一格式；上线后想关掉调试信息只能逐行删除。',
            preset: { status: 'success', stdout: '开始扣款 A1 59.9\n调试：金额检查通过\n开始扣款 A2 0\n金额异常！！！ A2\n' },
          },
          {
            id: 'good',
            label: 'logging',
            kind: 'good',
            language: 'python',
            code: code`
              import logging
              import sys

              logging.basicConfig(
                  level=logging.INFO,
                  stream=sys.stdout,
                  format="%(levelname)s %(name)s: %(message)s",
              )
              logger = logging.getLogger("orders")

              def charge(order_id, amount):
                  logger.info("开始扣款 order_id=%s amount=%.2f", order_id, amount)
                  if amount <= 0:
                      logger.warning("金额异常，跳过 order_id=%s", order_id)
                      return False
                  logger.debug("金额检查通过")
                  return True

              charge("A1", 59.9)
              charge("A2", 0)
            `,
            highlightLines: [4, 9, 16],
            explanation:
              'level=INFO 时 debug 消息被过滤，调试时改成 DEBUG 即可看到；参数用 %s 占位而不是 f-string，消息被过滤时就不会产生格式化开销。生产环境通常还会在 format 中加入 %(asctime)s 时间戳。',
            preset: {
              status: 'success',
              stdout: 'INFO orders: 开始扣款 order_id=A1 amount=59.90\nINFO orders: 开始扣款 order_id=A2 amount=0.00\nWARNING orders: 金额异常，跳过 order_id=A2\n',
            },
          },
        ],
        tags: ['basicConfig', '日志级别'],
      },
      {
        id: 'py-logging-exception',
        title: '记录异常与堆栈',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'rate.py',
            kind: 'neutral',
            language: 'python',
            filename: 'rate.py',
            code: code`
              import logging
              import sys

              logging.basicConfig(stream=sys.stdout, format="%(levelname)s %(message)s")
              logger = logging.getLogger(__name__)

              def conversion_rate(orders, visitors):
                  return orders / visitors

              try:
                  conversion_rate(12, 0)
              except ZeroDivisionError:
                  logger.exception("计算转化率失败 visitors=%s", 0)
            `,
            explanation: 'logger.exception 只能在 except 块中调用，它以 ERROR 级别记录消息，并自动附上完整的异常堆栈。',
            preset: {
              status: 'success',
              stdout: `${code`
                ERROR 计算转化率失败 visitors=0
                Traceback (most recent call last):
                  File "rate.py", line 11, in <module>
                    conversion_rate(12, 0)
                    ~~~~~~~~~~~~~~~^^^^^^^
                  File "rate.py", line 8, in conversion_rate
                    return orders / visitors
                           ~~~~~~~^~~~~~~~~~
                ZeroDivisionError: division by zero
              `}\n`,
            },
          },
        ],
        tags: ['logger.exception', '堆栈'],
      },
      {
        id: 'py-logging-json',
        title: '输出 JSON 结构化日志',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'json_logging.py',
            kind: 'neutral',
            language: 'python',
            filename: 'json_logging.py',
            code: code`
              import json
              import logging
              import sys

              class JsonFormatter(logging.Formatter):
                  def format(self, record):
                      payload = {"level": record.levelname, "logger": record.name, "msg": record.getMessage()}
                      payload.update(getattr(record, "fields", {}))
                      return json.dumps(payload, ensure_ascii=False)

              handler = logging.StreamHandler(sys.stdout)
              handler.setFormatter(JsonFormatter())
              logger = logging.getLogger("checkout")
              logger.addHandler(handler)
              logger.setLevel(logging.INFO)

              logger.info("下单成功", extra={"fields": {"order_id": "A1", "amount": 59.9}})
              logger.warning("库存偏低", extra={"fields": {"sku": "K-01", "left": 3}})
            `,
            highlightLines: [5, 17],
            explanation:
              '每条日志是一行 JSON，日志平台可以直接按 order_id、sku 等字段检索与统计；extra 中的键会成为日志记录对象的属性。第三方库 structlog 提供了更完整的结构化日志方案。',
            preset: {
              status: 'success',
              stdout:
                '{"level": "INFO", "logger": "checkout", "msg": "下单成功", "order_id": "A1", "amount": 59.9}\n{"level": "WARNING", "logger": "checkout", "msg": "库存偏低", "sku": "K-01", "left": 3}\n',
            },
          },
        ],
        tags: ['JSON', '结构化日志'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-logging', focus: '基础与进阶两集' },
    ],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '日志指南（Logging HOWTO）与日志操作手册' },
      { resourceId: 'res-realpython', focus: '在站内搜索 Logging in Python 专题' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '在库代码中调用 basicConfig',
        description: '被导入的模块里配置了日志格式和级别，覆盖或干扰了使用方程序自己的日志配置。',
        fix: '库和模块中只写 logger = logging.getLogger(__name__)；basicConfig 等配置只在程序入口执行一次。',
      },
      {
        title: '捕获异常后只记录 str(error)',
        description: 'logger.error(f"失败：{e}") 只留下一行错误信息，看不到是哪个文件哪一行抛出的，排查非常困难。',
        fix: '在 except 块中使用 logger.exception("描述")，或 logger.error("描述", exc_info=True)。',
      },
    ],
    checklist: [
      { id: 'logger-per-module', text: '能在每个模块中使用 getLogger(__name__) 并在入口统一配置' },
      { id: 'levels', text: '能根据信息的重要程度选择 DEBUG / INFO / WARNING / ERROR' },
      { id: 'exception-json', text: '能记录异常堆栈并输出 JSON 结构化日志' },
    ],
  },
];

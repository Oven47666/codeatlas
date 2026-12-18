## 为什么需要虚拟环境

一台电脑上通常同时存在好几个 Python 项目：一个是两年前写的报表脚本，:term[依赖]{id=py-term-dependency} pandas 1.5；另一个是新项目，需要 pandas 2.x。如果所有第三方包都装进同一个 Python，后安装的版本会覆盖先安装的版本，旧项目随时可能因为依赖变化而无法运行。

:term[虚拟环境]{id=py-term-venv}（virtual environment）为每个项目准备一个**独立的第三方包目录**，一次解决两个问题：

| 问题 | 没有虚拟环境 | 使用虚拟环境 |
| --- | --- | --- |
| 依赖隔离 | 所有项目共用一套包，版本互相覆盖 | 每个项目一个 `.venv`，互不影响 |
| 环境可复现 | 依赖只存在于你自己的电脑上 | 依赖声明在 `pyproject.toml`，锁文件记录精确版本，任何人都能一键还原 |

## uv 是什么

[uv](https://docs.astral.sh/uv/) 是 Astral 团队用 Rust 编写的 Python 项目管理工具。它把过去需要 `pip`、`venv`、`pyenv`、`pip-tools` 多个工具配合完成的工作合并成一个命令行程序，安装依赖的速度通常比 pip 快一个数量级。

本节的“代码示例”区给出了 macOS / Linux 与 Windows 两种安装方式。安装完成后重新打开:term[终端]{id=py-term-terminal}，执行 `uv --version` 能看到版本号即表示安装成功。

### 从零创建一个项目

```bash
uv init order-report
cd order-report
uv add requests pandas
uv run main.py
```

第一次执行 `uv add` 时，uv 会自动创建虚拟环境、解析依赖版本并生成锁文件。完成后项目目录如下：

```text
order-report/
├── .gitignore        # 已默认忽略 .venv
├── .python-version   # 项目使用的 Python 版本
├── .venv/            # 虚拟环境（自动创建，不要提交到 Git）
├── README.md
├── main.py
├── pyproject.toml    # 项目元信息与依赖声明
└── uv.lock           # 锁定的精确版本与哈希（需要提交到 Git）
```

### pyproject.toml 与 uv.lock 的分工

`pyproject.toml` 是写给人看的依赖声明，记录“需要哪些包、允许什么版本范围”：

```toml
[project]
name = "order-report"
version = "0.1.0"
requires-python = ">=3.13"
dependencies = [
    # uv add 会以安装时解析到的版本作为下限
    "pandas>=2.2",
    "requests>=2.32",
]
```

`uv.lock` 是写给机器看的锁文件，记录依赖树中**每一个包**（包括间接依赖）的精确版本和文件哈希。两者分工如下：

| 文件 | 内容 | 谁来修改 | 是否提交 |
| --- | --- | --- | --- |
| `pyproject.toml` | 直接依赖及版本范围 | 开发者（或 `uv add` / `uv remove`） | 是 |
| `uv.lock` | 全部依赖的精确版本与哈希 | 只由 uv 自动生成 | 是 |
| `.venv/` | 实际安装好的包 | 只由 uv 自动生成 | 否 |

用 `uv sync --locked` 在锁文件过期时停止，随后用 `uv run --locked python main.py` 运行。锁文件约束依赖版本，平台和 Python 版本也应记录，不保证不同机器上逐字节相同。

:::tip{title="不用逐个激活虚拟环境"}
`uv run <命令>` 会先确认 `.venv` 与锁文件一致，再在虚拟环境中执行命令。日常开发直接用 `uv run python main.py`、`uv run pytest` 即可，不需要记住不同系统下的激活命令。
:::

## 日常命令速查

| 场景 | 命令 |
| --- | --- |
| 安装指定版本的 Python | `uv python install 3.13` |
| 添加运行时依赖 | `uv add httpx` |
| 添加只在开发时使用的依赖 | `uv add --dev pytest` |
| 移除依赖 | `uv remove httpx` |
| 按锁文件还原环境 | `uv sync` |
| 升级某一个依赖 | `uv lock --upgrade-package pandas` 后执行 `uv sync` |
| 在项目环境中运行命令 | `uv run python -m pytest` |

## 不用 uv 时：标准库 venv

uv 并不是唯一选择。Python 自带的 `venv` 模块同样可以创建虚拟环境，只是依赖的记录与锁定需要自己处理：

```bash
python3 -m venv .venv
source .venv/bin/activate          # Windows PowerShell：.venv\Scripts\Activate.ps1
python -m pip install requests pandas
python -m pip freeze > requirements.txt
deactivate
```

`pip freeze` 会把当前环境中所有包的精确版本写进 `requirements.txt`，别人通过 `pip install -r requirements.txt` 还原环境。它能用，但没有区分直接依赖与间接依赖，也不记录文件哈希，这正是 `pyproject.toml` + 锁文件方案要解决的问题。

:::deep-dive{title="虚拟环境是怎么生效的"}
虚拟环境并不会复制一整套 Python。`.venv` 目录里主要有三样东西：

1. `pyvenv.cfg`：记录创建它的基础:term[解释器]{id=py-term-interpreter}所在位置（`home = ...`）。
2. `bin/python`（Windows 下为 `Scripts\python.exe`）：指向基础解释器的链接或启动器。
3. `lib/pythonX.Y/site-packages`（Windows 下为 `Lib\site-packages`）：这个环境私有的第三方包目录。

Python 启动时，如果在解释器所在目录或其上一级目录找到 `pyvenv.cfg`，就会把 `sys.prefix` 设为虚拟环境目录，并且只把环境内的 `site-packages` 加入模块搜索路径 `sys.path`。

所谓“激活”（`source .venv/bin/activate`）只是把 `.venv/bin` 放到 `PATH` 环境变量的最前面，让终端里输入的 `python` 优先找到虚拟环境的解释器。因此不激活、直接执行 `.venv/bin/python main.py` 或 `uv run main.py`，效果完全一样。

代码示例区的 `check_env.py` 打印的 `sys.prefix != sys.base_prefix`，就是利用这一机制判断当前是否运行在虚拟环境中。
:::

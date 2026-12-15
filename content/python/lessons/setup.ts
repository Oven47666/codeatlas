import { code, type ILesson } from '@/types';

export const setupLessons: ILesson[] = [
  {
    id: 'py-uv-venv',
    slug: 'uv-venv',
    subjectId: 'python',
    moduleId: 'py-mod-setup',
    order: 1,
    title: '用 uv 管理 Python 版本与虚拟环境',
    summary: '认识虚拟环境的作用，用 uv 一条命令完成解释器安装、项目初始化与依赖锁定。',
    keyTakeaway:
      '每个项目一个独立的虚拟环境，依赖写进 pyproject.toml 并由 uv.lock 锁定精确版本，永远不要往系统 Python 里直接 pip install。',
    difficulty: 'beginner',
    estimatedMinutes: 25,
    priority: 'core',
    tags: ['uv', 'venv', '虚拟环境', 'pyproject.toml', '依赖管理'],
    prerequisites: [],
    contentStatus: 'published',
    contentPath: 'python/articles/py-uv-venv.md',
    codeSnippets: [
      {
        id: 'py-uv-install',
        title: '安装 uv',
        description: 'uv 是单个可执行文件，安装脚本只会把它放进用户目录，不会改动系统自带的 Python。',
        layout: 'tabs',
        variants: [
          {
            id: 'unix',
            label: 'macOS / Linux',
            kind: 'dialect',
            language: 'bash',
            code: code`
              # 官方安装脚本，安装到 ~/.local/bin
              curl -LsSf https://astral.sh/uv/install.sh | sh

              # 重新打开终端后确认安装成功
              uv --version
            `,
          },
          {
            id: 'windows',
            label: 'Windows',
            kind: 'dialect',
            language: 'powershell',
            code: code`
              # 在 PowerShell 中执行官方安装脚本
              powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"

              # 重新打开终端后确认安装成功
              uv --version
            `,
          },
        ],
        tags: ['uv', '安装'],
      },
      {
        id: 'py-uv-project',
        title: '从零创建一个项目',
        description: '四条命令完成项目初始化、依赖安装与运行，全程不需要手动激活虚拟环境。',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: '项目工作流',
            kind: 'neutral',
            language: 'bash',
            highlightLines: [6, 9],
            code: code`
              # 1. 新建项目：生成 pyproject.toml、.python-version 与示例 main.py
              uv init order-report
              cd order-report

              # 2. 添加依赖：自动创建 .venv、解析版本并写入 uv.lock
              uv add requests pandas

              # 3. 在项目的虚拟环境中运行脚本
              uv run main.py

              # 4. 新同事克隆仓库后，一条命令还原完全相同的环境
              uv sync
            `,
            explanation:
              'uv add 会同时修改 pyproject.toml（声明依赖范围）和 uv.lock（记录精确版本与哈希）；uv run 每次运行前都会确认环境与锁文件一致。',
          },
        ],
        tags: ['uv', '项目初始化'],
      },
      {
        id: 'py-uv-isolation',
        title: '全局安装与项目隔离',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '全局安装',
            kind: 'bad',
            language: 'bash',
            code: code`
              # 所有项目共用同一个 Python 的 site-packages
              pip install pandas==1.5.3

              # 另一个项目需要 pandas 2.x，再装一次就覆盖了上面的版本
              pip install pandas==2.2.3

              # 依赖只存在于这台电脑上，换台机器没人知道该装什么
            `,
            explanation: '后装的版本覆盖先装的版本，旧项目随时可能因为依赖变化而无法运行，而且环境无法复现。',
          },
          {
            id: 'good',
            label: '每个项目独立环境',
            kind: 'good',
            language: 'bash',
            code: code`
              # 每个项目有自己的 .venv，版本互不干扰
              cd project-a && uv add "pandas==1.5.3"
              cd ../project-b && uv add "pandas>=2.2"

              # 依赖声明在 pyproject.toml，精确版本锁定在 uv.lock
              # 两个文件都提交到 Git，.venv 目录不提交
            `,
            explanation: '两个项目各自锁定自己需要的版本，任何人拿到仓库后执行 uv sync 都能得到完全一致的环境。',
          },
        ],
        tags: ['虚拟环境', '最佳实践'],
      },
      {
        id: 'py-venv-check',
        title: '确认当前是否运行在虚拟环境中',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'check_env.py',
            kind: 'neutral',
            language: 'python',
            filename: 'check_env.py',
            code: code`
              import sys

              # 虚拟环境中 sys.prefix 指向 .venv，sys.base_prefix 指向创建它的基础解释器
              print(sys.prefix)
              print(sys.prefix != sys.base_prefix)
            `,
            explanation: '第一行输出的路径取决于你的项目位置；第二行为 True 说明当前解释器来自虚拟环境。',
            preset: {
              status: 'success',
              stdout: '/home/dev/order-report/.venv\nTrue\n',
            },
          },
        ],
        tags: ['sys.prefix', '排查'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-venv', focus: '完整观看，重点看激活前后 which python 的变化' },
    ],
    references: [
      { resourceId: 'res-uv-docs', focus: 'Getting started 与 Concepts › Projects 两部分' },
      { resourceId: 'res-py-docs-zh', focus: '教程第 12 章「虚拟环境和包」' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '往系统 Python 里直接 pip install',
        description:
          'macOS 与多数 Linux 发行版的系统工具依赖系统自带的 Python，往里面装包可能破坏系统组件；较新的发行版会直接报 externally-managed-environment 错误并拒绝安装。',
        fix: '始终在项目虚拟环境中安装依赖：用 uv add，或激活 .venv 之后再执行 pip install。',
      },
      {
        title: '把 .venv 提交进 Git',
        description: '虚拟环境里有平台相关的二进制文件和绝对路径，换一台电脑或换操作系统就无法使用，还会让仓库体积暴涨。',
        fix: '把 .venv/ 写进 .gitignore（uv init 生成的 .gitignore 已包含），只提交 pyproject.toml 与 uv.lock。',
      },
      {
        title: '编辑器用错了解释器',
        description: '终端里已经装好了包，编辑器运行时却报 ModuleNotFoundError，原因是编辑器仍在使用全局解释器。',
        fix: '用 uv run 执行脚本；在 VS Code 中通过命令面板的「Python: Select Interpreter」选择项目下的 .venv。',
      },
    ],
    checklist: [
      { id: 'explain-venv', text: '能说出虚拟环境解决的两个问题：依赖隔离与环境可复现' },
      { id: 'uv-workflow', text: '能用 uv init、uv add、uv run 从零搭建一个可运行的项目' },
      { id: 'what-to-commit', text: '知道 pyproject.toml 与 uv.lock 需要提交，.venv 不能提交' },
    ],
  },
  {
    id: 'py-first-script',
    slug: 'first-script',
    subjectId: 'python',
    moduleId: 'py-mod-setup',
    order: 2,
    title: '运行脚本、交互式解释器与调试',
    summary: '区分交互式解释器（REPL）与脚本文件，学会在终端运行脚本、读懂报错信息（Traceback），并用断点暂停程序查看变量。',
    keyTakeaway:
      'REPL 用来试验一两行代码，正式逻辑写进 .py 文件；遇到报错先读 Traceback 的最后一行（异常类型与原因），再顺着最下面的行号回到出错的代码。',
    difficulty: 'beginner',
    estimatedMinutes: 25,
    priority: 'core',
    tags: ['REPL', '脚本', 'Traceback', '调试', 'breakpoint'],
    prerequisites: ['py-uv-venv'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-repl-vs-script',
        title: '同一段代码在 REPL 与脚本中的区别',
        layout: 'tabs',
        variants: [
          {
            id: 'repl',
            label: '交互式解释器',
            kind: 'neutral',
            language: 'shellsession',
            code: code`
              $ uv run python
              >>> name = "Ada"
              >>> name.upper()
              'ADA'
              >>> 1 + 2
              3
              >>> exit()
            `,
            explanation: 'REPL 会自动显示每个表达式的值（字符串带引号显示），适合查看函数返回什么、验证一个想法。',
          },
          {
            id: 'script',
            label: 'hello.py',
            kind: 'neutral',
            language: 'python',
            filename: 'hello.py',
            code: code`
              name = "Ada"
              name.upper()          # 脚本中表达式的值不会被显示
              print(name.upper())   # 想看到结果必须 print
              print(1 + 2)
            `,
            highlightLines: [2, 3],
            explanation: '用 uv run hello.py 运行。第 2 行计算出了结果但没有任何输出，这是从 REPL 转到脚本时最常见的困惑。',
            preset: { status: 'success', stdout: 'ADA\n3\n' },
          },
        ],
        tags: ['REPL', '脚本'],
      },
      {
        id: 'py-read-traceback',
        title: '读懂 Traceback：从最后一行往上看',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'report.py',
            kind: 'neutral',
            language: 'python',
            filename: 'report.py',
            code: code`
              def average(values):
                  return sum(values) / len(values)

              def report(scores):
                  print(f"平均分：{average(scores):.1f}")

              report([])
            `,
            explanation:
              '最后一行说明异常类型是 ZeroDivisionError（除以零）；它上面按调用顺序列出了经过的每一层函数，最下面的 File 行（第 2 行）就是真正出错的位置：空列表的长度为 0。',
            preset: {
              status: 'error',
              stderr: code`
                Traceback (most recent call last):
                  File "report.py", line 7, in <module>
                    report([])
                    ~~~~~~^^^^
                  File "report.py", line 5, in report
                    print(f"平均分：{average(scores):.1f}")
                                     ~~~~~~~^^^^^^^^
                  File "report.py", line 2, in average
                    return sum(values) / len(values)
                           ~~~~~~~~~~~~^~~~~~~~~~~~~
                ZeroDivisionError: division by zero
              `,
            },
          },
        ],
        tags: ['Traceback', '异常'],
      },
      {
        id: 'py-breakpoint',
        title: '用 breakpoint() 暂停程序',
        description: '在编辑器里点击行号左侧设置断点效果相同；没有图形界面时，breakpoint() 会进入命令行调试器 pdb。',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'discount.py',
            kind: 'neutral',
            language: 'python',
            filename: 'discount.py',
            code: code`
              def apply_discount(price, rate):
                  discounted = price * (1 - rate)
                  breakpoint()  # 运行到这里暂停，进入调试器
                  return round(discounted, 2)

              print(apply_discount(199, 0.15))

              # 暂停后常用的 pdb 命令：
              #   p discounted   打印变量的值
              #   n              执行下一行
              #   c              继续运行到下一个断点或程序结束
              #   q              退出调试
            `,
            highlightLines: [3],
          },
        ],
        tags: ['调试', 'pdb'],
      },
    ],
    videos: [
      { resourceId: 'res-cs50p', focus: 'Lecture 0：在终端中编写并运行第一个程序' },
      { resourceId: 'res-py-video-bro-full', focus: '开头的安装与第一个程序部分' },
      { resourceId: 'res-py-video-yupi-roadmap', focus: '开始系统学习前，先了解整体路线与各阶段目标' },
    ],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '教程第 2 章「使用 Python 解释器」与标准库 pdb 模块文档' },
      { resourceId: 'res-liaoxuefeng', focus: 'Python 教程中的「第一个 Python 程序」一节' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: 'REPL 里能看到结果，脚本里却没有输出',
        description: 'REPL 会自动显示表达式的值，脚本不会。把 REPL 中试验成功的代码原样粘贴进脚本，运行后什么也看不到。',
        fix: '在脚本中用 print() 输出需要查看的值，或者在调试器中查看变量。',
      },
      {
        title: '脚本与标准库或第三方库同名',
        description:
          '把文件命名为 random.py、json.py 或 pandas.py 后，import 会优先导入当前目录下的这个文件，结果报 AttributeError 或循环导入错误。',
        fix: '给脚本起一个不会与库重名的名字，改名后删除同目录下的 __pycache__ 文件夹。',
      },
    ],
    checklist: [
      { id: 'repl-vs-script', text: '能说出 REPL 与脚本文件各自适合的场景' },
      { id: 'read-traceback', text: '能从 Traceback 中找到异常类型和真正出错的代码行' },
      { id: 'use-breakpoint', text: '能设置断点暂停程序并查看变量的值' },
    ],
  },
];

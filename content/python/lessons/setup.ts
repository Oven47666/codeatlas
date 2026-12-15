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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: '每个项目像一间独立的厨房：A 项目要用 2.0 版的面粉，B 项目要用 3.0 版，各放各的柜子才不会拿错。虚拟环境就是这间厨房自己的柜子，uv 是替你建厨房、按清单采购并记账的管家。',
      definition: '虚拟环境是项目专属的 .venv 目录，里面有解释器入口和独立的包安装位置；uv 负责安装 Python、创建虚拟环境，把依赖写进 pyproject.toml，并把精确版本锁定在 uv.lock。',
    },
    keyTerms: ['py-term-terminal', 'py-term-interpreter', 'py-term-venv', 'py-term-dependency'],
    depthGuide: [
      { topic: 'uv init、uv add、uv run 三条命令', depth: 'master', note: '每个新项目都要用，必须能不看笔记敲出来' },
      { topic: '为什么不能往系统 Python 里直接 pip install', depth: 'master', note: '能说清“依赖冲突”和“换台电脑就跑不起来”两个后果' },
      { topic: 'pyproject.toml 与 uv.lock 的分工', depth: 'understand', note: '前者写“需要什么”，后者记“实际装了哪个版本”' },
      { topic: 'uv 的其他子命令与参数', depth: 'lookup', note: '用到时查本课的“日常命令速查”或 uv 官方文档' },
      { topic: '标准库 venv 的手动激活流程', depth: 'lookup', note: '只在不能安装 uv 的电脑上才需要' },
      { topic: '安装失败、路径报错时的排查', depth: 'delegate', note: '把完整报错贴给 AI 问原因；执行任何删除文件或修改系统设置的命令前，先弄懂它在做什么' },
    ],
    connections: {
      buildsOn: [],
      usedIn: [
        { scenario: '之后每一课的示例代码都在 uv 创建的项目里用 uv run 运行', lessonId: 'py-first-script' },
        { scenario: '用 uv add 安装 requests 调用网络接口', lessonId: 'py-requests-api' },
        { scenario: '用 uv add 安装 pandas 做数据清洗', lessonId: 'py-pandas-basics' },
        { scenario: '阶段综合实战：搭好以后一直用的练习工作区，并写一个环境体检脚本', caseId: 'py-case-project-workspace' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 25,
    priority: 'core',
    stability: 'evolving',
    lastVerifiedAt: '2026-12',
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
            lineNotes: [
              {
                line: 1,
                why: 'sys 模块保存着当前解释器自身的信息，下面用到的 prefix 与 base_prefix 都在里面。',
                ifRemoved: '第 4 行报 NameError: name \'sys\' is not defined。',
              },
              {
                line: 4,
                why: '打印当前解释器的“家目录”。在虚拟环境里运行时，显示的是项目下的 .venv 路径。',
                ifRemoved: '只剩一个 True 或 False，看不到用的到底是哪个环境，排查“装了包却导入失败”时少了最关键的线索。',
              },
              {
                line: 5,
                why: '虚拟环境中 prefix 指向 .venv，base_prefix 指向创建它的基础解释器，两者不同就说明正运行在虚拟环境里。',
                ifRemoved: '只能自己肉眼比对路径来判断是否在虚拟环境中，容易看错。',
              },
            ],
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
    caseIds: ['py-case-project-workspace'],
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
    aiGuidance: {
      specPrompt:
        '请给出使用 uv 初始化一个 Python 3.13 数据处理项目的完整终端命令与标准 .gitignore 配置：生产依赖包含 requests 与 pandas，开发依赖包含 pytest 与 ruff；说明团队成员克隆仓库后如何严格按锁文件还原一致环境。',
      commonAiTraps: [
        'AI 常把老旧的 pip install、conda、poetry 与 uv 命令混写在同一份脚本里，造成两套虚拟环境互相打架',
        'AI 常漏写 --dev（或 --group dev）把 pytest、ruff 塞进生产依赖，或教用户直接执行全局 python 而非 uv run',
      ],
      reviewChecklist: [
        '确认没有出现裸 pip install，统一通过 uv add / uv sync 管理依赖',
        '确认 .gitignore 已排除 .venv/ 与 .env，且保留 uv.lock 入库',
        '确认运行测试或脚本统一使用 uv run 前缀或已指向项目 .venv 解释器',
      ],
    },
    debugChallenge: {
      title: '找出这段 CI 部署命令为什么没能锁住线上依赖版本',
      language: 'bash',
      buggyCode: code`
        # 仓库中已提交 pyproject.toml 与 uv.lock
        python -m venv .venv
        pip install requests pandas
        python main.py
      `,
      hint: '创建了 .venv 却没激活，直接跑 pip install 装到哪儿去了？uv.lock 被用上了吗？',
      fixedCode: code`
        # 严格按仓库中的 uv.lock 锁死版本还原 .venv，并在该虚拟环境内执行脚本
        uv sync --frozen
        uv run python main.py
      `,
      explanation:
        '原脚本犯了两个典型错误：1) 创建 .venv 后未激活就直接调用全局 pip 与全局 python；2) 手工 pip install 未加版本号完全绕过了 uv.lock，随时会拉取刚发布的破坏性新版依赖。uv sync --frozen 能保证线上与本地字节级一致。',
    },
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
    // 教学设计：通俗解释 → 学前生词 → 学习深度 → 知识关联（见 HOW_TO_ADD_SUBJECT.md 第 10 节）
    plainIntro: {
      analogy: 'REPL 像计算器，按一下就出结果，适合随手试一试；脚本像写好的菜谱，可以反复照着做。程序出错时打印的 Traceback 像医院的检查报告：最后一行写着诊断结论，往上是一路检查的经过。',
      definition: '交互式解释器（REPL）逐行执行并自动显示表达式的值；脚本是保存在 .py 文件中的完整程序，结果必须用 print 输出。程序出错时 Python 打印 Traceback，最后一行是异常类型和原因，最后一个 File 行是出错位置；breakpoint() 可以让程序暂停，逐行查看变量。',
    },
    keyTerms: ['py-term-repl', 'py-term-traceback', 'py-term-breakpoint', 'py-term-terminal'],
    depthGuide: [
      { topic: '用 uv run 运行脚本、用 uv run python 打开 REPL', depth: 'master' },
      { topic: '从最后一行读 Traceback，找到出错的文件和行号', depth: 'master', note: '以后每天都要用，必须熟练' },
      { topic: '脚本里想看结果必须 print', depth: 'master' },
      { topic: '语法错误为什么一行都不会执行', depth: 'understand' },
      { topic: 'pdb 的全部命令', depth: 'lookup', note: '常用的 p、n、c、q 记住即可，其余用时查' },
      { topic: '解释一大段陌生的报错', depth: 'delegate', note: '先自己读最后一行，再把完整 Traceback 交给 AI，对照它的解释核实' },
    ],
    connections: {
      buildsOn: [{ lessonId: 'py-uv-venv', relation: '在 uv 创建的项目里，用 uv run 运行脚本和 REPL，才能用到项目中安装的包' }],
      usedIn: [
        { scenario: '从下一课起，每个示例都写成脚本运行', lessonId: 'py-variables-types' },
        { scenario: '读懂 Traceback 是处理异常的第一步', lessonId: 'py-exceptions' },
        { scenario: '脚本所在的目录排在导入搜索路径的最前面，这解释了脚本为什么不能和库同名', lessonId: 'py-modules-imports' },
        { scenario: '阶段综合实战：搭建练习工作区，并写一个环境体检脚本', caseId: 'py-case-project-workspace' },
      ],
    },
    difficulty: 'beginner',
    estimatedMinutes: 25,
    priority: 'core',
    stability: 'evergreen',
    lastVerifiedAt: '2026-12',
    tags: ['REPL', '脚本', 'Traceback', '调试', 'breakpoint'],
    prerequisites: ['py-uv-venv'],
    contentStatus: 'published',
    contentPath: 'python/articles/py-first-script.md',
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
            lineNotes: [
              {
                line: 1,
                why: '定义计算平均分的函数，values 是传进来的一组分数。',
                ifRemoved: '第 2 行失去所属的函数，运行前就报 IndentationError: unexpected indent。',
              },
              {
                line: 2,
                why: '总和除以个数。传入空列表时 len(values) 为 0，这里就是 Traceback 最后一个 File 行指向的真正出错位置。',
                ifRemoved: '函数没有了函数体，运行前就报 IndentationError：第 1 行的函数定义后面缺少缩进的代码块。',
              },
              {
                line: 4,
                why: '定义打印报表的函数。它调用了 average，所以 Traceback 会先列出它，再列出 average。',
                ifRemoved: '第 5 行被当成 average 的函数体（排在 return 之后，永远不会执行），第 7 行调用 report 时报 NameError: name \'report\' is not defined。',
              },
              {
                line: 5,
                why: '在 f-string 中调用 average 并保留一位小数。Traceback 中间那个 File 行指的就是这一行。',
                ifRemoved: 'report 没有了函数体，运行前就报 IndentationError。',
              },
              {
                line: 7,
                why: '用空列表调用 report，触发除以零。Traceback 从这一行开始记录调用经过。',
                ifRemoved: '两个函数只定义不调用，程序什么也不输出，也不会报错。',
              },
            ],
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
    caseIds: ['py-case-project-workspace'],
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
    aiGuidance: {
      specPrompt: '请帮我解释下面这段 Python 报错。我的运行方式是：在项目目录中执行 uv run report.py，Python 3.12 以上。请按三步回答：1) 最后一行的异常类型和原因是什么意思；2) 出错的是哪个文件的哪一行，它是被谁调用的；3) 给出最小的修改，并说明为什么这样改。不要重写整个文件，也不要引入新的第三方库。',
      commonAiTraps: [
        'AI 看到 ModuleNotFoundError 就建议 pip install，却忽略了真正原因：没有用 uv run 运行、包装在了别的环境里，或者脚本与库同名',
        'AI 常只修改报错的那一行（例如给除法加 if 判断），却没有追问空列表从哪里来、上游是否本就不该传入空数据',
      ],
      reviewChecklist: ['AI 的解释是否和 Traceback 最后一行的异常类型一致', '修改是否落在最后一个 File 行指出的位置，或明确解释了为什么要改调用方', '修改后是否用同样的命令重新运行并确认不再报错'],
    },
    debugChallenge: {
      title: '为什么这个从 REPL 搬到脚本里的计算，运行后什么也没打印',
      language: 'python',
      buggyCode: code`
        prices = [59.9, 128.0, 35.5]
        total = sum(prices)
        total
        round(total * 0.9, 2)
      `,
      hint: '同样的四行在 REPL 里会显示两个数字。REPL 比脚本多做了哪一步？',
      fixedCode: code`
        prices = [59.9, 128.0, 35.5]
        total = sum(prices)
        print(total)
        print(round(total * 0.9, 2))
      `,
      explanation:
        'REPL 的 P（Print）会自动显示每个表达式的值，脚本没有这一步：第 3、4 行算出了结果，却没有任何代码把它显示出来，于是运行后一片空白。从 REPL 转到脚本时，所有想看的值都要用 print() 输出。',
    },
    checklist: [
      { id: 'repl-vs-script', text: '能说出 REPL 与脚本文件各自适合的场景' },
      { id: 'read-traceback', text: '能从 Traceback 中找到异常类型和真正出错的代码行' },
      { id: 'use-breakpoint', text: '能设置断点暂停程序并查看变量的值' },
    ],
  },
];

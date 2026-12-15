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
    plainIntro: {
      analogy: 'REPL 像草稿纸，随手算一步立刻看到答案，用完就丢；.py 脚本像正式笔记，可以反复运行、保存和发给别人。Traceback 则是快递物流单，最后一行写着“在哪一站因为什么退件”。',
      definition: '交互式解释器（REPL）逐条执行表达式并自动显示结果，适合短小试错；脚本文件通过 uv run file.py 执行，必须显式 print 才输出。出错时从 Traceback 最后一行向上排查，复杂问题用 breakpoint() 暂停检查变量。',
    },
    keyTerms: ['py-term-terminal', 'py-term-interpreter', 'py-term-traceback', 'py-term-exception'],
    depthGuide: [
      { topic: '用 uv run script.py 运行脚本与在 REPL 里快速试错', depth: 'master', note: '分清何时写脚本、何时开 REPL，知道脚本里必须 print 才有输出' },
      { topic: '从最后一行倒着读懂 Traceback', depth: 'master', note: '先看异常类型和说明，再定位自己代码里的文件与行号' },
      { topic: '用编辑器断点或 breakpoint() 查看中间变量', depth: 'understand', note: '告别满屏临时 print，学会在关键行停下来看真实状态' },
      { topic: 'pdb 的全部单字母调试命令', depth: 'lookup', note: '先记住 p、n、c、q 四个，其余用到时在 pdb 里输入 help 查看' },
      { topic: '遇到看不懂的第三方库长 Traceback', depth: 'delegate', note: '先找到最靠下的你自己项目的文件行号，再把报错上下文发给 AI 分析原因' },
    ],
    connections: {
      buildsOn: [{ lessonId: 'py-uv-venv', relation: '上一课搭好了项目和虚拟环境，本课在同一个环境里用 uv run 真正跑起并调试脚本' }],
      usedIn: [
        { scenario: '在后续语法与数据结构课中，随时用 REPL 验证表达式行为', lessonId: 'py-variables-types' },
        { scenario: '读懂未捕获异常打印的调用栈，决定在哪里捕获异常', lessonId: 'py-exceptions' },
        { scenario: '阶段综合实战：在练习工作区编写并运行环境体检脚本', caseId: 'py-case-project-workspace' },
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
                endLine: 2,
                why: '定义求平均分的函数；当 values 为空列表时 len(values) 为 0，触发除零错误。',
                ifRemoved: '第 5 行调用 average 时报 NameError: name \'average\' is not defined。',
              },
              {
                line: 4,
                endLine: 5,
                why: '打印平均分的业务入口，它把列表转发给 average，成为调用栈的中间一环。',
                ifRemoved: '第 7 行调用 report 时报 NameError。',
              },
              {
                line: 7,
                why: '传入空列表 [] 故意复现报错，展示三层调用如何一步步记录进 Traceback。',
                ifRemoved: '只定义函数不调用，运行脚本什么都不会发生，也看不到 Traceback。',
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
      specPrompt:
        '请帮我排查这段 Python 脚本的运行报错（贴上完整 Traceback 与出错文件上下 15 行代码）：1) 先定位异常类型与最底层属于我项目的文件行号；2) 说明触发该错误的根因与输入边界条件；3) 给出最小可复现修复方案，并避免引入额外的全局 print 调试残留。',
      commonAiTraps: [
        '只把 Traceback 的第一行或最后一行发给 AI，AI 猜错调用路径并胡乱修改无关函数',
        'AI 常建议加大量 try/except Exception: pass 来“消除报错”，反而把真正的数据边界 Bug 藏了起来',
      ],
      reviewChecklist: [
        '先自己读 Traceback 最后一行异常名与最靠下的自家代码行号，再决定是否请 AI 协助',
        '确认排查完后已删除临时插入的 breakpoint() 与调试 print()',
        '确认当前脚本文件名没有与标准库或第三方库（如 json.py、requests.py）重名',
      ],
    },
    debugChallenge: {
      title: '找出这段脚本为什么“明明运行了却没有任何输出”，以及隐藏的除零报错风险',
      language: 'python',
      buggyCode: code`
        def calc_avg(scores):
            total = sum(scores)
            total / len(scores)

        result = calc_avg([80, 90, 100])
        result
      `,
      hint: '1) 脚本里裸写表达式会打印吗？2) 函数里算完 total / len(scores) 忘了写什么关键字？空列表怎么办？',
      fixedCode: code`
        def calc_avg(scores):
            if not scores:
                return 0.0
            return sum(scores) / len(scores)

        result = calc_avg([80, 90, 100])
        print(f"平均分：{result:.1f}")
      `,
      explanation:
        '在 .py 脚本中，裸写的表达式（第 3 行与第 6 行）不会像 REPL 那样自动回显；函数缺少 return 导致 result 恒为 None；此外增加空列表保护可以防止传入 [] 时触发 ZeroDivisionError。',
    },
    checklist: [
      { id: 'repl-vs-script', text: '能说出 REPL 与脚本文件各自适合的场景' },
      { id: 'read-traceback', text: '能从 Traceback 中找到异常类型和真正出错的代码行' },
      { id: 'use-breakpoint', text: '能设置断点暂停程序并查看变量的值' },
    ],
  },
];

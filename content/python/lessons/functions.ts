import { code, type ILesson } from '@/types';

export const functionsLessons: ILesson[] = [
  {
    id: 'py-functions',
    slug: 'functions',
    subjectId: 'python',
    moduleId: 'py-mod-functions',
    order: 1,
    title: '函数：定义、参数与返回值',
    summary: '用 def 把一段逻辑封装成函数：参数是输入，return 是输出，文档字符串说明函数做什么。',
    keyTakeaway:
      '一个函数只做一件事：输入通过参数传入，结果通过 return 返回，而不是读写全局变量或直接 print；没有 return 语句的函数返回 None。',
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    tags: ['函数', 'def', 'return', '文档字符串', 'None'],
    prerequisites: ['py-control-flow'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-func-return',
        title: '计算折后总价',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '在函数里 print',
            kind: 'bad',
            language: 'python',
            code: code`
              def total_price(prices):
                  print(sum(prices) * 0.9)

              result = total_price([100, 50])
              print(result)
            `,
            explanation: '函数只打印、不返回，调用方拿到的是 None，结果无法继续参与比较或计算。',
            preset: { status: 'success', stdout: '135.0\nNone\n' },
          },
          {
            id: 'good',
            label: 'return 结果',
            kind: 'good',
            language: 'python',
            code: code`
              def total_price(prices, discount=0.9):
                  """计算折后总价，保留两位小数。"""
                  return round(sum(prices) * discount, 2)

              result = total_price([100, 50])
              print(result, result > 100)
              print(total_price.__doc__)
            `,
            explanation: '把结果 return 给调用方，由调用方决定打印、保存还是继续计算；文档字符串可以通过 __doc__ 或 help() 查看。',
            preset: { status: 'success', stdout: '135.0 True\n计算折后总价，保留两位小数。\n' },
          },
        ],
        tags: ['return', 'docstring'],
      },
      {
        id: 'py-func-multi-return',
        title: '一次返回多个值',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'summarize.py',
            kind: 'neutral',
            language: 'python',
            filename: 'summarize.py',
            code: code`
              def summarize(scores):
                  """返回最低分、最高分与平均分。"""
                  return min(scores), max(scores), sum(scores) / len(scores)

              low, high, avg = summarize([72, 95, 88])
              print(low, high, round(avg, 1))
            `,
            explanation: 'return a, b, c 实际返回一个元组，调用处用解包一次拿到三个值。返回值超过三四个时，改用字典或 dataclass 更清楚。',
            preset: { status: 'success', stdout: '72 95 85.0\n' },
          },
        ],
        tags: ['元组', '解包'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-functions', focus: '完整观看' },
      { resourceId: 'res-py-video-heima-basics', focus: '函数的定义、参数与返回值章节' },
    ],
    references: [{ resourceId: 'res-py-docs-zh', focus: '教程 4.8 节「定义函数」' }],
    caseIds: [],
    pitfalls: [
      {
        title: '用 print 代替 return',
        description: '在函数内部 print 结果，看起来“能用”，但调用方拿不到值，函数也无法复用到写文件、生成报表等场景。',
        fix: '函数负责计算并 return，打印交给最外层的调用代码。',
      },
      {
        title: '在函数里读写全局变量',
        description: '函数的结果取决于全局变量当前的值，调用顺序一变结果就变，也很难单独测试。',
        fix: '把需要的数据作为参数传入，把新结果作为返回值传出。',
      },
    ],
    checklist: [
      { id: 'define-func', text: '能写出带参数、返回值与文档字符串的函数' },
      { id: 'return-vs-print', text: '能说明 return 与 print 的区别' },
      { id: 'multi-return', text: '能返回多个值并在调用处解包' },
    ],
  },
  {
    id: 'py-function-params',
    slug: 'function-params',
    subjectId: 'python',
    moduleId: 'py-mod-functions',
    order: 2,
    title: '参数进阶：默认值、关键字参数与 *args / **kwargs',
    summary: '位置参数、关键字参数、默认参数、可变参数 *args 与 **kwargs，以及仅限关键字参数：让函数接口灵活又不易误用。',
    keyTakeaway:
      '默认值在函数定义时只计算一次，不能用列表、字典等可变对象作默认值；布尔开关之类的参数放在 * 之后，强制调用方写出参数名。',
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    tags: ['参数', '默认参数', '关键字参数', '*args', '**kwargs'],
    prerequisites: ['py-functions'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-mutable-default',
        title: '可变对象作默认参数',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: 'tags=[]',
            kind: 'bad',
            language: 'python',
            code: code`
              def add_tag(tag, tags=[]):
                  tags.append(tag)
                  return tags

              print(add_tag("新品"))
              print(add_tag("促销"))
            `,
            explanation: '默认列表只在 def 执行时创建一次，之后每次调用都在往同一个列表里追加，第二次调用带出了上一次的“新品”。',
            preset: { status: 'success', stdout: "['新品']\n['新品', '促销']\n" },
          },
          {
            id: 'good',
            label: 'tags=None',
            kind: 'good',
            language: 'python',
            code: code`
              def add_tag(tag, tags=None):
                  if tags is None:
                      tags = []
                  tags.append(tag)
                  return tags

              print(add_tag("新品"))
              print(add_tag("促销"))
            `,
            explanation: '用 None 作为“没有传值”的标记，在函数体内每次创建新列表。',
            preset: { status: 'success', stdout: "['新品']\n['促销']\n" },
          },
        ],
        tags: ['默认参数', 'None'],
      },
      {
        id: 'py-args-kwargs',
        title: '收集任意数量的参数',
        layout: 'single',
        variants: [
          {
            id: 'main',
            label: 'log.py',
            kind: 'neutral',
            language: 'python',
            filename: 'log.py',
            code: code`
              def log(message, *values, level="INFO", **context):
                  parts = [f"[{level}]", message, *map(str, values)]
                  parts += [f"{key}={value}" for key, value in context.items()]
                  print(" ".join(parts))

              log("订单创建", "A1024", 59.9, user="ada", city="上海")
              log("库存不足", level="WARN", sku="K-01")
            `,
            highlightLines: [1],
            explanation:
              '*values 把多余的位置参数收集为元组，**context 把多余的关键字参数收集为字典；写在 *values 之后的 level 只能通过 level= 传入。',
            preset: { status: 'success', stdout: '[INFO] 订单创建 A1024 59.9 user=ada city=上海\n[WARN] 库存不足 sku=K-01\n' },
          },
        ],
        tags: ['*args', '**kwargs', '仅限关键字参数'],
      },
    ],
    videos: [{ resourceId: 'res-py-video-corey-functions', focus: '默认参数与 *args、**kwargs 部分' }],
    references: [
      { resourceId: 'res-py-docs-zh', focus: '教程 4.9 节「函数定义详解」' },
      { resourceId: 'res-realpython', focus: '在站内搜索 Python args and kwargs 专题' },
    ],
    caseIds: [],
    pitfalls: [
      {
        title: '用可变对象作默认参数',
        description: 'def f(items=[]) 中的列表在多次调用之间共享，数据会悄悄累积，是 Python 最经典的陷阱之一。',
        fix: '默认值写成 None，在函数体内判断 if items is None: items = []。',
      },
      {
        title: '调用时位置参数顺序传错',
        description: 'send_mail("报表已生成", "ops@example.com") 把标题和收件人传反了，函数不会报错，邮件却发错了地方。',
        fix: '参数较多或类型相同时用关键字参数调用；在定义处用 * 把容易混淆的参数设为仅限关键字参数。',
      },
    ],
    checklist: [
      { id: 'mutable-default', text: '能解释可变默认参数的问题并写出 None 哨兵写法' },
      { id: 'args-kwargs', text: '能说出 *args 与 **kwargs 分别收集成什么类型' },
      { id: 'keyword-only', text: '能用 * 定义仅限关键字参数' },
    ],
  },
  {
    id: 'py-modules-imports',
    slug: 'modules-imports',
    subjectId: 'python',
    moduleId: 'py-mod-functions',
    order: 3,
    title: '模块、包与导入',
    summary: '一个 .py 文件就是一个模块，带 __init__.py 的目录是包；理解 import 的几种写法，用 if __name__ == "__main__" 区分被导入与直接运行。',
    keyTakeaway:
      '模块在第一次被导入时执行一次顶层代码；可复用的函数放进模块，只在直接运行时才执行的代码放进 if __name__ == "__main__": 块。',
    difficulty: 'beginner',
    estimatedMinutes: 35,
    priority: 'core',
    tags: ['import', '模块', '包', '__name__', '标准库'],
    prerequisites: ['py-functions'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-module-main-guard',
        title: '把工具函数拆进独立模块',
        layout: 'tabs',
        variants: [
          {
            id: 'pricing',
            label: 'pricing.py',
            kind: 'neutral',
            language: 'python',
            filename: 'pricing.py',
            code: code`
              """价格计算相关的工具函数。"""

              TAX_RATE = 0.06


              def with_tax(amount):
                  return round(amount * (1 + TAX_RATE), 2)


              if __name__ == "__main__":
                  # 只有直接运行 python pricing.py 时才执行，被导入时跳过
                  print("自测：", with_tax(100))
            `,
            highlightLines: [10],
            preset: { status: 'success', stdout: '自测： 106.0\n' },
          },
          {
            id: 'main',
            label: 'main.py',
            kind: 'neutral',
            language: 'python',
            filename: 'main.py',
            code: code`
              import pricing
              from pricing import TAX_RATE, with_tax

              print(with_tax(200), TAX_RATE)
              print(pricing.__name__)
            `,
            explanation: '导入 pricing 时 __name__ 的值是模块名 "pricing"，所以自测代码不会执行；直接运行 pricing.py 时 __name__ 才是 "__main__"。',
            preset: { status: 'success', stdout: '212.0 0.06\npricing\n' },
          },
          {
            id: 'layout',
            label: '包的目录结构',
            kind: 'neutral',
            language: 'text',
            code: code`
              order-tool/
              ├── pyproject.toml
              └── src/
                  └── order_tool/
                      ├── __init__.py      # 标记这是一个包，可以为空
                      ├── pricing.py
                      └── cli.py           # from order_tool.pricing import with_tax
            `,
            explanation: 'uv init --package 会生成这种 src 布局：包目录名用下划线，项目名可以用连字符。',
          },
        ],
        tags: ['__name__', '包'],
      },
      {
        id: 'py-import-star',
        title: '通配导入覆盖了内置函数',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: 'from os import *',
            kind: 'bad',
            language: 'python',
            filename: 'save.py',
            code: code`
              from os import *

              with open("notes.txt", "w") as f:
                  f.write("hello")
            `,
            explanation: 'os 模块里也有一个 open 函数（底层的文件描述符接口），通配导入用它覆盖了内置的 open，参数含义完全不同。',
            preset: {
              status: 'error',
              stderr: code`
                Traceback (most recent call last):
                  File "save.py", line 3, in <module>
                    with open("notes.txt", "w") as f:
                         ~~~~^^^^^^^^^^^^^^^^^^
                TypeError: 'str' object cannot be interpreted as an integer
              `,
            },
          },
          {
            id: 'good',
            label: 'import os',
            kind: 'good',
            language: 'python',
            filename: 'save.py',
            code: code`
              import os

              with open("notes.txt", "w", encoding="utf-8") as f:
                  f.write("hello")
              print(os.path.exists("notes.txt"))
            `,
            explanation: '保留模块命名空间：os.open 与内置 open 互不干扰，读代码的人也能一眼看出名字来自哪里。',
            preset: { status: 'success', stdout: 'True\n' },
          },
        ],
        tags: ['import', '命名空间'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-modules', focus: '完整观看' },
      { resourceId: 'res-py-video-corey-name-main', focus: '完整观看' },
    ],
    references: [{ resourceId: 'res-py-docs-zh', focus: '教程第 6 章「模块」' }],
    caseIds: [],
    pitfalls: [
      {
        title: '通配导入覆盖同名函数',
        description: 'from 模块 import * 会把模块里的公开名字全部倒进当前命名空间，静默覆盖内置函数或之前导入的同名对象。',
        fix: '使用 import 模块 或 from 模块 import 具体名字；代码检查工具 ruff 的 F403 规则会提示通配导入。',
      },
      {
        title: '循环导入',
        description: 'a.py 导入 b.py，b.py 又在顶层导入 a.py，运行时报 ImportError: cannot import name ... (most likely due to a circular import)。',
        fix: '把两边都依赖的代码提取到第三个模块；或者把其中一处导入移到用到它的函数内部。',
      },
    ],
    checklist: [
      { id: 'import-forms', text: '能区分 import x、from x import y 与 import x as z 的用法' },
      { id: 'main-guard', text: '能说明 if __name__ == "__main__" 的作用' },
      { id: 'package-layout', text: '能把一个脚本拆分为包含多个模块的包' },
    ],
  },
  {
    id: 'py-scope-closure',
    slug: 'scope-closure',
    subjectId: 'python',
    moduleId: 'py-mod-functions',
    order: 4,
    title: '作用域与闭包',
    summary: 'Python 按 LEGB 顺序查找名字；内层函数可以记住外层函数的变量形成闭包，这是装饰器与回调函数的基础。',
    keyTakeaway:
      '在函数内给一个名字赋值，它就成了局部变量；修改外层函数的变量用 nonlocal，修改模块级变量用 global（应尽量避免）。闭包让函数携带自己的状态。',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    priority: 'advanced',
    tags: ['作用域', 'LEGB', '闭包', 'nonlocal', 'global'],
    prerequisites: ['py-function-params'],
    contentStatus: 'planned',
    codeSnippets: [
      {
        id: 'py-closure-counter',
        title: '在函数里修改外层变量',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '直接 +=',
            kind: 'bad',
            language: 'python',
            filename: 'counter.py',
            code: code`
              count = 0

              def increase():
                  count += 1
                  return count

              increase()
            `,
            explanation: '函数体内出现了对 count 的赋值，Python 在编译时就把它判定为局部变量；执行 += 时局部的 count 还没有值。',
            preset: {
              status: 'error',
              stderr: code`
                Traceback (most recent call last):
                  File "counter.py", line 7, in <module>
                    increase()
                    ~~~~~~~~^^
                  File "counter.py", line 4, in increase
                    count += 1
                    ^^^^^
                UnboundLocalError: cannot access local variable 'count' where it is not associated with a value
              `,
            },
          },
          {
            id: 'good',
            label: '闭包 + nonlocal',
            kind: 'good',
            language: 'python',
            filename: 'counter.py',
            code: code`
              def make_counter():
                  count = 0

                  def increase():
                      nonlocal count
                      count += 1
                      return count

                  return increase

              counter = make_counter()
              print(counter(), counter(), counter())
              print(make_counter()())
            `,
            explanation: '每次调用 make_counter 都会创建一个新的 count，被返回的 increase 记住了它；不同计数器之间互不影响。',
            preset: { status: 'success', stdout: '1 2 3\n1\n' },
          },
        ],
        tags: ['nonlocal', 'UnboundLocalError'],
      },
      {
        id: 'py-closure-late-binding',
        title: '循环中创建的闭包',
        layout: 'split',
        variants: [
          {
            id: 'bad',
            label: '直接引用循环变量',
            kind: 'bad',
            language: 'python',
            code: code`
              multipliers = [lambda x: x * i for i in range(3)]
              print([m(10) for m in multipliers])
            `,
            explanation: '闭包记住的是变量 i 本身而不是创建时的值，调用时循环早已结束，三个函数看到的 i 都是 2。',
            preset: { status: 'success', stdout: '[20, 20, 20]\n' },
          },
          {
            id: 'good',
            label: '用默认参数固定当前值',
            kind: 'good',
            language: 'python',
            code: code`
              multipliers = [lambda x, i=i: x * i for i in range(3)]
              print([m(10) for m in multipliers])
            `,
            explanation: '默认参数在函数创建时求值，每个 lambda 都保存了当时的 i；也可以用 functools.partial 达到同样效果。',
            preset: { status: 'success', stdout: '[0, 10, 20]\n' },
          },
        ],
        tags: ['闭包', '延迟绑定'],
      },
    ],
    videos: [
      { resourceId: 'res-py-video-corey-scope', focus: '完整观看' },
      { resourceId: 'res-py-video-corey-closures', focus: '完整观看' },
    ],
    references: [{ resourceId: 'res-py-docs-zh', focus: '教程 9.2 节「Python 作用域和命名空间」' }],
    caseIds: [],
    pitfalls: [
      {
        title: '函数内修改外部变量报 UnboundLocalError',
        description: '只要函数体里出现对某个名字的赋值（包括 +=），这个名字在整个函数内都被当作局部变量。',
        fix: '优先把值作为参数传入、作为返回值传出；确实需要修改外层函数的变量时使用 nonlocal。',
      },
      {
        title: '循环里创建的回调都拿到最后一个值',
        description: '在循环中定义的 lambda 或内部函数引用了循环变量，等到真正调用时，它们看到的都是循环结束时的值。',
        fix: '用默认参数 i=i 在创建时固定当前值，或者用 functools.partial 绑定参数。',
      },
    ],
    checklist: [
      { id: 'legb', text: '能说出 LEGB 名字查找顺序' },
      { id: 'nonlocal', text: '能用 nonlocal 在闭包中修改外层变量' },
      { id: 'late-binding', text: '能解释循环中创建的闭包为什么拿到同一个值' },
    ],
  },
];

# 接入新学科

CodeAtlas 的引擎与内容完全解耦：**一个学科就是 `content/` 下的一个目录**。网站启动时扫描 `content/*/index.ts` 并自动注册，新学科会同时出现在导航、搜索、路线页、三个聚合页和学习记录页中，整个过程不需要修改任何页面组件。

本文先用 3 分钟把第 3 个学科 Git 接入网站，再说明怎样把模板示例替换成真实课程。

## 1. 3 分钟接入：以 Git 为例

### 第 1 步：生成学科目录（约 5 秒）

```bash
npm run new:subject -- --id git --name Git --icon GitBranch --language bash
```

脚手架从 `content/_template-subject/` 复制出 `content/git/`，改写全部 ID，并立即与 Python、SQL 一起做完整的内容校验：

```text
✔ 已生成 学科 Git（ID git，前缀 git-，图标 GitBranch，默认语言 bash，排序 3）
  content/git/articles/git-page-anatomy.md
  content/git/cases.ts
  content/git/cheatsheets.ts
  content/git/index.ts
  content/git/lessons/deep.ts
  content/git/lessons/start.ts
  content/git/resources.ts
  content/git/subject.ts

校验通过：0 个错误。 新学科有 1 个提醒：
  ⚠ 警告  content/git/index.ts  模板示例文本
          还有 11 处带“【模板】”标记的模板示例文本（含正文），全部替换为真实内容后再发布
```

这条提醒是预期的：它提示你学科里还有模板示例，替换完之前不要发布（见第 5 节）。

### 第 2 步：打开网站（约 10 秒）

```bash
npm run dev
```

打开 <http://localhost:5173/#/learn/git>。如果开发服务器本来就在运行，不需要重启：Vite 会发现新目录并自动刷新页面。

### 第 3 步：确认 Git 已经出现在各处（约 2 分钟）

| 位置 | 看到什么 |
| --- | --- |
| 顶栏学科导航、首页学科卡片 | Git 与它的图标 |
| 左侧知识目录 | Git → 模块 → 知识点 → 页内标题锚点，带完成状态与耗时 |
| 学科路线页 `#/learn/git` | 卡片视图与表格视图；最小要求路线 2 个知识点，全知识路线 3 个 |
| 知识页 `#/learn/git/page-anatomy` | 完整的知识页：正文、提示框、DeepDive、对比代码、模拟运行、视频卡片、案例、自检清单、笔记 |
| `Ctrl/Cmd + K` 搜索 | 搜“防幻觉”能找到 Git 的知识点、代码示例、案例与资料 |
| 速查表、实战项目、资源中心 | 学科筛选中多了 Git |
| 学习记录页 | Git 两条路线各自的进度条 |

整个过程只新增了 `content/git/` 一个目录，`src/` 下没有任何改动。

> 以上流程已在本项目中实际跑通：脚手架耗时约 2.5 秒；生成后 `npm run build` 通过（只有上面那条模板提醒）；构建产物中 Git 单独打包为 `content-git-*.js`，页面加载时没有任何外部网络请求。

### 为什么不需要改页面代码

| 环节 | 机制 |
| --- | --- |
| 注册 | `src/adapters/content/vite-content-source.ts` 用 `import.meta.glob('/content/*/index.ts')` 扫描目录，以 `_` 开头的目录跳过 |
| 校验 | `npm run validate` 用同样的规则扫描 `content/`，`npm run build` 会先执行它 |
| 页面 | 导航、路线页、知识页、搜索与聚合页都从内容目录（`ICatalogIndex`）派生，没有任何写死的学科 ID |
| 打包 | `vite.config.ts` 按目录名把每个学科拆成独立的 `content-<目录名>` chunk |

## 2. 脚手架参数

```bash
npm run new:subject -- --id <学科 ID> --name <名称> [选项]
```

| 参数 | 说明 | 默认值 |
| --- | --- | --- |
| `--id` | 学科 ID，同时是目录名与网址片段，只能用小写字母、数字和单个连字符 | 必填 |
| `--name` | 显示名称 | 必填 |
| `--prefix` | 实体 ID 前缀，生成 `<前缀>-mod-start`、`res-<前缀>-zod-docs` 这样的 ID；学科 ID 较长时用缩写，例如 `--id javascript --prefix js` | 与 `--id` 相同 |
| `--icon` | 学科图标，必须已在 `src/components/ui/subject-icons.ts` 中注册 | `BookOpen` |
| `--language` | 学科默认代码语言，取值见 `src/types/common.ts` 中的 `CODE_LANGUAGES` | `text` |
| `--order` | 导航排序 | 排在现有学科之后 |
| `--description` | 学科简介 | 保留模板说明，稍后在 `subject.ts` 中改写 |
| `--dry-run` | 只列出将要生成的文件，不写入磁盘 | |
| `--help` | 显示用法与可用的图标 | |

已注册的图标：`BookOpen`、`Braces`、`Brain`、`ChartLine`、`Cloud`、`Code`、`Cpu`、`Database`、`FileCode`、`GitBranch`、`Globe`、`Layers`、`Network`、`Server`、`Shield`、`Smartphone`、`SquareTerminal`、`Table2`、`Terminal`、`Workflow`。

脚手架会先检查再动手，任何一项不合格都不会写入文件：

- 现有内容必须先通过校验，否则无法判断新学科是否引入了问题；
- 学科 ID 与目录不能已经存在，ID 前缀不能已被其他学科使用（包括 `res-<前缀>-` 形式的资料 ID）；
- 图标必须已注册，代码语言必须在支持列表中。

生成之后，脚手架会连同现有内容做一次完整校验；如果出现任何错误，会删除刚生成的目录，不留下半成品。

## 3. 生成的目录

```text
content/git/
├── index.ts              内容包入口：export default defineSubjectPackage({...})
├── subject.ts            学科元信息与模块（阶段）
├── lessons/
│   ├── start.ts          入门模块（track: 'mvp'）的知识点
│   └── deep.ts           进阶模块（track: 'full'）的知识点
├── articles/
│   └── git-page-anatomy.md   已发布知识点的 Markdown 正文
├── cases.ts              实战案例
├── cheatsheets.ts        速查表
└── resources.ts          视频与参考资料
```

模板本身就是一份“怎样编写本学科内容”的说明：生成后打开网站，三个模板知识点分别讲解知识页结构与正文写法、资料的防幻觉规则、图标与代码语言，可以对照页面效果逐项替换。

## 4. 把模板替换为真实内容

推荐按下面的顺序进行。每改完一步运行 `npm run validate`，报错会精确到文件、实体与字段，例如 `lessons[3]（git-branch-basics）.prerequisites[0]`。

### 4.1 学科与模块：`subject.ts`

1. 改写 `description` 与 `trackGoals`：分别说明最小要求路线学完能做什么、全知识路线还要掌握什么。
2. 规划模块。先按二八法则挑出“能立刻上手解决 80% 日常问题”的内容，放进 `track: 'mvp'` 的模块；原理、工程化与第三方生态放进 `track: 'full'` 的模块。
3. 模块 ID 建议写成 `<前缀>-mod-<主题>`；`order` 在学科内唯一，决定目录顺序。

### 4.2 知识点：`lessons/*.ts`

建议每个模块一个文件，例如 `lessons/basics.ts` 导出 `basicsLessons`，并在 `index.ts` 的 `lessons` 数组中按模块顺序展开：

```ts
lessons: [...basicsLessons, ...branchLessons, ...remoteLessons],
```

| 字段 | 写法 |
| --- | --- |
| `id` | `<前缀>-<主题>`，全站唯一。**发布后不要再改**：学习进度、收藏与笔记都按它保存 |
| `slug` | 网址片段，全站唯一，尽量简短，例如 `branch-basics` |
| `priority` | `core`（最小必学）、`advanced`（进阶原理）、`ecosystem`（第三方库与工具） |
| `prerequisites` | 前置知识点 ID，可以跨学科（例如 `py-uv-venv`），校验会检查存在性与循环依赖 |
| `contentStatus` | 还没有正文时写 `planned`；写好正文后改为 `published` 并填写 `contentPath` |
| `pitfalls` | 1-10 条，每条写清现象、成因与正确做法 |
| `checklist` | 2-3 条，写成“能……”的具体动作；全部勾选后知识点自动标记为完成 |

知识点属于哪条路线由模块与级别共同决定，作者不需要维护两份目录：

| 模块 `track` | 知识点 `priority` | 出现在 |
| --- | --- | --- |
| `mvp` | `core` | 最小要求路线与全知识路线 |
| `mvp` | `advanced` 或 `ecosystem` | 只在全知识路线 |
| `full` | 任意 | 只在全知识路线（`full` 模块中不能放 `core` 知识点，校验会拒绝） |

### 4.3 代码示例：`codeSnippets`

- 多行代码用 `code` 标签书写（`import { code } from '@/types'`），保留换行、自动去掉公共缩进、反斜杠原样保留；
- 布局：`single` 单块；`tabs` 平行写法（`kind: 'dialect'`，例如 macOS / Windows、不同数据库）；`split` 左右对比（一侧 `kind: 'bad'`，一侧 `kind: 'good'`）；
- `preset` 是“模拟运行”展示的输出，网站不会执行代码，因此**必须是真实运行结果**：在本机运行，把输出原样复制进来（包括末尾换行）；报错示例写 `status: 'error'` 与真实的 `stderr`；表格型结果（SQL、DataFrame）用 `table: { columns, rows }`。

### 4.4 正文：`articles/*.md`

- 文件名与知识点 ID 一致，例如 `git-branch-basics.md`，`contentPath` 写成 `'git/articles/git-branch-basics.md'`；
- 用 `##` / `###` 组织小节（不写 `#` 一级标题），它们会生成页内目录与搜索条目；
- 三种容器指令：

  ```markdown
  :::tip{title="提示标题"}
  提示框内容。
  :::

  :::warning{title="注意"}
  需要特别提醒的坑。
  :::

  :::deep-dive{title="深入原理"}
  进阶原理：最小要求路线默认折叠，全知识路线默认展开。
  :::
  ```

- 站内链接以 `/` 开头，校验会逐条检查目标是否存在：

  | 目标 | 写法 |
  | --- | --- |
  | 知识点 | `/learn/git/branch-basics` |
  | 知识点中的代码示例 | `/learn/git/branch-basics#snippet-<代码示例 ID>`，同页内写 `#snippet-<代码示例 ID>` |
  | 实战案例 | `/projects/<案例 ID>` |
  | 速查表条目 | `/cheatsheets#cs-<条目 ID>` |
  | 资料卡片 | `/resources#res-<资料 ID>` |

- 图片放进 `public/` 并使用相对路径，外部图片在离线时无法显示，校验会给出警告。

希望达到 Python、SQL 样板课程的标准时，可以对照 [docs/ARCHITECTURE.md 第 14 节](docs/ARCHITECTURE.md#14-阶段-4生产级样板课程与进度闭环已实现)：至少 4 个 H2、一张表格、一个 DeepDive、一个提示或警示、一组对比代码、2 条以上避坑、关联案例。

### 4.5 实战案例：`cases.ts`

- `track: 'mvp'` 的案例出现在两条路线，它的 `relatedLessonIds` 必须全部是最小要求路线的知识点；
- 知识点在 `caseIds` 中引用案例时，案例的 `relatedLessonIds` 也要反向包含这个知识点；
- `solutionCode` 必须与 `starterCode` 不同，`expectedOutput` 同样使用真实运行结果；起始代码里可以用 `TODO` 注释给学习者留出练习位置。

### 4.6 速查表：`cheatsheets.ts`

按场景分组（例如“分支”“远程协作”），条目结构与代码示例相同，另加 `priority` 与 `relatedLessonIds`。`core` 条目出现在两条路线，其余只出现在全知识路线。

### 4.7 资料：`resources.ts`（防幻觉规则）

| 资料 | 写法 |
| --- | --- |
| 官方主页、官方文档 | `status: 'verified'`，真实的 https `url`，`verification: { method: 'official_site', checkedAt }` |
| 人工逐条打开核对过的具体视频 | `status: 'verified'`，视频地址，`verification: { method: 'manual_review', checkedAt }` |
| 其他具体某一集视频、单篇文章 | `status: 'needs_link'`，不填 `url`，提供“作者 + 主题 + 集数或章节”的 `searchQuery`，例如 `黑马程序员 Git 分支管理` |

**不要凭印象填写 BV 号、YouTube 视频 ID 或频道地址。** 校验会拒绝没有核验记录的视频直链和标成 `verified` 的搜索页；`needs_link` 资料的卡片按钮会打开平台搜索页，照样可以使用。

### 4.8 删除不需要的模板条目

模板中的三个知识点、案例、速查条目与资料可以直接删除或改写。删除后运行 `npm run validate`，所有仍然引用它们的地方（前置依赖、案例关联、正文链接）会被逐条列出。

## 5. 校验与发布

```bash
npm run validate             # 0 个错误即可构建；警告不阻断构建
npm run validate -- --strict # 警告也视为失败，CI 中使用
npm run build                # 先执行 validate 与类型检查，再构建 dist/
```

- **模板提醒**：学科中还有带“【模板】”标记的文本时，校验会给出一条警告并统计剩余处数。全部替换后警告消失；`--strict` 模式（以及仓库自带的 GitHub Pages 部署流程）会因为这条警告而失败，防止把模板示例发布到线上。
- **体量底线（可选）**：内容成型后，可以在 `scripts/validate/baselines.ts` 中为学科登记最少模块数与知识点数，防止日后被意外删减。这是校验工具的配置，引擎与页面不读取它。
- 发布方式见 [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)。

## 6. 少数需要改动引擎代码的情况

下面三种扩展涉及 `src/` 下的注册表，但都不是页面组件，改动也只有几行：

| 需求 | 修改位置 |
| --- | --- |
| 使用未注册的图标 | `src/components/ui/subject-icons.ts`：从 `lucide-react` 导入图标并加入 `SUBJECT_ICONS` |
| 使用未预置的代码语言（已预置 Python、SQL、Bash、PowerShell、JavaScript、TypeScript、Java、Go、Rust、C/C++、C#、Dockerfile 等 26 种） | `src/types/common.ts` 的 `CODE_LANGUAGES`，以及 `src/features/highlight/highlighter.ts` 中对应的 Shiki 语言包 |
| 新的正文指令（`tip`、`warning`、`deep-dive` 之外） | `src/features/article/directives.ts` 中登记名称，并在正文渲染组件中映射为 React 组件 |

## 7. 隐藏或删除学科

- **暂时隐藏**：把目录改名为以 `_` 开头（例如 `content/_git/`），网站与校验都会跳过它；
- **删除**：直接删除 `content/git/`。其他学科的正文或前置依赖如果引用了它，`npm run validate` 会列出这些引用。
- 学习者浏览器中已有的该学科学习记录不会报错，只是不再显示；把目录恢复后记录会重新出现。

## 8. 常见问题

**生成后网站上没有出现新学科？**
确认目录名与 `subject.id` 一致、不以 `_` 开头，并且 `index.ts` 是 `export default defineSubjectPackage({...})`。`npm run validate` 会指出这几类问题。

**校验提示“ID 前缀已被使用”？**
换一个前缀：`--prefix` 只影响实体 ID，不影响网址与显示名称。

**能否不用脚手架、手动复制模板？**
不建议。模板中的学科 ID 与 ID 前缀需要整体替换，漏掉一处就会出现跨学科的重复 ID 或失效链接；脚手架会完成替换并在生成后立即校验。

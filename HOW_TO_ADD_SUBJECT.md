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
├── glossary.ts           术语表（生词的通俗类比与专业定义）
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

---

## 9. AI 时代课程正文编写规范与新增字段说明

为帮助学习者在 AI 辅助编程时代建立“能下达精确约束、能看穿静默暗坑、能对账验收产出”的核心能力，CodeAtlas 在保持向后兼容的前提下扩展了知识保鲜度、AI 协作排雷卡、交互式代码找茬与实战脏数据量化验收契约。后续按模块批量补全剩余 `planned` 课程正文时，请统一遵循以下生产级规范。

### 9.1 生产级 MVP 正文（`articles/*.md`）六要素清单

每将一篇知识点从 `contentStatus: 'planned'` 升级为 `'published'`，其 Markdown 正文应与 `content/python/articles/py-dict-set.md`、`content/sql/articles/sql-inner-join.md` 对齐，完整包含以下六个要素：

1. **一句话核心结论与选型心智**：开篇即与 `lesson.keyTakeaway` 呼应，讲清“解决什么真实问题、什么场景用哪个工具”，拒绝空洞的百科定义。
2. **原理解析与高密度对比表格**：至少包含 4 个 `##` 二级标题与 1 张以上 GFM 对比表格（如方法边界对照、SQL 子句差异、存储/算法适用场景），不写 `#` 一级标题。
3. **真实运行核对过的正反对比代码**：
   - `lessons/*.ts` 的 `codeSnippets` 中至少提供 1 组 `layout: 'split'`（`bad` vs `good`）正反对照，正文中通过 `[标题](#snippet-<片段ID>)` 锚点联动；
   - 正文内的 Python 代码块输出（紧随其后的 ```` ```text ````）与 SQL 代码块结果表必须在本地解释器或 SQLite 示例库（`orders.sql` / `shop.sql`）中实跑核对，**严禁手写臆测输出或使用任何省略占位词**。
4. **双轨自适应进阶折叠块（`:::deep-dive`）**：每篇核心正文包含 1 个 `:::deep-dive{title="…"}` 块承载底层运行时机制、复杂度或跨数据库执行计划原理（MVP 路线默认折叠减负，全知识路线默认展开）。
5. **醒目避坑警示（`:::warning` / `:::tip`）**：在最易发生线上事故或静默错账的位置插入容器提示框（如 SQL 表粒度膨胀对账、Python 路径穿越与编码陷阱），并与结构化 `pitfalls`（≥ 2 条）互为补充。
6. **动手小练习与站内闭环链接**：文末给出 2–3 步可立即在本地或浏览器 SQL 内存沙盒中试跑验证的小练习，并链向关联的实战案例（`/projects/<caseId>`）或下一节知识点。

### 9.2 新增结构化字段填写指南

新增字段在契约中均为**可选字段**（历史节点无需改动即可通过编译与校验），但所有新发布正文（`published`）及 AI / 现代生态模块节点均应完整补齐：

#### 1. 知识保鲜度元数据（`ILesson` & `IResourceLink`）

| 字段 | 类型与取值 | 填写规范与校验规则 |
| --- | --- | --- |
| `stability` | `'evergreen' \| 'evolving' \| 'volatile'` | 缺省视为 `'evergreen'`（常青底层语法与关系代数）；工具链与主流库生态标 `'evolving'`（演进生态）；大模型 SDK、API 协议与前沿扩展标 `'volatile'`（高频变动）。详情页头部会自动渲染对应色标。 |
| `lastVerifiedAt` | `'YYYY-MM'`（如 `'2026-12'`） | 记录最近一次人工实测复核代码的年月。Zod 与 `npm run validate` 会强制校验格式且不得晚于当前月份；当 `stability === 'volatile'` 且距今超过 **6 个月**时，校验脚本会输出非阻断 `warning` 提醒复核。 |

#### 2. AI 协作与排雷卡（`ILesson.aiGuidance`）

渲染在知识页“常见误区”与“代码示例”之间，包含三个必填子字段：

- `specPrompt`（`string`）：学习者可**一键复制**发给大模型的规范化需求提示词模板，示范如何把前置假设、边界条件、安全红线与对账要求显式写进 Prompt；
- `commonAiTraps`（`string[]`，1–8 条）：点名大模型在该知识点最常写出的过时 API、方言混写或看似能跑实则错账的静默暗坑；
- `reviewChecklist`（`string[]`，建议 3 条）：人工 Code Review 审查 AI 产出时的三句快检口诀。

#### 3. 交互式“给 AI 代码找茬”（`ILesson.debugChallenge`）

渲染在“代码示例”下方，训练学习者审查与排雷代码的能力：

- `title`（`string`）：点明业务场景的排雷标题；
- `language`（`CodeLanguage`）：与 `CODE_LANGUAGES` 对齐的完整语言名（如 `'python'`、`'sql'`、`'bash'`）；
- `buggyCode`（`string`）：一段表面合理但藏有 1–2 处典型静默 Bug 的完整代码（默认直接展示）；
- `hint`（`string`）：默认折叠的排雷线索，引导学习者先自己思考；
- `fixedCode`（`string`）：修复后的完整代码（Schema 强制校验不得与 `buggyCode` 相同，展开后与原代码左右分栏对照）；
- `explanation`（`string`）：根因剖析与防复发总结。

#### 4. 实战案例脏数据与量化验收（`ICaseStudy`）

在 `cases.ts` 中为实战项目补充工程级验收维度（`CaseStudyView` 自动渲染为网格清单与对比指标表）：

- `dirtyDataScenarios?: { name: string; description: string; expectedBehavior: string }[]`：列出真实生产中必然遇到的异常输入（空列表、退款单干扰、非法日期文件名、并发重复提交等）及代码必须满足的防呆行为；
- `evaluationMetrics?: { metric: string; baseline?: string; target: string }[]`：对比“脆弱基线 / 常见反模式”与“目标达标线”（如粒度对齐率、0 分钱误差、索引扫描消除临时排序树等）。

### 9.3 批量补全正文的自检流水线

每完成一批正文与新字段补充，在提交前依次执行以下门禁命令：

```bash
npx tsc --noEmit          # 编译期接口 ⇄ Zod Schema 双向契约对账
npm test                  # 全量单元测试（含样板课标准、检索索引与本地 SQL WASM 沙盒测试）
npm run validate          # 八道内容校验门禁（含教学设计完整度）+ 底部【内容健康度汇总】覆盖率报告
npm run build             # 完整生产打包（确认 dist/assets/sql-wasm.wasm 本地就绪、零外网 CDN）
```

## 10. 面向零基础的六项教学设计

这六项设计都是结构化字段，页面由引擎统一渲染，作者只填数据。模板知识点 `page-anatomy` 演示了全部写法，生成新学科后打开它就能对照效果。

| 设计 | 写在哪里 | 页面上出现在哪里 |
| --- | --- | --- |
| 前置知识补充 | `glossary.ts` 术语表 + 知识点 `keyTerms` + 正文 `:term[词]{id=术语ID}` | 学前导读“开始前先弄懂这几个词”；正文中带虚线下划线的词，点一下就地展开 |
| 学习深度标记 | 知识点 `depthGuide` | 学前导读“这一课学到什么程度” |
| 通俗语言解释 | 知识点 `plainIntro`、术语 `analogy` / `definition`、正文 `:::analogy` | 学前导读“先打个比方”；生词解释；正文里的类比框 |
| 代码逐行解析 | 代码变体 `lineNotes` | 代码块工具栏“逐行解析”，最小要求路线默认展开 |
| 阶段综合实战 | 模块 `capstoneCaseId` | 阶段最后一课末尾的实战卡片、路线页阶段末尾、案例页“阶段 N 综合实战”标记 |
| 知识关联 | 知识点 `connections` | 知识页“知识关联”区块 |

### 10.1 写法要求

- **先类比、后定义**：`plainIntro` 与术语都必须同时有 `analogy` 和 `definition`，两者不能相同。类比里不要出现新的专业词，否则学习者为了看懂一个词又遇到三个新词。
- **生词表**：每课 `keyTerms` 列 2-5 个本课第一次出现、读正文前必须知道的词，最多 8 个。正文里第一次出现生词时写成 `:term[显示文字]{id=术语ID}`，同一个词在一篇正文里只标一次。
- **学习深度**：`depthGuide` 把本课内容分成四档，至少要有一项“必须掌握”：

  | 档位 | 字段值 | 判断标准 |
  | --- | --- | --- |
  | 必须掌握 | `master` | 不看资料也能写出来，并能讲清为什么这样写 |
  | 理解即可 | `understand` | 知道它是什么、为什么存在，读得懂别人的代码 |
  | 用时查询 | `lookup` | 记住“有这回事”，要用时查速查表或官方文档 |
  | 交给 AI | `delegate` | 说清需求让 AI 来写，你负责运行和验收结果 |

- **逐行解析**：每条 `lineNotes` 写一行或连续几行（`line` / `endLine`）为什么存在（`why`）和删掉会怎样（`ifRemoved`）。按行号升序、范围不重叠；每一行有效代码都要被覆盖，空行、整行注释和单独的右括号可以跳过。“删掉会怎样”写具体后果：报什么错、输出变成什么，而不是“程序会出错”。
- **阶段综合实战**：每个阶段做一个学完就能独立完成、有实际用途的小项目，只能用到本阶段及之前阶段的知识点（用到后面阶段的知识点时校验会警告）。mvp 阶段必须引用 mvp 案例，一个案例只对应一个阶段。
- **知识关联**：`buildsOn` 写当前知识建立在哪个旧知识点上、两者是什么关系；`usedIn` 写以后会用在哪个真实场景，可以链接到之后的知识点或案例（二选一）。

### 10.2 校验规则

`npm run validate` 的“教学设计完整度”一关会给出警告（CI 中 `--strict` 会把警告当作失败）：

- 已发布正文的最小要求知识点缺少 `plainIntro`、`keyTerms`、`depthGuide`、`connections` 或至少一段 `lineNotes`；
- `lineNotes` 漏掉了有效代码行；
- 已有发布正文的最小要求阶段没有 `capstoneCaseId`。

术语、关联知识点、关联案例与阶段实战引用不存在的 ID 时直接报错。统计区会列出每个学科的术语数、支架齐全的知识点数和配有阶段实战的阶段数。

## 这一页从哪里来

运行 `npm run new:subject` 之后，`content/` 下多了一个学科目录。网站启动时扫描这个目录并自动注册学科：首页卡片、左侧目录、`Ctrl/Cmd + K` 搜索、学科路线页、速查表、实战项目、资源中心和学习记录页都会出现它，整个过程不需要修改任何页面组件。

你正在看的这一页是模板学科的第一个知识点。页面上的每个区块都来自内容目录里的某个字段，对照下表就知道该改哪里：

| 页面区块 | 数据来源 | 说明 |
| --- | --- | --- |
| 标题、难度、预计耗时、前置知识 | `lessons/start.ts` 中的 `title`、`difficulty`、`estimatedMinutes`、`prerequisites` | 前置知识写知识点 ID，校验会检查它是否存在、是否成环 |
| 轨道徽标 | 模块的 `track` 与知识点的 `priority` | 由引擎推导，不需要手写 |
| 保鲜度徽标 | `stability`、`lastVerifiedAt` | 区分常青底层、演进生态与高频变动知识，标注最近复核月份 |
| 一句话结论 | `keyTakeaway` | 显示在标题下方 |
| 正文讲解 | `articles/` 目录下的 Markdown | 只有 `contentStatus: 'published'` 的知识点会加载正文 |
| 常见坑 | `pitfalls` | 每条写清现象、成因与正确做法 |
| 代码示例 | `codeSnippets` | 支持单块、标签页与左右对比三种布局 |
| AI 协作与找茬 | `aiGuidance`、`debugChallenge` | 可选：提供一键复制的 Spec Prompt、AI 常见暗坑与交互式代码找茬 |
| 视频与资料 | `videos`、`references`，指向 `resources.ts` | 视频默认显示为信息卡片，不会自动加载外部播放器 |
| 实战案例 | `caseIds`，指向 `cases.ts` | 案例的 `relatedLessonIds` 必须反向包含本知识点 |
| 自检清单 | `checklist` | 每篇 2-3 条，全部勾选后自动标记完成 |

页面底部的“我的笔记”由学习者自己填写，作者不需要提供任何数据。

## 正文怎么写

正文是普通的 Markdown，另外支持 GFM 表格、四种容器指令和行内生词。写作时注意：

- 用 `##` 划分小节、`###` 划分子小节，它们会生成右侧目录与页内锚点，搜索也会收录这些标题；
- 不要写 `#` 一级标题，页面标题已经由 `title` 字段提供；
- 代码块标注语言（例如 `typescript`、`bash`、`python`），才会按对应语言高亮；
- 提示、注意与深入原理分别用 `:::tip`、`:::warning`、`:::deep-dive` 包起来；
- 生活类比用 `:::analogy` 包起来，先讲比方、再讲专业说法；
- 第一次出现的生词写成 `:term[显示文字]{id=术语ID}`，比如这里的 :term[结构化数据]{id=tpl-term-structured-data}，学习者点一下就能看到解释。

```markdown
:::tip{title="提示标题"}
提示框里可以写列表、代码与链接。
:::
```

:::tip{title="先写结构化数据，再写正文"}
知识点即使还没有正文（`contentStatus: 'planned'`），也会出现在目录、搜索与路线页中，并显示避坑、代码示例、资料、案例与自检清单。可以先把一个模块的知识点数据全部写好，再逐篇撰写正文。
:::

## 链接到代码、案例与其他页面

正文中的站内链接使用以 `/` 开头的路由路径，`npm run validate` 会逐条检查链接目标是否存在：

- 本页的代码示例：[用 code 标签书写多行代码](#snippet-tpl-code-tag)、[在内容文件中书写多行代码](#snippet-tpl-multiline-code)；
- 同一学科的其他知识点：[资料条目与防幻觉规则](/learn/template/resource-rules)；
- 实战案例：[修正三条不合规的资料条目](/projects/tpl-case-resource-fix)；
- 速查表条目：[正文中的提示、注意与深入原理](/cheatsheets#cs-tpl-cs-directives)。

| 链接目标 | 写法 |
| --- | --- |
| 知识点 | `/learn/<学科 ID>/<slug>` |
| 其他知识点中的代码示例 | `/learn/<学科 ID>/<slug>#snippet-<代码示例 ID>` |
| 当前页面中的代码示例 | `#snippet-<代码示例 ID>` |
| 实战案例 | `/projects/<案例 ID>` |
| 速查表条目 | `/cheatsheets#cs-<条目 ID>` |
| 资源中心的资料卡片 | `/resources#res-<资料 ID>`，例如资料 `res-tpl-zod-docs` 写成 `/resources#res-res-tpl-zod-docs` |

:::warning{title="已经发布的知识点不要改 ID"}
学习进度、收藏与笔记都按知识点 ID 保存。改掉一个已发布知识点的 ID，学习者在它上面的进度就找不到了。slug 只影响网址，可以修改，但正文与速查表中指向它的链接要同步更新；改完运行 `npm run validate`，失效的链接、前置依赖与案例引用会被逐条列出。
:::

## 写代码示例

代码示例写在 `codeSnippets` 字段里，而不是写成正文的代码块：它们带复制按钮、行高亮与“模拟运行”，还会被搜索收录。多行代码用 [code 标签](#snippet-tpl-code-tag)书写，可以跟随 TypeScript 的缩进，不需要手动转义换行。

| `layout` | 适用场景 | 变体的 `kind` |
| --- | --- | --- |
| `single` | 一段代码 | `neutral` |
| `tabs` | 平行写法，例如 macOS / Windows、不同数据库方言 | `dialect` 或 `neutral` |
| `split` | 左右对比错误写法与推荐写法 | 一侧 `bad`，一侧 `good` |

`preset` 是点击“模拟运行”时展示的输出，网站不会真的执行代码，所以它必须是真实的运行结果：在本机运行代码，把输出原样复制进来，包括末尾的换行。报错示例使用 `status: 'error'`，并在 `stderr` 中写入真实的报错信息。

## 两条路线如何共用一篇正文

最小要求路线和全知识路线共用同一个知识点、同一篇正文。基础讲解直接写在正文里，进阶原理放进 `:::deep-dive`：

:::deep-dive{title="路线归属规则与 DeepDive 的默认状态"}
知识点属于哪条路线由两个字段决定：

| 模块 `track` | 知识点 `priority` | 出现在 |
| --- | --- | --- |
| `mvp` | `core` | 最小要求路线与全知识路线 |
| `mvp` | `advanced` 或 `ecosystem` | 只在全知识路线 |
| `full` | 任意 | 只在全知识路线 |

[路线归属的代码演示](#snippet-tpl-track-membership)与引擎 `src/core/tracks.ts` 中的规则一致。两条路线中的同一个知识点是同一个 ID，学习进度只存一份：在最小要求路线中标记完成，切换到全知识路线后仍然是完成状态。

`:::deep-dive` 中的内容在最小要求路线下默认折叠，在全知识路线下默认展开，学习者也可以随时手动展开或收起。因此正文的主线要保证只读折叠以外的部分也能学会，DeepDive 只放“知道了更好”的原理与细节。
:::

## 发布前检查

1. 运行 `npm run validate`，确认 0 个错误。
2. 校验报告中不再有“模板示例文本”警告，说明带“【模板】”标记的示例已经全部替换。
3. 运行 `npm run build`，再用 `npm run serve` 离线预览一遍新学科的页面。

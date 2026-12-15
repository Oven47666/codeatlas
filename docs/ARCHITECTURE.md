# CodeAtlas 架构与契约设计

> 本地离线优先、可一键静态部署的编程学习知识库。首发学科：Python、SQL。
> 阶段 1 交付项目目录、依赖、数据契约、适配器接口与关键设计决策；阶段 2 交付应用外壳与核心 UI（第 12 节）；阶段 3 交付 Python / SQL 全量索引数据与 `npm run validate`（第 13 节）；阶段 4 交付生产级样板课程与进度闭环（第 14 节）；阶段 5 交付学科模板、`npm run new:subject` 与运行部署文档（第 15 节）。

---

## 1. 硬约束速览

| 约束 | 落地方式 |
| --- | --- |
| 纯静态、零服务端运行时 | Vite + React SPA，所有内容在构建时打包；`npm run serve`（`serve dist`）即可离线访问 |
| 零外部 CDN 强依赖 | 系统字体栈；图标、高亮、搜索全部本地打包；视频默认只渲染信息卡片 |
| 引擎与内容彻底解耦 | `content/<学科>/` 目录自动注册（`import.meta.glob`），页面组件不出现任何学科名 |
| 进度单一数据源 | 进度按 `lessonId` 存一次，两条轨道的完成率均由 lessonId 集合动态计算 |
| 防幻觉 | 资料链接规则写进 Zod Schema，`verified` / `needs_link` 不合规直接校验失败 |
| 沙盒体积红线 | 不安装 Pyodide / sql.js；只有 `ICodeRunner` 接口 + Mock 实现 + 远程沙盒预留 |
| 反偷懒 | Schema 拦截“其余略”“待补充”“Lorem ipsum”等占位写法，自检清单强制 2-3 条 |

---

## 2. 项目目录树

图例：✅ 已交付（未标注阶段号的为阶段 1）　⏳ 后续阶段（标注阶段号）

```text
codeatlas-kb/
├── package.json                    ✅ 依赖与脚本；阶段 5：engines 按依赖实际要求修正为 ^22.22 / ^24 / >=26
├── package-lock.json               ✅
├── .nvmrc                          ✅ 阶段 5：CI 与托管平台使用的 Node.js 主版本（24）
├── tsconfig.json                   ✅ 单一 strict 配置，覆盖 src / content / scripts
├── vite.config.ts                  ✅ 别名 @ / @content、Tailwind、Vitest；阶段 2：相对 base './'；阶段 3：按学科分包；
│                                      阶段 5：VITE_BASE 改用 loadEnv 读取，.env.local 中的设置同样生效
├── .env.example                    ✅ 适配器开关（全部留空 = 本地离线模式）
├── .gitignore                      ✅
├── .github/workflows/
│   └── deploy-pages.yml            ✅ 阶段 5：测试 → 严格校验 → 构建 → 发布到 GitHub Pages
├── README.md                       ✅ 阶段 5：快速开始、命令、部署与接入新学科概览
├── index.html                      ✅ 阶段 2：首帧主题脚本（避免深色闪白）、内联 SVG 图标
├── HOW_TO_ADD_SUBJECT.md           ✅ 阶段 5：3 分钟接入第 3 个学科 + 把模板替换为真实课程
├── docs/
│   ├── ARCHITECTURE.md             ✅ 本文档
│   └── DEPLOYMENT.md               ✅ 阶段 5：本地离线运行、Vercel / Cloudflare Pages / GitHub Pages、环境变量
├── public/
│   └── videos/                     ⏳ 本地离线视频挂载点（IResourceLink.localVideoPath，不入库）
├── scripts/
│   ├── validate.ts                 ✅ 阶段 3：npm run validate 入口（扫描 content/ → 打印报告 → 有错误时退出码 1）
│   ├── validate/                   ✅ 阶段 3
│   │   ├── content-validation.ts       五道关：契约 / 完整性 / 正文 / 资料 / 体量（纯函数）；阶段 5：图标与模板文本提醒
│   │   ├── load-content.ts             阶段 5：从磁盘加载 content/（validate 与 new:subject 共用）
│   │   ├── baselines.ts                学科体量底线（Python ≥8 模块 / 40 节点，SQL ≥7 模块 / 35 节点）
│   │   └── __tests__/                  阶段 4：sample-lessons.test.ts 固化“生产级样板课程”标准
│   ├── new-subject.ts              ✅ 阶段 5：npm run new:subject 入口（检查 → 生成 → 完整校验 → 失败回滚）
│   └── new-subject/                ✅ 阶段 5
│       ├── scaffold.ts                 读取模板、参数检查、ID 改写（纯函数）
│       └── __tests__/                  模板合法性、改写结果、生成后端到端校验
├── content/                        内容层（与引擎解耦，目录即注册）
│   ├── _template-subject/          ✅ 阶段 5：学科模板（以 _ 开头，不会被注册）。本身是能通过校验的内容包，
│   │                                  学科 ID 写作 template、实体 ID 前缀 tpl-；示例内容讲解每个字段的写法
│   ├── python/                     ✅ 阶段 3 全量索引：11 模块 / 45 节点（MVP 19）/ 7 案例；阶段 4：已发布正文 4 篇（含 3 篇样板）
│   │   ├── index.ts                    export default defineSubjectPackage({...})
│   │   ├── subject.ts                  学科元信息 + 模块
│   │   ├── lessons/                    按模块拆分：setup、basics、collections、functions、files、oop、
│   │   │                                  network、data、advanced、engineering、web
│   │   ├── cases.ts
│   │   ├── cheatsheets.ts              9 个分组 / 25 个条目
│   │   ├── resources.ts
│   │   └── articles/*.md               Markdown + 指令语法正文
│   └── sql/                        ✅ 阶段 3 全量索引：9 模块 / 38 节点（MVP 14）/ 5 案例；阶段 4：已发布正文 4 篇（含 3 篇样板）
│       ├── datasets.ts                 示例库建表脚本（orders.sql 单表、shop.sql 电商四表），知识点与案例共用
│       ├── lessons/                    relational、query、aggregate、join、modify、analytics、
│       │                                  modeling、internals、python
│       └── cheatsheets.ts              7 个分组 / 25 个条目（含 MySQL / PostgreSQL / SQLite 语法差异）
└── src/
    ├── vite-env.d.ts               ✅ 环境变量类型
    ├── types/                      ✅ 数据契约（纯类型 + 枚举常量，不依赖 Zod）
    │   ├── common.ts                   枚举唯一事实来源（as const 数组）
    │   ├── rules.ts                    ID / 路径正则、数量上下限、占位符黑名单
    │   ├── subject.ts  module.ts  lesson.ts  resource.ts  case-study.ts
    │   ├── code.ts  cheatsheet.ts  catalog.ts
    │   ├── progress.ts  runner.ts  search.ts  url-state.ts
    │   ├── define.ts                   defineSubjectPackage()（内容作者入口）
    │   ├── index.ts
    │   └── schemas/                ✅ Zod Schema
    │       ├── primitives.ts           文本 / 代码 / ID / 日期 / URL 基础校验
    │       ├── *.schema.ts             各实体字段级 + 实体内规则
    │       ├── catalog.schema.ts       内容包 + 全站目录（含引用完整性）
    │       ├── contract-checks.ts      编译期：接口 ⇄ Schema 双向对账
    │       └── __tests__/
    ├── core/                       ✅ 纯领域规则（无 UI / 存储 / 网络依赖）
    │   ├── tracks.ts                   双轨归属、DeepDive 默认展开规则
    │   ├── catalog.ts                  内容包合并与稳定排序
    │   ├── catalog-integrity.ts        跨实体完整性检查（error / warning）
    │   ├── resource-links.ts           搜索页识别、深链识别、外链生成
    │   ├── url-state.ts                URL Query ⇄ 全局状态
    │   ├── progress/                   reducers / merge / stats
    │   └── __tests__/
    ├── adapters/                   ✅ 可替换实现
    │   ├── content/                    IContentProvider：LocalStaticProvider ✅ / RemoteApiProvider ✅(预留)
    │   ├── progress/                   IProgressStore：LocalStorage ✅ / Memory ✅ / CloudSync ✅(预留)
    │   ├── runner/                     ICodeRunner：Mock ✅ / Composite ✅ / RemoteSandbox ✅(预留)
    │   ├── shared/                     AdapterError、带超时的 fetch、可取消延时
    │   ├── config.ts                   环境变量 → 适配器配置（Zod 校验）
    │   ├── create-adapters.ts          组装入口
    │   └── __tests__/
    ├── test-fixtures/              ✅ 最小合法学科包（测试共用）
    ├── main.tsx                    ✅ 阶段 2：适配器 Context → 目录加载 → 路由；阶段 4：适配器错误转为全站提示
    ├── app/                        ✅ 阶段 2：适配器 / 目录 / 大纲 Context、主题、URL 状态与链接、滚动管理、路由表；
    │                                  阶段 4：notices.ts（存储告警队列）
    ├── components/                 ✅ 阶段 2：layout（顶栏、侧栏、移动抽屉、阅读进度条）、nav 树、搜索面板、
    │                                  code（CodeBlock、片段、模拟运行）、article（Markdown、DeepDive）、resource、case、lesson、ui；
    │                                  阶段 4：progress（收藏按钮、知识点笔记）、layout/AppNoticeBar；
    │                                  阶段 5：ui/subject-icons.ts（学科图标注册表，页面、校验与脚手架共用）
    ├── features/                   ✅ 阶段 2：catalog 索引、nav 树、search（Fuse 文档与引擎）、highlight（Shiki）、
    │                                  article（标题 slug、指令插件）、lesson 大纲、hubs 筛选；阶段 4：progress（学习记录汇总）
    ├── hooks/                      ✅ 阶段 2：联网状态、当前阅读位置
    ├── lib/                        ✅ 阶段 2：路由路径、界面文案、类名工具
    ├── pages/                      ✅ 阶段 2：首页、学科路线、知识页、速查表 / 实战项目 / 资源中心、404；阶段 4：学习记录
    └── styles/                     ✅ 阶段 2：Tailwind v4 入口 CSS（深浅主题 token、正文排版、Shiki 双主题）
```

---

## 3. 依赖清单（已安装并锁定）

### 运行时依赖

| 包 | 版本 | 用途 |
| --- | --- | --- |
| react / react-dom | ^19.3 | UI |
| react-router | ^8.5 | Hash 路由（`createHashRouter`，静态部署无需回退规则，见决策 11） |
| zod | ^4.6 | 数据契约与运行时校验 |
| fuse.js | ^7.5 | 离线模糊检索 |
| shiki | ^4.6 | 代码高亮（细粒度按需加载语言，JS 正则引擎，不引入 WASM） |
| lucide-react | ^1.91 | 图标（按需导入，本地打包） |
| react-markdown | ^10.1 | 正文渲染 |
| remark-gfm | ^4.0 | 表格、任务列表等 GFM 语法 |
| remark-directive | ^4.0 | `:::deep-dive` 等指令语法 |
| github-slugger | ^2.0 | H2/H3 锚点与页内目录（渲染与目录提取共用同一个 remark 插件，阶段 2 移除了 rehype-slug） |
| unified / remark-parse / mdast-util-to-string | ^11 / ^11 / ^4 | 不渲染、只解析正文以提取标题目录（目录树与搜索共用） |
| mdast-util-directive | ^3.2 | 指令节点类型 |
| unist-util-visit | ^5.2 | 自定义 remark 插件（指令 → React 组件） |
| clsx | ^2.1 | 条件类名 |

### 开发依赖

| 包 | 版本 | 用途 |
| --- | --- | --- |
| typescript | ^7.0 | 原生（Go）编译器，`tsc --noEmit` 严格模式门禁 |
| vite / @vitejs/plugin-react | ^8.4 / ^6.3 | 构建与开发服务器 |
| tailwindcss / @tailwindcss/vite / @tailwindcss/typography | ^4.3 / ^4.3 / ^0.5 | 样式与正文排版 |
| vitest | ^5.1 | 单元测试 |
| tsx | ^4.23 | 运行 TS 脚本（validate、new:subject） |
| serve | ^14.2 | 本地离线预览构建产物（避免 `npx` 联网下载） |
| @types/react / @types/react-dom / @types/node | — | 类型声明 |

### npm 脚本规划

| 脚本 | 命令 | 状态 |
| --- | --- | --- |
| `typecheck` | `tsc --noEmit` | ✅ 阶段 1 |
| `test` / `test:watch` | `vitest run` / `vitest` | ✅ 阶段 1 |
| `dev` | `vite` | ✅ 阶段 2 |
| `build` | `npm run validate && tsc --noEmit && vite build`：内容校验不通过就不会产出 dist | ✅ 阶段 2；阶段 3 前置 validate |
| `preview` / `serve` | `vite preview` / `serve dist`（Hash 路由无需 `-s` 回退） | ✅ 阶段 2 |
| `validate` | `tsx scripts/validate.ts` | ✅ 阶段 3 |
| `new:subject` | `tsx scripts/new-subject.ts`（`npm run new:subject -- --id git --name Git …`） | ✅ 阶段 5 |

---

## 4. 分层与依赖方向

```text
pages / components (阶段 2+)
        │ 只依赖接口
        ▼
adapters ──► core ──► types
   │           ▲        ▲
   └──► types/schemas ──┘   （schemas 复用 core 中的纯函数规则）

content/<学科>/index.ts ──► types（仅类型与 defineSubjectPackage）
```

- `types` 不依赖任何运行时库，内容文件与任意层都可安全引用。
- `core` 是纯函数，导航、搜索、进度统计、校验脚本共享同一套规则（例如双轨归属只在 `core/tracks.ts` 实现一次）。
- 页面只拿到 `IContentProvider / IProgressStore / ICodeRunner` 接口，替换实现不改页面。

---

## 5. 关键设计决策

| # | 决策 | 理由 | 代价 |
| --- | --- | --- | --- |
| 1 | 正文采用 **Markdown + 指令语法**（`:::deep-dive{title="…"}`），而非 MDX | 内容是纯数据：本地与远程走同一条渲染管线；远程内容不会在浏览器执行代码；校验脚本能解析指令检查引用死链 | 组件只能通过有限的指令集使用 |
| 2 | **手写接口 + Zod Schema + 编译期对账** | 接口保持需求中的 `ISubject / ILesson…` 命名与中文注释；Schema 负责运行时校验；`contract-checks.ts` 让任何一侧漂移都导致 `tsc` 失败（已用探针验证能抓到多字段 / 少字段 / 类型不符） | 改字段需同时改两处（编译器会提醒） |
| 3 | **结构化数据驱动页面骨架**，Markdown 只承载“图文讲解”一节 | 头部元信息、代码区、资料、案例、自检都来自索引数据，40+/35+ 个节点在正文写好前就有完整可用的页面；`contentStatus: planned` 显式标记，绝无空壳正文 | 内容作者需同时维护数据与正文 |
| 4 | **轨道归属由规则推导**：MVP = mvp 模块 ∩ core；Full = 全部 | 不维护两份 lessonId 清单，天然满足“同一知识点两轨共享进度”；完整性检查保证 MVP 前置不落在 Full-only 节点 | 需要遵守 core ⇔ mvp 模块的约定（校验强制） |
| 5 | **进度快照 + 记录级后写优先合并** | 导入备份与云同步共用一个合并函数；访问时间单独存放，避免“浏览”覆盖其他设备上的“完成”；收藏 / 笔记删除用墓碑，删除可同步传播 | 墓碑会保留少量历史记录 |
| 6 | **读同步、写异步**的存储接口 | `getSnapshot / subscribe` 直接交给 `useSyncExternalStore`；写入返回 Promise，云端实现可无缝替换 | — |
| 7 | **云同步做成装饰器**（CloudSyncProgressStore 包裹本地存储） | 离线优先：所有操作先落本地；同步失败只改变同步状态，不影响学习 | 并发冲突以记录 updatedAt 为准 |
| 8 | **运行器组合路由 + Mock 回退** | 未来按语言挂 Pyodide / sql.js / 远程沙盒，加载失败自动回退 Mock；Mock 只回放作者写好的真实输出，代码被修改时如实返回 unsupported | 阶段 1-5 不能真实执行代码 |
| 9 | **单一 tsconfig** | 使用 project references 时，在根目录执行 `npx tsc --noEmit` 实际什么都不检查；单一配置保证门禁真实覆盖全部代码 | src 中可见 Node 类型（靠代码评审约束） |
| 10 | 内容索引启动时加载，正文按需懒加载；**每个学科的索引单独成 chunk** | 导航 / 搜索需要全量索引；正文拆成独立 chunk。阶段 3 起索引按学科分包（`content-<目录名>`），React 与 Zod 各自成 vendor chunk：修改某个学科只让该学科的 chunk 失效，主包约 93 KB | 学科数量极多时需改为按学科懒加载索引（已预留 RemoteApiProvider） |
| 11 | **Hash 路由 + 相对 base**（`createHashRouter`，`base: './'`） | 同一份 dist 可以 `npx serve dist`、部署到 GitHub Pages 子路径或任意静态托管，无需配置 SPA 回退；页内锚点写在路由之后：`#/learn/python/uv-venv?track=full#lesson-code` | 地址里带 `#/`；以后需要 SEO 时可换 Browser 路由 + 预渲染（`VITE_BASE` 已保留） |
| 12 | **Shiki 输出 token，由 React 渲染** | 不使用 `dangerouslySetInnerHTML`；每个 token 携带 `--shiki-light / --shiki-dark` 变量，切换主题只换 CSS、不重新高亮；高亮完成前按纯文本渲染同样的布局，不跳动 | 自己维护行号 / 行高亮的渲染代码 |
| 13 | **路由级懒加载** | 首页与学科路线随主包；知识页（Markdown 渲染链）、三大聚合页与搜索面板（Fuse 与索引构建）按需加载。所有 chunk 都在本地 dist，离线可用 | 首次进入知识页多一次本地 chunk 请求 |

---

## 6. 数据契约摘要

```text
ISubject 1 ──< IModule 1 ──< ILesson >──< ILesson（prerequisites，可跨学科，无环）
                                │
                                ├── codeSnippets: ICodeSnippet[]（single / tabs / split，变体 neutral / bad / good / dialect）
                                ├── videos / references: IResourceRef ──► IResourceLink（资料库，全站共享）
                                ├── caseIds ──► ICaseStudy（relatedLessonIds 必须反向包含）
                                ├── pitfalls: IPitfall[]（≥1）
                                └── checklist: IChecklistItem[]（2-3 条，勾选状态按 lessonId + itemId 存储）
ISubject 1 ──< ICheatsheetSection 1 ──< ICheatsheetEntry（继承 ICodeSnippet，带 priority 与关联知识点）
```

- 全部实体 ID 为 kebab-case；`subject / module / lesson / slug / case / resource / cheatsheet section / snippet` 全站唯一。
- 内容 Schema 使用 `z.strictObject`：多写或拼错字段名立刻报错。
- 进度与远端响应 Schema 使用 `z.object`：同一版本内新增可选字段不会导致旧数据导入失败。

## 7. 双轨规则

| 规则 | 实现位置 |
| --- | --- |
| Full 轨道包含学科全部知识点；MVP 轨道 = `module.track === 'mvp'` 且 `lesson.priority === 'core'` | `core/tracks.ts › resolveLessonTracks` |
| core 知识点必须放在 mvp 模块；mvp 模块至少有一个 core 知识点 | `core/catalog-integrity.ts` |
| MVP 知识点的前置必须也在 MVP 轨道 | 同上 |
| mvp 案例关联的知识点必须全部在 MVP 轨道 | 同上 |
| 速查条目：core → 两轨；advanced / ecosystem → 仅 Full | `resolvePriorityTracks` |
| `<DeepDive>`：MVP 默认折叠，Full 默认展开 | `isDeepDiveOpenByDefault` |
| 两轨进度条 = 各自 lessonId 集合 × 同一份进度快照 | `core/progress/stats.ts › computeTrackProgress` |

## 8. 进度模型

- `lessons[lessonId]`：`status`、`checkedItemIds`、`completionSource`（manual / checklist）、`completedAt`、`updatedAt`。
- 自检清单全部勾选 → 自动完成；自动完成后取消任一项 → 回到进行中；**手动标记的完成不会被取消勾选撤销**。
- `visits`、`bookmarks`（墓碑删除）、`notes`（墓碑删除）独立存放。
- 导出：`IProgressBackup`（`format = codeatlas-progress-backup`，带 schemaVersion 与应用信息）。
- 导入：先 Zod 校验，失败不改动任何数据；支持 `replace` 与 `merge`，返回逐类增删改统计；更新版本的备份返回 `VERSION_MISMATCH`。
- localStorage 数据损坏：原始内容另存为 `codeatlas:progress:v1:corrupt:<时间>`，以空进度启动并告警；存储不可用时自动降级为内存并告警；监听 `storage` 事件实现多标签页同步。

## 9. 防幻觉规则（Schema 强制）

1. `verified` 必须有合法 https `url`，且不能是搜索页。
2. 指向具体视频、频道、播放列表的 `verified` 链接（B 站 `/video/`、`space.bilibili.com`，YouTube `watch`、`@handle`、`playlist` 等）必须带 `verification: { method: 'manual_review', checkedAt }`。即编造的 BV 号或 Video ID 无法以 verified 身份通过校验。
3. `needs_link` 必须有非空 `searchQuery`；`url` 只能留空或指向平台标准搜索页（B 站、YouTube、Bing、Google、DuckDuckGo 搜索）；不得带 verification。
4. `url` 所属平台必须与 `platform` 一致；B 站 / YouTube 平台只能是 `video` 类型。
5. 资料卡片的“打开”按钮：verified 用直链，needs_link 自动生成平台搜索页（`core/resource-links.ts › resolveResourceHref`）。

## 10. 校验规则清单

**字段级（Zod，每个实体）**：kebab-case ID、PascalCase 图标名、semver、正文路径必须位于 `<subjectId>/articles/` 下、本地视频路径白名单、ISO 日期、https、去空白后非空、占位写法黑名单、数组去重、自检 2-3 条、避坑 ≥1、代码片段 ≥1、布局与变体数量匹配、bad 必配 good、高亮行不越界、error 预设必带 stderr、案例答案不得与起始代码相同。

**引用完整性（error，阻断）**：全局唯一性（含 slug 与代码片段 ID）、学科 / 模块 / 知识点 / 案例 / 资料引用存在、模块与知识点同属一个学科、前置依赖无环、知识点→案例必须双向关联、videos 只引用视频、references 不引用视频、学科与模块的轨道合法、双轨规则（见第 7 节）、模块与速查分组的排序不重复、每个学科 / 模块至少有内容。

**引用完整性（warning，不阻断）**：知识点没有任何资料、案例→知识点单向关联、资料的 subjectIds 未覆盖引用它的学科。

`npm run validate`（阶段 3）在此基础上增加：published 正文文件存在性、正文内指令引用（如 `::snippet{id}`）与站内链接 / 锚点的死链检查、资料搜索词质量检查、各学科体量底线（Python ≥8 模块 / 40 节点，SQL ≥7 模块 / 35 节点）。详见第 13 节。阶段 5 增加两条警告：学科图标未注册、学科中仍有“【模板】”示例文本（见第 15 节）。

## 11. 适配器一览

| 接口 | 默认实现 | 预留实现 | 切换方式 |
| --- | --- | --- | --- |
| `IContentProvider` | `LocalStaticProvider`（目录扫描注册，开发环境 strict 校验） | `RemoteApiProvider`（`{base}/catalog.json` + `{base}/articles/…`，同构静态文件即可） | `VITE_CONTENT_SOURCE=remote` + `VITE_CONTENT_API_BASE` |
| `IProgressStore` | `LocalStorageProgressStore` | `CloudSyncProgressStore` + 自定义 `IRemoteProgressTransport`（Supabase / PostgreSQL） | `createAdapters({ progressTransport })` |
| `ICodeRunner` | `MockCodeRunner` | `RemoteSandboxRunner`；浏览器 WASM 运行器经 `CompositeCodeRunner` 按语言路由 | `VITE_CODE_RUNNER=remote` + `VITE_CODE_RUNNER_ENDPOINT` |

所有适配器错误统一为 `AdapterError(code, message, details)`，code ∈ `NOT_FOUND / INVALID_DATA / VERSION_MISMATCH / NETWORK / TIMEOUT / ABORTED / STORAGE / UNSUPPORTED / CONFIG`。

## 12. 阶段 2：应用接线与 UI 约定（已实现）

**接线**

- `src/main.tsx`：`createBrowserAdapters()`（即 `createAdapters({ config: readAdapterConfig(import.meta.env), localContent: createViteContentSource(), contentValidation: DEV ? 'strict' : 'trust' })`）→ `AdaptersContext` → `CatalogProvider`（加载目录并构建 `ICatalogIndex`）→ `RouterProvider`。
- 进度 Hook：`useProgressSnapshot()` = `useSyncExternalStore(progress.subscribe, progress.getSnapshot)`；自检勾选走 `progress.toggleChecklistItem`，全部勾选自动完成，目录树、路线页、首页同步更新。
- 主题：`light / dark / system` 存于 `localStorage['codeatlas:theme']`，`index.html` 首帧脚本与 `app/theme.ts` 使用同一规则。

**URL 状态**

| 参数 | 含义 | 规则 |
| --- | --- | --- |
| `track` | `mvp` / `full` | 全局参数，站内跳转自动携带（`AppLink` / `buildTo`） |
| `lang` | `all` / `zh` / `en` | 全局参数，站内跳转自动携带；控制资料卡片与搜索的语言筛选 |
| `subject` | 学科 ID | 聚合页筛选；`/learn/:subjectId` 路由中的学科优先 |
| `q` | 搜索关键词 | 聚合页内是关键词筛选；其他页面是搜索面板关键词，带 `?q=` 打开链接会自动展开搜索面板 |
| `view` | `cards` / `table` | 学科路线页视图 |

- 默认值不写入 URL（`track=mvp`、`lang=all` 等），保持分享链接简短。
- 页内锚点用 `AnchorLink`（保留路径与查询参数，只替换 hash）；`ScrollManager` 负责跨页定位与布局变化后的重新对齐。
- 吸顶栏高度只由 `html { scroll-padding-top }` 预留，元素上不要再加 `scroll-margin`，否则偏移会叠加。

**知识页**

- 固定区块 id：`lesson-explain / lesson-pitfalls / lesson-code / lesson-resources / lesson-cases / lesson-checklist`，阶段 4 增加 `lesson-notes`；正文 H2/H3 的 slug 预先占用这些 id，冲突时自动加后缀。
- 页内大纲（`buildLessonOutline`）同时驱动右侧目录与左侧目录树中当前知识点下方的锚点。
- `:::deep-dive` 在 MVP 轨道默认收起、Full 轨道默认展开；`:::tip` / `:::warning` 渲染为提示框；未注册的行内指令原样显示为文本。
- 视频：默认只渲染信息卡片（作者、`[中]/[英]`、建议片段、外链按钮）；只有人工核验过的具体视频直链（`resolveEmbedUrl`）且浏览器在线时，才提供“展开内嵌播放”，iframe 在点击后才创建；配置了 `localVideoPath` 时提供离线播放。
- 搜索：`buildSearchDocuments`（知识点、代码片段、速查条目、案例、资料）在搜索面板打开时构建；已发布正文的 H2/H3 经 `loadAllArticles()` 懒加载后补充。轨道筛选默认跟随当前轨道，无结果时提示切换到全部轨道可见的条数。

## 13. 阶段 3：全量索引数据与内容校验（已实现）

**体量（`npm run validate` 实测）**

| 学科 | 模块（MVP / Full） | 知识点 | MVP 知识点 | 代码片段 | 案例（MVP / Full） | 速查表 | 资料（已核验 / 待回填） |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Python | 11（8 / 3） | 45 | 19 | 98 | 7（4 / 3） | 9 组 / 25 条 | 24 / 49 |
| SQL | 9（5 / 4） | 38 | 14 | 109 | 5（2 / 3） | 7 组 / 25 条 | 12 / 20 |

**内容约定**

- 每个知识点在正文发布前就有完整页面：一句话结论、避坑（≥1）、代码示例（按需使用 bad / good 对照或方言 tabs）、视频与文档资料、自检清单（2-3 条）、关联案例。
- 代码示例的预设输出（`preset`）都是真实运行结果，不是手写的期望值：SQL 示例在 SQLite 上逐条执行并与预设表格比对（PostgreSQL / MySQL 专属写法单独标注方言 tab）；Python 标准库示例由本机 Python 实际运行核对。
- SQL 示例共用两套数据：`orders.sql`（单表，单表查询与聚合模块使用）与 `shop.sql`（客户、商品、订单、订单明细四表，连接及之后的模块与案例使用），建表脚本只在 `content/sql/datasets.ts` 维护一份。
- 资料：官方文档、官方站点等稳定入口标 `verified`；具体某集视频一律 `needs_link` + 精确 `searchQuery`（如 `Corey Schafer Python Decorators`），页面上的按钮打开平台搜索页，不出现任何编造的 BV 号或 Video ID。

**`npm run validate` 的五道关**（`scripts/validate/content-validation.ts`，纯函数，单元测试覆盖）

1. 契约：每个内容包通过 Zod Schema（字段、ID 格式、占位写法、防幻觉规则、自检条数……）。
2. 完整性：`subject / module / lesson / slug / case / resource / snippet` 全站唯一；`prerequisites`、`caseIds`、`relatedLessonIds`、资料引用全部存在；前置依赖无环；双轨规则自洽；警告同样要求为 0。
3. 正文：`published` 知识点的 Markdown 存在、含 H2，指令已注册，站内链接与锚点可达。
4. 资料：`verified` 必须有合法直链且不是搜索页；`needs_link` 必须有非空且精确的 `searchQuery`；同一资料的链接与搜索词不重复。
5. 体量：已登记底线的学科（`scripts/validate/baselines.ts`）模块数、知识点数、MVP 知识点数不得低于底线。

任一关出现错误，进程以退出码 1 结束；`npm run build` 前置执行 validate，因此不合规的内容无法产出 dist。

## 14. 阶段 4：生产级样板课程与进度闭环（已实现）

**样板课程**（作为后续批量编写正文的质量基线）

| 知识点 | 正文 | 对比代码（bad / good） | 关联案例（双向） |
| --- | --- | --- | --- |
| `py-dict-set` 字典与集合 | `python/articles/py-dict-set.md` | 直接累加报 KeyError / `get` 与 `Counter` | `py-case-ticket-keywords` |
| `py-pathlib-files` pathlib：路径处理与文件读写 | `python/articles/py-pathlib-files.md` | 手动 open / close / `with` + `encoding` | `py-case-log-archive` |
| `py-exceptions` 异常处理 | `python/articles/py-exceptions.md` | 裸 `except` / 捕获具体异常 | `py-case-log-archive` |
| `sql-group-by` GROUP BY 与 HAVING | `sql/articles/sql-group-by.md` | 在 WHERE 中使用聚合 / HAVING | `sql-case-city-sales` |
| `sql-inner-join` INNER JOIN | `sql/articles/sql-inner-join.md` | 阶段 4 新增：逗号连接漏写条件 / `JOIN … ON` | `sql-case-customer-orders` |
| `sql-left-join` LEFT JOIN | `sql/articles/sql-left-join.md` | 条件写在 WHERE / 条件写在 ON | `sql-case-customer-orders` |

“生产级”的标准写成了测试（`scripts/validate/__tests__/sample-lessons.test.ts`），内容改动掉出标准时直接报出缺了什么：

- `published` 且为 `core` 知识点（同时属于两条路线：`:::deep-dive` 在 MVP 中折叠、在 Full 中展开）；
- 正文至少 4 个 H2、至少一张表格、恰好一个 `:::deep-dive`、至少一个 `:::tip` / `:::warning`；
- 至少一组 bad / good 对比代码，正文中引用的 `#snippet-…` 锚点全部存在；
- 视频 ≥ 1、文档资料 ≥ 1、避坑 ≥ 2、自检 2-3 条；
- 案例 ≥ 1，案例的 `relatedLessonIds` 反向包含该知识点，案例属于 MVP 路线，正文中有指向案例页的链接。

**正文中的代码同样是真实运行结果**

- Python：正文里每个 ```` ```python ```` 代码块都在独立的临时目录中用 Python 3.14 实际运行；紧随其后的 ```` ```text ```` 块就是它的标准输出（报错示例比对 Traceback 的最后一行）。
- SQL：每个 ```` ```sql ```` 代码块都在 SQLite 中基于 `orders` 或 `shop` 示例库执行；紧随其后的 Markdown 表格就是结果，逐列逐行比对（`NULL` 表示空值，`(0 行)` 表示空结果，`EXPLAIN QUERY PLAN` 比对 `detail` 列）。只在 PostgreSQL / MySQL 中成立的行为写在表格或正文中说明，不作为可执行代码块出现。

**进度闭环**

| 能力 | 入口 | 实现 |
| --- | --- | --- |
| 双轨进度统计 | 学习记录页 `/progress`、首页、学科路线页、目录树 | `features/progress/progress-overview.ts › buildSubjectProgress`：两条路线的 lessonId 集合 × 同一份快照，只在显示时区分轨道 |
| 最近学习 | 学习记录页 | `listRecentLessons`：按访问时间倒序，跳过目录中已不存在的知识点 |
| 收藏 | 知识点页标题旁、案例详情页 | `components/progress/BookmarkButton.tsx`；学习记录页的 `listBookmarkEntries` 可以解析知识点、案例、资料、代码片段、速查条目五类收藏，目标已下线时保留条目但不给链接 |
| 笔记 | 知识点页底部 `#lesson-notes` | `components/progress/LessonNotes.tsx`：`Ctrl/Cmd + Enter` 保存，内容清空即删除；其他标签页更新时，没有本地修改的草稿会自动跟随 |
| 导出 | 学习记录页“导出 JSON 备份” | `progress.exportBackup()` → `serializeBackup` → `Blob` 下载，文件名 `codeatlas-progress-YYYY-MM-DD.json` |
| 导入 | 学习记录页“从备份恢复” | 读取文件（> 5 MB 直接拒绝）→ `parseBackup` 预览（导出时间与各类条数）→ 选择合并 / 覆盖 → `progress.importBackup(text, mode)` → 逐类显示新增 / 更新 / 未变 / 移除；`AdapterError` 的信息与明细原样展示，本地数据不变 |
| 清空 | 学习记录页底部 | 两步确认后 `progress.reset()` |
| 存储告警 | 全站顶部提示条 | `main.tsx` 把适配器的 `onError` 接到 `app/notices.ts`（相同消息去重、可逐条关闭），`AppNoticeBar` 渲染并链接到学习记录页的“备份与恢复”区块 |

**本阶段的验收记录**

- 门禁：`npx tsc --noEmit`、`npm run validate`（0 错误 / 0 警告）、`npm test`（14 个测试文件 / 117 项）、`npm run build`（无警告），`npm ls pyodide sql.js` 为空。
- 浏览器（生产构建）：MVP 中标记完成 → 切到 Full 仍为完成、DeepDive 自动展开；收藏与笔记出现在学习记录页；合并导入与覆盖导入的统计正确；结构不对的文件被拒绝且本地数据不变；清空两步确认；写入损坏数据后以空进度启动并显示提示条；6 篇样板课程在两条路线下均无控制台错误；375 px 宽度下学习记录页与知识页均无横向溢出。

## 15. 阶段 5：学科模板、脚手架与运行部署（已实现）

**新增学科 = 新增一个目录**（操作步骤见 [HOW_TO_ADD_SUBJECT.md](../HOW_TO_ADD_SUBJECT.md)，部署见 [DEPLOYMENT.md](DEPLOYMENT.md)）

```text
npm run new:subject -- --id git --name Git --icon GitBranch --language bash
  1. 加载 content/ 并完整校验现有内容（有错误则不继续）
  2. 检查参数：ID 格式、目录与学科 ID 未被占用、ID 前缀未被任何实体使用、图标已注册、语言在支持列表中
  3. 读取 content/_template-subject/，改写学科 ID（'template'、template/articles/、/learn/template）
     与实体 ID 前缀（tpl- → git-，含 res-tpl-、#snippet-tpl-、正文文件名），写入名称、图标、排序与默认语言
  4. 写入 content/git/，动态加载新内容包，连同全部现有内容执行与 npm run validate 相同的校验
  5. 出现任何错误：删除 content/git/ 并列出问题；否则打印生成的文件、提醒与下一步
```

**模板的设计**

- 模板本身就是一个能通过校验的内容包（单元测试把它与 Python、SQL 放在一起校验：0 个错误），因此不存在“模板过期、生成出来就报错”的问题；
- 模板覆盖全部内容类型：mvp 与 full 两个模块、已发布与未发布的知识点、单块 / 对比两种代码布局、带真实预设输出的代码示例、mvp 案例、core 与 advanced 速查条目、verified 与 needs_link 两种资料；
- 示例内容本身就是作者指南：三个知识点分别讲知识页结构与正文写法、资料防幻觉规则、图标与代码语言；案例让作者用资料 Schema 修正三条不合规的资料。所有带预设输出的 TypeScript 代码都实际运行过，生成后的学科同样逐字一致；
- 模板文本带“【模板】”标记。`npm run validate` 对仍有标记的学科给出一条警告（统计剩余处数，不阻断本地构建）；`--strict` 与 GitHub Pages 工作流会因此失败，防止模板示例被发布。

**校验新增的两条提醒**（`content-validation.ts`，均为 warning）

| 提醒 | 触发条件 |
| --- | --- |
| 图标未注册 | `subject.icon` 不在 `src/components/ui/subject-icons.ts` 中：页面不会出错，只会显示默认图标，作者很难注意到 |
| 模板示例文本 | 内容包或其正文中仍有“【模板】”标记 |

**运行与部署**

- Hash 路由 + 相对 `base`：同一份 `dist/` 可以 `npm run serve` 离线打开，或原样部署到 Vercel、Cloudflare Pages、GitHub Pages 子路径与任意静态托管，不需要重写规则；
- `.github/workflows/deploy-pages.yml`：`npm ci` → `npm test` → `npm run validate -- --strict` → `npm run build` → 发布；
- Node.js 版本：依赖的实际要求是 Vitest 5 ≥ 22.12、React Router 8 ≥ 22.22，`engines` 修正为 `^22.22.0 || ^24.0.0 || >=26.0.0`，`.nvmrc` 指定 CI 与托管平台使用 24；
- `VITE_BASE` 此前只能通过进程环境变量设置（Vite 加载配置时尚未读取 `.env` 文件），现改用 `loadEnv`，写在 `.env.local` 中同样生效（三种方式均已实测）。

**本阶段的验收记录**

- 门禁：`npx tsc --noEmit`、`npm run validate`、`npm test`、`npm run build` 全部通过；`npm ls pyodide sql.js` 为空。
- 实际跑通“接入第 3 个学科”：`npm run new:subject -- --id git --name Git --icon GitBranch --language bash` 约 2.5 秒完成；`npm run build` 通过，Git 单独打包为 `content-git-*.js`；生产构建中 Git 出现在顶栏、首页、目录树、路线页（MVP 2 个 / Full 3 个知识点）、知识页（DeepDive 在 MVP 折叠、Full 展开）、搜索、速查表（MVP 3 条 / Full 4 条）、实战项目、资源中心与学习记录页；开发服务器运行时生成学科无需重启即出现，删除后自动消失且旧网址显示“页面不存在”；全程无控制台错误，页面发出的请求全部指向本机。验收后已删除 `content/git/`，交付的网站仍只包含 Python 与 SQL。
- 脚手架的错误路径：非法 ID、空名称、已被占用的前缀、未注册图标、不支持的语言、非法排序、已存在的学科与未知参数都会被拒绝且不写入任何文件。
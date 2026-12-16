# CodeAtlas 编程学习知识库

本地离线优先、可一键静态部署的编程学习知识库，首发 **Python** 与 **SQL**，支持“最小要求（MVP）/ 全知识体系”双轨学习。

- **双轨学习**：最小要求路线只保留能立刻上手的核心知识点，全知识路线覆盖原理、工程化与第三方库生态；两条路线共用一份学习进度。
- **四维索引**：可折叠的多级目录、`Ctrl/Cmd + K` 离线搜索、学科路线页（卡片 / 表格视图），以及速查表、实战项目、资源中心三个聚合页。
- **离线可用**：构建产物不依赖任何外部 CDN；视频默认显示为信息卡片，只在点击后才加载外部播放器。
- **内容可扩展**：一个学科就是 `content/` 下的一个目录，新增学科不需要修改任何页面组件。

[在线学习](https://oven47666.github.io/codeatlas/) · [课程内容审阅（交互版）](https://oven47666.github.io/codeatlas/CodeAtlas-review.html) · [审阅报告（Markdown）](public/CodeAtlas-review.md)

技术栈：Vite + React 19 + TypeScript（strict）+ Tailwind CSS 4 + Zod + Fuse.js + Shiki + lucide-react。

## 快速开始

需要 Node.js `^22.22.0`、`^24` 或 `>=26`。

```bash
npm ci           # 安装依赖（只有这一步需要联网）
npm run dev      # 开发服务器：http://localhost:5173
```

离线预览生产构建：

```bash
npm run build    # 内容校验 + 类型检查 + 构建，输出到 dist/
npm run serve    # 托管 dist/：http://localhost:3000（等同于 npx serve dist，无需联网）
```

请通过 HTTP 服务器打开 `dist/`，不要直接双击 `dist/index.html`（浏览器禁止 `file://` 页面加载模块脚本）。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 开发服务器，修改内容后自动刷新 |
| `npm run build` | 内容校验 → 类型检查 → 生产构建；内容有错误时不会产出 `dist/` |
| `npm run serve` / `npm run preview` | 离线预览构建产物（端口 3000 / 4173） |
| `npm run validate` | 内容校验：ID 唯一、引用无死链、正文链接与锚点、资料防幻觉规则、学科体量底线 |
| `npm run validate -- --strict` | 警告也视为失败，CI 中使用 |
| `npm run new:subject -- --id git --name Git --icon GitBranch --language bash` | 用学科模板生成新学科 |
| `npm run typecheck` | TypeScript 严格模式检查 |
| `npm test` | 单元测试：契约、适配器、内容校验、学科脚手架与界面逻辑 |

## 部署

`dist/` 是纯静态网站，使用 Hash 路由与相对路径，部署在域名根路径或任意子路径下都不需要重写规则。

| 平台 | 做法 |
| --- | --- |
| Vercel | 导入仓库，框架预设自动识别为 Vite，直接部署 |
| Cloudflare Pages | 连接仓库，构建命令 `npm run build`，输出目录 `dist` |
| GitHub Pages | Settings → Pages → Source 选 GitHub Actions，推送到 `main` 即由 `.github/workflows/deploy-pages.yml` 测试、严格校验并发布 |
| 其他静态托管 / Nginx | 上传 `dist/` 的全部内容 |

详细步骤、缓存建议与构建时环境变量见 [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)。

## 接入新学科

```bash
npm run new:subject -- --id git --name Git --icon GitBranch --language bash
npm run dev
```

几秒钟后 Git 就会出现在导航、搜索、路线页、三个聚合页与学习记录页中，`src/` 下不需要任何改动。生成的学科带有一套可以直接运行的示例内容，同时讲解每个字段怎么写；把带“【模板】”标记的示例替换为真实课程后即可发布。完整流程见 [HOW_TO_ADD_SUBJECT.md](HOW_TO_ADD_SUBJECT.md)。

## 学习记录与备份

学习状态、自检勾选、收藏与笔记都按知识点只存一份，保存在浏览器的 `localStorage` 中，不会上传到任何服务器；在“最小要求”路线中完成的知识点，切换到“全知识”路线后同样显示为已完成。顶栏的 **学习记录** 页汇总两条路线的进度、最近学习、收藏与笔记，并提供：

- **导出 JSON 备份**：生成 `codeatlas-progress-YYYY-MM-DD.json`；
- **从备份恢复**：先校验并预览备份内容，再选择“合并”（逐条保留较新的记录）或“覆盖”（完整替换），导入后显示逐类的新增 / 更新 / 未变 / 移除统计；文件不合法时不会改动任何数据；
- **清空学习记录**：两步确认。

学习记录按网址来源（协议 + 域名 + 端口）分开保存：`npm run dev`、`npm run serve` 与部署后的网站各有一份。换地址或换设备时，导出备份再导入即可。

本地数据损坏或浏览器禁止写入时，页面顶部会出现提示，原始数据另存为 `codeatlas:progress:v1:corrupt:<时间>`，不会白屏。

## 项目结构

```text
content/                  课程内容（与引擎解耦，目录即注册）
├── python/  sql/         学科内容包：subject、lessons、articles、cases、cheatsheets、resources
└── _template-subject/    学科模板（以 _ 开头，不会被注册）
src/                      引擎：类型与 Zod 契约、适配器、领域规则、页面与组件
scripts/                  npm run validate 与 npm run new:subject
docs/                     架构设计、部署指南
```

## 开发进度

| 阶段 | 内容 | 状态 |
| --- | --- | --- |
| 1 | 架构与契约：目录规划、依赖、类型模型与 Zod Schema、适配器接口与本地 / Mock 实现 | ✅ 已完成 |
| 2 | 脚手架与核心 UI：布局、双轨切换、树导航、`Ctrl/Cmd + K` 搜索、路由、URL 同步、主题、三大聚合页骨架 | ✅ 已完成 |
| 3 | Python / SQL 全量索引数据、速查表、资料库与 `npm run validate` | ✅ 已完成 |
| 4 | 生产级样板课程（Python、SQL 各 3 篇）与进度闭环：学习记录页、收藏、笔记、JSON 导入 / 导出 | ✅ 已完成 |
| 5 | 运行与部署指南、学科模板、`npm run new:subject` 脚手架与扩展文档 | ✅ 已完成 |

## 文档

- [运行与部署指南](docs/DEPLOYMENT.md)：本地离线运行、Vercel / Cloudflare Pages / GitHub Pages 部署、环境变量、常见问题。
- [接入新学科](HOW_TO_ADD_SUBJECT.md)：3 分钟接入第 3 个学科，以及把模板替换为真实课程的完整说明。
- [架构与契约设计](docs/ARCHITECTURE.md)：目录树、依赖清单、分层、关键设计决策、双轨与进度规则、防幻觉与校验规则。
- 环境变量模板：[.env.example](.env.example)，全部留空即为 100% 本地离线模式。

# 运行与部署指南

CodeAtlas 是纯静态单页应用：`npm run build` 生成的 `dist/` 就是完整网站，没有服务端运行时、没有数据库，也不依赖任何外部 CDN。同一份 `dist/` 可以在本机离线打开，也可以原样上传到任意静态托管。

## 1. 环境要求

| 项目 | 要求 |
| --- | --- |
| Node.js | `^22.22.0`、`^24` 或 `>=26`（见 `package.json` 的 `engines`）；仓库根目录的 `.nvmrc` 指定 CI 与托管平台使用 24 |
| npm | 随 Node.js 安装即可 |
| 网络 | 只有首次安装依赖时需要；之后开发、构建、预览全部离线完成 |

版本下限来自依赖本身：Vitest 5 要求 Node.js 22.12 及以上，React Router 8 要求 22.22 及以上。

## 2. 本地运行

### 2.1 开发模式

```bash
npm ci          # 按 package-lock.json 安装依赖（首次需要联网）
npm run dev     # http://localhost:5173，修改内容后页面自动刷新
```

### 2.2 离线预览生产构建

```bash
npm run build   # 内容校验 → 类型检查 → 构建，输出 dist/
npm run serve   # 用项目内安装的 serve 托管 dist/，默认 http://localhost:3000
```

- `npm run serve` 等同于 `npx serve dist`：`serve` 已作为开发依赖安装在 `node_modules` 中，运行时不需要联网。指定端口：`npm run serve -- -l 8080`。
- 也可以用 `npm run preview`（Vite 自带的预览服务器，默认 http://localhost:4173）。
- 构建产物不引用任何外部脚本、样式或字体：文章、代码高亮语言包、搜索索引与各页面都打包在 `dist/assets/` 中按需加载。在阶段 5 的验收中，依次打开知识页、速查表、实战项目、资源中心与学习记录页，浏览器发出的请求全部指向本机。

> [!WARNING]
> 不要直接双击 `dist/index.html`：浏览器禁止 `file://` 页面加载 ES 模块脚本，直接打开会是空白页。请使用上面的 `npm run serve` 或 `npm run preview`，或者把 `dist/` 放到任意 HTTP 服务器上。

### 2.3 学习记录存在哪里

学习进度、自检勾选、收藏与笔记保存在浏览器的 `localStorage` 中，**按网址来源（协议 + 域名 + 端口）分开保存**：

| 打开方式 | 网址来源 | 学习记录 |
| --- | --- | --- |
| `npm run dev` | `http://localhost:5173` | 一份 |
| `npm run serve` | `http://localhost:3000` | 另一份 |
| 部署后的网站 | 例如 `https://<用户名>.github.io` | 又一份 |

换端口、换域名或换设备时，在顶栏 **学习记录** 页导出 JSON 备份，再到新地址导入即可（支持合并与覆盖两种方式）。

## 3. 部署到静态托管

所有平台使用相同的三项设置：

| 设置 | 值 |
| --- | --- |
| 构建命令 | `npm run build` |
| 输出目录 | `dist` |
| Node.js 版本 | 24（读取 `.nvmrc`，或在平台设置中选择） |

站点使用 **Hash 路由**（网址形如 `/#/learn/python/uv-venv`）与**相对资源路径**（`base: './'`），因此：

- 不需要配置“所有路径回退到 index.html”的重写规则，刷新任何页面都不会 404；
- 部署在域名根路径或任意子路径（例如 GitHub Pages 的 `/<仓库名>/`）下都无需修改配置。

`npm run build` 会先执行 `npm run validate`：内容有错误时构建失败，不会把有问题的内容发布出去。

### 3.1 Vercel

1. 把项目推送到 GitHub、GitLab 或 Bitbucket。
2. 在 Vercel 控制台新建项目并导入仓库。框架预设会识别为 **Vite**，构建命令 `npm run build`、输出目录 `dist` 与默认值一致，直接部署即可。
3. Node.js 版本：Vercel 会参考 `package.json` 的 `engines` 字段；如需固定，在项目设置的 Node.js Version 中选择 24.x。

仓库中不需要 `vercel.json`。

### 3.2 Cloudflare Pages

1. 在 Cloudflare 控制台的 **Workers & Pages** 中创建 Pages 项目并连接 Git 仓库。
2. 框架预设可以选 **None**，然后手动填写：构建命令 `npm run build`，构建输出目录 `dist`。
3. Node.js 版本从仓库根目录的 `.nvmrc` 读取；也可以在项目的环境变量中设置 `NODE_VERSION=24`。

不想连接 Git 仓库时，可以在本机执行 `npm run build`，再在创建 Pages 项目时选择直接上传（Direct Upload），把 `dist/` 文件夹拖进去。

### 3.3 GitHub Pages

仓库已自带部署工作流 `.github/workflows/deploy-pages.yml`：

1. 在仓库 **Settings → Pages** 中，把 **Source** 设为 **GitHub Actions**。
2. 推送到 `main` 分支（或在 Actions 页面手动运行 “Deploy to GitHub Pages”）。
3. 完成后访问 `https://<用户名>.github.io/<仓库名>/`。

工作流依次执行：`npm ci` → `npm test` → `npm run validate -- --strict` → `npm run build` → 上传并发布 `dist/`。其中 `--strict` 会把警告也视为失败，例如新学科中还有未替换的“【模板】”示例文本时不会发布。工作流使用 GitHub 官方的 `actions/checkout`、`actions/setup-node`、`actions/configure-pages`、`actions/upload-pages-artifact` 与 `actions/deploy-pages`，版本号可按需升级。

### 3.4 其他静态托管与自建服务器

Netlify、对象存储（OSS / COS / S3）、Nginx 等任意能托管静态文件的服务都可以：上传 `dist/` 目录的全部内容即可，同样不需要重写规则。

`dist/assets/` 中的文件名带内容哈希，可以长期缓存；`index.html` 应当每次重新验证，这样发布新版本后用户立即能拿到新内容。以 Nginx 为例：

```nginx
server {
    listen 80;
    server_name learn.example.com;
    root /var/www/codeatlas/dist;
    index index.html;

    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    location = /index.html {
        add_header Cache-Control "no-cache";
    }
}
```

## 4. 构建时环境变量

所有变量都在**构建时**写入产物（Vite 的 `import.meta.env`），因此要在执行 `npm run build` 之前设置：本地写在 `.env.local`（不会提交到 Git），托管平台写在项目的环境变量设置中。全部留空即为默认的 100% 本地离线模式，模板见 `.env.example`。

| 变量 | 默认值 | 作用 |
| --- | --- | --- |
| `VITE_BASE` | `./` | 静态资源路径前缀。只有把资源挂到独立的 CDN 前缀时才需要改成绝对地址，例如 `https://cdn.example.com/codeatlas/` |
| `VITE_CONTENT_SOURCE` | `local` | `remote` 时从远程读取内容（`{base}/catalog.json` 与 `{base}/articles/…`） |
| `VITE_CONTENT_API_BASE` | 空 | `VITE_CONTENT_SOURCE=remote` 时必填 |
| `VITE_CODE_RUNNER` | `mock` | `remote` 时把代码提交到远程判题沙盒执行；默认只回放预设输出，不执行任何代码 |
| `VITE_CODE_RUNNER_ENDPOINT` | 空 | `VITE_CODE_RUNNER=remote` 时必填 |

## 5. 联网扩展（预留接口）

当前版本不需要任何后端。架构中已经预留了以下适配器，接入时不需要修改页面组件（详见 [ARCHITECTURE.md 第 11 节](ARCHITECTURE.md#11-适配器一览)）：

| 需求 | 接口 | 预留实现 |
| --- | --- | --- |
| 账号体系与多设备同步学习记录（Supabase / PostgreSQL） | `IProgressStore` | `CloudSyncProgressStore` + 自定义 `IRemoteProgressTransport` |
| 内容与站点分离发布（CDN 上的内容包） | `IContentProvider` | `RemoteApiProvider` |
| 真正执行学习者的代码 | `ICodeRunner` | `RemoteSandboxRunner`，或经 `CompositeCodeRunner` 按语言接入浏览器内 WASM 运行器 |

## 6. 常见问题

**构建失败并提示“校验失败”**
在本机运行 `npm run validate`，报告会精确到文件、实体与字段。修复后重新提交即可。

**GitHub Pages 工作流在 “Validate content (strict)” 步骤失败**
说明内容有警告（`npm run build` 只拦截错误，工作流还会拦截警告）。在本机运行 `npm run validate -- --strict` 查看是哪一条；最常见的是新学科中还有未替换的“【模板】”示例文本。

**部署后打开是空白页**
确认上传的是 `dist/` 目录里的内容而不是项目根目录，并且没有把 `VITE_BASE` 设成与实际部署路径不符的绝对地址。浏览器开发者工具的 Network 面板中，`assets/` 下的文件应当全部返回 200。

**换了域名后学习记录不见了**
学习记录按网址来源保存在浏览器中（见 2.3 节）。在旧地址导出 JSON 备份，到新地址导入即可。

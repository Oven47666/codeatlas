import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Vite 配置（纯静态 SPA，无任何 Node 服务端运行时依赖）。
 *
 * - 路由采用 Hash 模式（`#/learn/python/...`），资源路径默认相对（`./`）：
 *   同一份 dist/ 可以直接 `npx serve dist`、部署到 Vercel / Cloudflare Pages 根路径，
 *   或部署到 GitHub Pages 的 `/<仓库名>/` 子路径，全部无需改配置、无需 404 回退规则。
 * - VITE_BASE：如需绝对路径（例如挂到 CDN 前缀下）再覆盖；可以写在环境变量或 .env.local 中
 *   （Vite 加载配置时还没有读取 .env 文件，因此这里用 loadEnv 显式读取）。
 * - `@` 指向引擎代码 src/，`@content` 指向与引擎解耦的内容目录 content/。
 * - 分包：每个学科内容包单独成一个 chunk（content-<目录名>），启动即用的框架库单独成 vendor-react / vendor-zod。
 *   内容更新时只有对应学科的 chunk 哈希变化，框架库缓存不失效。
 */
const CONTENT_DIR = fileURLToPath(new URL('./content/', import.meta.url)).replaceAll('\\', '/');

/** 学科内容包的分包名；正文 Markdown 按需懒加载，不并入启动 chunk。 */
function contentChunkName(moduleId: string): string | null {
  const id = moduleId.replaceAll('\\', '/');
  if (!id.startsWith(CONTENT_DIR) || /\.md(\?|$)/.test(id)) return null;
  const subjectDir = id.slice(CONTENT_DIR.length).split('/')[0];
  return subjectDir && !subjectDir.startsWith('_') ? `content-${subjectDir}` : null;
}

export default defineConfig(({ mode }) => ({
  base: loadEnv(mode, process.cwd(), 'VITE_').VITE_BASE || './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@content': fileURLToPath(new URL('./content', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    // Shiki 语法包按语言拆成独立 chunk，单个 chunk 的体积提示阈值相应放宽。
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: contentChunkName, priority: 3 },
            // 只收启动时就会加载的库；Shiki 语法包等懒加载依赖保持各自的 chunk。
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/, priority: 2 },
            { name: 'vendor-zod', test: /node_modules[\\/]zod[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
}));

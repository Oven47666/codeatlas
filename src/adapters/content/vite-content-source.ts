import type { ILocalContentSource } from './local-static-provider';

/**
 * 学科自动注册（仅在 Vite 环境可用）：
 * - 扫描 `content/<subjectId>/index.ts`，以 `_` 开头的目录（如 `_template-subject`）不注册；
 * - 内容包索引数据随主包加载（体积小、离线可用），Markdown 正文按需懒加载为独立 chunk。
 *
 * 新增学科只需新建目录，无需修改任何引擎或页面代码。
 */
export function createViteContentSource(): ILocalContentSource {
  const packageModules = import.meta.glob<{ default: unknown }>(['/content/*/index.ts', '!/content/_*/index.ts'], {
    eager: true,
  });
  const articleModules = import.meta.glob<string>(['/content/*/articles/*.md', '!/content/_*/**'], {
    query: '?raw',
    import: 'default',
  });

  const packages = Object.keys(packageModules)
    .sort()
    .map((path) => packageModules[path]?.default);

  const articleLoaders: Record<string, () => Promise<string>> = {};
  for (const [path, loader] of Object.entries(articleModules)) {
    articleLoaders[path.replace(/^\/content\//, '')] = loader;
  }

  return { packages, articleLoaders };
}

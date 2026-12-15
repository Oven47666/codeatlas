import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { IPackageSource, IValidationIssue } from './content-validation';

/**
 * 从磁盘加载 content/ 目录：`npm run validate` 与 `npm run new:subject` 共用。
 *
 * 扫描规则与网站的自动注册（src/adapters/content/vite-content-source.ts）完全一致：
 * `content/<目录>/index.ts` 即一个学科，以 `_` 开头的目录（例如 `_template-subject`）跳过。
 */
export interface ILoadedContent {
  sources: IPackageSource[];
  /** 键为相对 content/ 的路径，例如 `python/articles/py-uv-venv.md`。 */
  articles: Map<string, string>;
  /** 按规则跳过的目录（以 `_` 开头）。 */
  skipped: string[];
  loadIssues: IValidationIssue[];
}

/** 读取某个学科目录下的全部正文，键为相对 content/ 的路径。 */
export function readSubjectArticles(contentDir: string, dir: string, into: Map<string, string> = new Map()): Map<string, string> {
  const articleDir = join(contentDir, dir, 'articles');
  if (!existsSync(articleDir)) return into;
  for (const file of readdirSync(articleDir).filter((name) => name.endsWith('.md')).sort()) {
    into.set(`${dir}/articles/${file}`, readFileSync(join(articleDir, file), 'utf8'));
  }
  return into;
}

/** 动态加载一个内容包的默认导出。 */
export async function importPackage(indexFile: string): Promise<unknown> {
  const module = (await import(pathToFileURL(indexFile).href)) as { default?: unknown };
  return module.default;
}

export async function loadContent(contentDir: string): Promise<ILoadedContent> {
  const sources: IPackageSource[] = [];
  const articles = new Map<string, string>();
  const skipped: string[] = [];
  const loadIssues: IValidationIssue[] = [];

  const dirs = readdirSync(contentDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  for (const dir of dirs) {
    if (dir.startsWith('_')) {
      skipped.push(dir);
      continue;
    }
    const indexFile = join(contentDir, dir, 'index.ts');
    if (!existsSync(indexFile)) {
      loadIssues.push({
        severity: 'warning',
        stage: 'package',
        file: `content/${dir}/`,
        location: '目录',
        message: '缺少 index.ts，这个目录不会被注册为学科',
      });
      continue;
    }
    try {
      sources.push({ dir, value: await importPackage(indexFile) });
    } catch (error) {
      loadIssues.push({
        severity: 'error',
        stage: 'package',
        file: `content/${dir}/index.ts`,
        location: '加载',
        message: `无法加载内容包：${error instanceof Error ? error.message : String(error)}`,
      });
    }
    readSubjectArticles(contentDir, dir, articles);
  }

  return { sources, articles, skipped, loadIssues };
}

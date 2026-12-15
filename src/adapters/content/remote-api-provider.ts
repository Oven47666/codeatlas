import { z } from 'zod';
import { CATALOG_SCHEMA_VERSION } from '../../types';
import type { IContentCatalog, ILesson, ILessonArticle, LessonId } from '../../types';
import { contentCatalogSchema } from '../../types/schemas/catalog.schema';
import { AdapterError, formatZodIssues } from '../shared/errors';
import { fetchJson, fetchText, joinUrl, type FetchLike } from '../shared/http';
import type { IContentProvider } from './content-provider';

export interface IRemoteApiProviderOptions {
  /** 远程内容根地址，例如 `https://cdn.example.com/codeatlas`。 */
  baseUrl: string;
  timeoutMs?: number;
  fetchImpl?: FetchLike;
  headers?: Readonly<Record<string, string>>;
}

/**
 * 预留：远程内容提供者。远端只需托管与本地同构的静态文件即可（任意 CDN / 对象存储 / API 网关）：
 *
 *   GET {baseUrl}/catalog.json                 → IContentCatalog（全量 Zod 校验 + 引用完整性检查）
 *   GET {baseUrl}/articles/{lesson.contentPath} → text/markdown
 *
 * 正文是纯 Markdown 数据而非可执行代码，远程内容无法在浏览器中注入脚本。
 */
export class RemoteApiProvider implements IContentProvider {
  readonly kind = 'remote-api' as const;
  private readonly options: IRemoteApiProviderOptions;
  private catalog: Promise<{ catalog: IContentCatalog; lessonById: ReadonlyMap<LessonId, ILesson> }> | null = null;
  private readonly articleCache = new Map<LessonId, Promise<ILessonArticle | null>>();

  constructor(options: IRemoteApiProviderOptions) {
    this.options = options;
  }

  async loadCatalog(): Promise<IContentCatalog> {
    return (await this.load()).catalog;
  }

  loadArticle(lessonId: LessonId): Promise<ILessonArticle | null> {
    let pending = this.articleCache.get(lessonId);
    if (!pending) {
      pending = this.fetchArticle(lessonId);
      this.articleCache.set(lessonId, pending);
      pending.catch(() => this.articleCache.delete(lessonId));
    }
    return pending;
  }

  async loadAllArticles(): Promise<ILessonArticle[]> {
    const { catalog } = await this.load();
    const published = catalog.lessons.filter((lesson) => lesson.contentStatus === 'published');
    const articles = await Promise.all(published.map((lesson) => this.loadArticle(lesson.id)));
    return articles.filter((article): article is ILessonArticle => article !== null);
  }

  private load(): Promise<{ catalog: IContentCatalog; lessonById: ReadonlyMap<LessonId, ILesson> }> {
    if (!this.catalog) {
      this.catalog = this.fetchCatalog();
      // 网络失败不缓存，恢复联网后可重试。
      this.catalog.catch(() => {
        this.catalog = null;
      });
    }
    return this.catalog;
  }

  private async fetchCatalog(): Promise<{ catalog: IContentCatalog; lessonById: ReadonlyMap<LessonId, ILesson> }> {
    const url = joinUrl(this.options.baseUrl, 'catalog.json');
    const raw = await fetchJson(url, z.unknown(), this.httpOptions());

    const version =
      raw !== null && typeof raw === 'object' && 'schemaVersion' in raw ? (raw as { schemaVersion: unknown }).schemaVersion : undefined;
    if (version !== CATALOG_SCHEMA_VERSION) {
      throw new AdapterError(
        'VERSION_MISMATCH',
        `远程内容目录契约版本为 ${String(version)}，当前站点仅支持 ${CATALOG_SCHEMA_VERSION}`,
      );
    }

    const parsed = contentCatalogSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AdapterError('INVALID_DATA', `远程内容目录不符合数据契约：${url}`, {
        details: formatZodIssues(parsed.error),
      });
    }
    const catalog = parsed.data;
    return { catalog, lessonById: new Map(catalog.lessons.map((lesson) => [lesson.id, lesson])) };
  }

  private async fetchArticle(lessonId: LessonId): Promise<ILessonArticle | null> {
    const { lessonById } = await this.load();
    const lesson = lessonById.get(lessonId);
    if (!lesson) throw new AdapterError('NOT_FOUND', `知识点 "${lessonId}" 不存在`);
    if (lesson.contentStatus !== 'published' || lesson.contentPath === undefined) return null;

    const path = lesson.contentPath.split('/').map(encodeURIComponent).join('/');
    const markdown = await fetchText(joinUrl(this.options.baseUrl, `articles/${path}`), this.httpOptions());
    return { lessonId, contentPath: lesson.contentPath, markdown };
  }

  private httpOptions(): { timeoutMs?: number; fetchImpl?: FetchLike; init?: RequestInit } {
    return {
      ...(this.options.timeoutMs === undefined ? {} : { timeoutMs: this.options.timeoutMs }),
      ...(this.options.fetchImpl === undefined ? {} : { fetchImpl: this.options.fetchImpl }),
      ...(this.options.headers === undefined ? {} : { init: { headers: { ...this.options.headers } } }),
    };
  }
}

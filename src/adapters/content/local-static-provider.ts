import { assembleCatalog } from '../../core/catalog';
import { checkCatalogIntegrity } from '../../core/catalog-integrity';
import type { IContentCatalog, ILesson, ILessonArticle, ISubjectPackage, LessonId } from '../../types';
import { subjectPackageSchema } from '../../types/schemas/catalog.schema';
import { AdapterError, formatZodIssues } from '../shared/errors';
import type { IContentProvider } from './content-provider';

/**
 * 本地内容源：与构建工具解耦的纯数据输入。
 * Vite 环境下由 createViteContentSource() 通过目录扫描生成；测试与校验脚本可直接构造。
 */
export interface ILocalContentSource {
  /** 学科内容包（content/<subjectId>/index.ts 的默认导出），类型未知，由 Provider 校验。 */
  packages: readonly unknown[];
  /** 正文加载器，键为相对 content/ 的路径，例如 `python/articles/py-list-basics.md`。 */
  articleLoaders: Readonly<Record<string, () => Promise<string>>>;
}

/**
 * strict：逐包 Zod 校验 + 跨实体完整性检查，任何 error 都会抛出（开发环境推荐）；
 * trust ：跳过运行时校验，依赖构建前的 `npm run validate` 兜底（生产环境推荐，首屏更快）。
 */
export type ContentValidationMode = 'strict' | 'trust';

export interface ILocalStaticProviderOptions {
  validation?: ContentValidationMode;
}

function describePackage(raw: unknown, index: number): string {
  if (raw !== null && typeof raw === 'object' && 'subject' in raw) {
    const subject = (raw as { subject: unknown }).subject;
    if (subject !== null && typeof subject === 'object' && 'id' in subject) {
      return `学科内容包 "${String((subject as { id: unknown }).id)}"`;
    }
  }
  return `第 ${index + 1} 个学科内容包`;
}

interface ILoadedCatalog {
  catalog: IContentCatalog;
  lessonById: ReadonlyMap<LessonId, ILesson>;
}

export class LocalStaticProvider implements IContentProvider {
  readonly kind = 'local-static' as const;
  private readonly source: ILocalContentSource;
  private readonly validation: ContentValidationMode;
  private loaded: Promise<ILoadedCatalog> | null = null;
  private readonly articleCache = new Map<LessonId, Promise<ILessonArticle | null>>();

  constructor(source: ILocalContentSource, options: ILocalStaticProviderOptions = {}) {
    this.source = source;
    this.validation = options.validation ?? 'strict';
  }

  async loadCatalog(): Promise<IContentCatalog> {
    return (await this.load()).catalog;
  }

  loadArticle(lessonId: LessonId): Promise<ILessonArticle | null> {
    let pending = this.articleCache.get(lessonId);
    if (!pending) {
      pending = this.readArticle(lessonId);
      this.articleCache.set(lessonId, pending);
      // 失败不缓存，允许重试（例如开发时补上了缺失的文件）。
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

  private load(): Promise<ILoadedCatalog> {
    this.loaded ??= Promise.resolve().then(() => this.buildCatalog());
    return this.loaded;
  }

  private buildCatalog(): ILoadedCatalog {
    const packages = this.source.packages.map((raw, index): ISubjectPackage => {
      if (this.validation === 'trust') return raw as ISubjectPackage;
      const parsed = subjectPackageSchema.safeParse(raw);
      if (!parsed.success) {
        throw new AdapterError('INVALID_DATA', `${describePackage(raw, index)}不符合数据契约`, {
          details: formatZodIssues(parsed.error),
        });
      }
      return parsed.data;
    });

    const catalog = assembleCatalog(packages);

    if (this.validation === 'strict') {
      const errors = checkCatalogIntegrity(catalog).filter((issue) => issue.severity === 'error');
      if (errors.length > 0) {
        throw new AdapterError('INVALID_DATA', `内容目录存在 ${errors.length} 处引用完整性错误`, {
          details: errors.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
        });
      }
    }

    return { catalog, lessonById: new Map(catalog.lessons.map((lesson) => [lesson.id, lesson])) };
  }

  private async readArticle(lessonId: LessonId): Promise<ILessonArticle | null> {
    const { lessonById } = await this.load();
    const lesson = lessonById.get(lessonId);
    if (!lesson) throw new AdapterError('NOT_FOUND', `知识点 "${lessonId}" 不存在`);
    if (lesson.contentStatus !== 'published' || lesson.contentPath === undefined) return null;

    const loader = this.source.articleLoaders[lesson.contentPath];
    if (!loader) {
      throw new AdapterError('NOT_FOUND', `知识点 "${lessonId}" 的正文文件 content/${lesson.contentPath} 不存在`);
    }
    return { lessonId, contentPath: lesson.contentPath, markdown: await loader() };
  }
}

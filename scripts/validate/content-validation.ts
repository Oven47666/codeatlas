import type { Heading, Root } from 'mdast';
import remarkDirective from 'remark-directive';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { assembleCatalog } from '../../src/core/catalog';
import { checkCatalogIntegrity } from '../../src/core/catalog-integrity';
import { buildTrackIndex, getTrackLessonIds } from '../../src/core/tracks';
import { ARTICLE_DIRECTIVES, isArticleDirective } from '../../src/features/article/directives';
import { assignHeadingIds, type IHastData } from '../../src/features/article/headings';
import { resolveCodeLanguage } from '../../src/features/highlight/highlighter';
import { RESERVED_SECTION_IDS } from '../../src/features/lesson/lesson-outline';
import { cheatsheetAnchorId, resourceAnchorId, snippetAnchorId } from '../../src/lib/routes';
import { PRIORITIES } from '../../src/types/common';
import { TEMPLATE_MARKER } from '../../src/types/rules';
import type { IContentCatalog, ILesson, ISubjectPackage, Priority } from '../../src/types';
import { subjectPackageSchema } from '../../src/types/schemas/catalog.schema';
import { findPlaceholder } from '../../src/types/schemas/primitives';
import type { ISubjectBaseline } from './baselines';

/**
 * `npm run validate` 的核心逻辑（纯函数，不读写文件，便于单元测试）。
 *
 * 校验分五道关：
 * 1. 契约：每个内容包通过 Zod Schema（字段类型、ID 格式、占位写法、防幻觉规则、2-3 条自检项……）；
 * 2. 完整性：全站 ID / slug 唯一，前置知识点、案例、资料引用没有死链，依赖不成环，轨道规则自洽；
 * 3. 正文：published 知识点的 Markdown 存在、有 H2、指令已注册、站内链接与锚点可达；
 * 4. 资料：在 Schema 之外再查搜索词是否精准、链接与搜索词是否重复、核验日期是否合理；
 * 5. 体量：已登记底线的学科，模块数与知识点数不得低于底线。
 */

export type Severity = 'error' | 'warning';
export type CheckStage = 'package' | 'schema' | 'integrity' | 'article' | 'resource' | 'baseline';

export interface IValidationIssue {
  severity: Severity;
  stage: CheckStage;
  /** 问题所在文件，相对项目根目录，例如 `content/python/index.ts`。 */
  file: string;
  /** 文件内的位置：实体路径（如 `lessons[3]（py-strings）.prerequisites[0]`）或正文行号。 */
  location: string;
  message: string;
}

export interface IPackageSource {
  /** `content/` 下的目录名。 */
  dir: string;
  /** `index.ts` 的默认导出，尚未经过校验。 */
  value: unknown;
}

export interface IValidationInput {
  packages: readonly IPackageSource[];
  /** 全部正文：键为相对 `content/` 的路径，例如 `python/articles/py-uv-venv.md`。 */
  articles: ReadonlyMap<string, string>;
  baselines: Readonly<Record<string, ISubjectBaseline>>;
  /** 今天的日期（YYYY-MM-DD），用于检查核验日期；默认取当前 UTC 日期。 */
  today?: string;
  /**
   * 已注册的学科图标名（src/components/ui/subject-icons.ts）。提供时，未注册的 subject.icon 会得到警告：
   * 页面不会出错，只会显示默认图标，作者很容易注意不到。
   */
  knownIcons?: ReadonlySet<string>;
}

/** 统计内容包（含其目录下的正文）中模板示例标记的出现次数。 */
export function countTemplateMarkers(pkg: ISubjectPackage, dir: string, articles: ReadonlyMap<string, string>): number {
  const count = (text: string): number => text.split(TEMPLATE_MARKER).length - 1;
  let total = count(JSON.stringify(pkg));
  for (const [path, markdown] of articles) {
    if (path.startsWith(`${dir}/`)) total += count(markdown);
  }
  return total;
}

export interface ISubjectStats {
  subjectId: string;
  name: string;
  modules: { mvp: number; full: number };
  lessons: { total: number; mvp: number; published: number; byPriority: Record<Priority, number> };
  snippets: number;
  cases: { mvp: number; full: number };
  cheatsheet: { sections: number; entries: number };
  resources: { verified: number; needsLink: number };
  baseline: ISubjectBaseline | undefined;
}

export interface IValidationReport {
  issues: IValidationIssue[];
  subjects: ISubjectStats[];
  /** 通过契约校验的内容包数量。 */
  validPackages: number;
  packageCount: number;
  articleCount: number;
}

const articleParser = unified().use(remarkParse).use(remarkGfm).use(remarkDirective);

const PLAIN_TEXT_FENCES = new Set(['', 'text', 'txt', 'plaintext']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 把 `['lessons', 3, 'prerequisites', 0]` 这样的路径写成 `lessons[3]（py-strings）.prerequisites[0]`：
 * 数组元素带 id 时把 id 一并标出，作者不用数下标就能定位到具体实体。
 */
export function describePath(root: unknown, path: readonly PropertyKey[]): string {
  let current: unknown = root;
  let text = '';
  for (const key of path) {
    if (typeof key === 'number') {
      const item: unknown = Array.isArray(current) ? current[key] : undefined;
      const id = isRecord(item) && typeof item.id === 'string' ? item.id : undefined;
      text += `[${key}]${id ? `（${id}）` : ''}`;
      current = item;
    } else {
      const name = String(key);
      text += text ? `.${name}` : name;
      current = isRecord(current) ? current[name] : undefined;
    }
  }
  return text || '（整个内容包）';
}

/** 目录中某个实体属于哪个学科，用于把完整性问题归到对应的内容包文件。 */
function catalogEntitySubject(catalog: IContentCatalog, path: readonly (string | number)[]): string | undefined {
  const [collection, index] = path;
  if (typeof index !== 'number') return undefined;
  switch (collection) {
    case 'subjects':
      return catalog.subjects[index]?.id;
    case 'modules':
      return catalog.modules[index]?.subjectId;
    case 'lessons':
      return catalog.lessons[index]?.subjectId;
    case 'cases':
      return catalog.cases[index]?.subjectId;
    case 'cheatsheets':
      return catalog.cheatsheets[index]?.subjectId;
    case 'resources':
      return catalog.resources[index]?.subjectIds[0];
    default:
      return undefined;
  }
}

const packageFile = (dir: string): string => `content/${dir}/index.ts`;

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

interface IParsedArticle {
  tree: Root;
  markdown: string;
  headingIds: Set<string>;
  h2Count: number;
}

function parseArticle(markdown: string): IParsedArticle {
  const tree = articleParser.parse(markdown);
  assignHeadingIds(tree, { reservedIds: RESERVED_SECTION_IDS });
  const headingIds = new Set<string>();
  let h2Count = 0;
  visit(tree, 'heading', (node: Heading) => {
    if (node.depth === 2) h2Count += 1;
    const id = (node as { data?: IHastData }).data?.hProperties?.id;
    if (typeof id === 'string') headingIds.add(id);
  });
  return { tree, markdown, headingIds, h2Count };
}

function splitOnce(text: string, separator: string): [string, string | undefined] {
  const index = text.indexOf(separator);
  return index === -1 ? [text, undefined] : [text.slice(0, index), text.slice(index + separator.length)];
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function validateContent(input: IValidationInput): IValidationReport {
  const issues: IValidationIssue[] = [];
  const report = (issue: IValidationIssue): void => {
    issues.push(issue);
  };
  const today = input.today ?? todayUtc();

  // 1. 契约校验（逐个内容包）
  const packages: ISubjectPackage[] = [];
  for (const source of input.packages) {
    const file = packageFile(source.dir);
    if (source.value === undefined) {
      report({
        severity: 'error',
        stage: 'package',
        file,
        location: 'export default',
        message: 'index.ts 没有默认导出：请写成 export default defineSubjectPackage({ ... })',
      });
      continue;
    }
    const parsed = subjectPackageSchema.safeParse(source.value);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        report({
          severity: 'error',
          stage: 'schema',
          file,
          location: describePath(source.value, issue.path),
          message: issue.message,
        });
      }
      continue;
    }
    const pkg: ISubjectPackage = parsed.data;
    if (pkg.subject.id !== source.dir) {
      report({
        severity: 'error',
        stage: 'package',
        file,
        location: 'subject.id',
        message: `目录名 "${source.dir}" 与 subject.id "${pkg.subject.id}" 不一致：正文路径和自动注册都以目录名为准，两者必须相同`,
      });
    }
    if (input.knownIcons && !input.knownIcons.has(pkg.subject.icon)) {
      report({
        severity: 'warning',
        stage: 'package',
        file,
        location: 'subject.icon',
        message: `图标 "${pkg.subject.icon}" 没有在 src/components/ui/subject-icons.ts 中注册，页面会显示默认图标。可用的图标：${[...input.knownIcons].sort().join('、')}`,
      });
    }
    const markers = countTemplateMarkers(pkg, source.dir, input.articles);
    if (markers > 0) {
      report({
        severity: 'warning',
        stage: 'package',
        file,
        location: '模板示例文本',
        message: `还有 ${markers} 处带“${TEMPLATE_MARKER}”标记的模板示例文本（含正文），全部替换为真实内容后再发布`,
      });
    }
    packages.push(pkg);
  }

  // 2. 跨实体完整性（只覆盖通过契约校验的内容包）
  const catalog = assembleCatalog(packages);
  for (const issue of checkCatalogIntegrity(catalog)) {
    const subjectId = catalogEntitySubject(catalog, issue.path);
    report({
      severity: issue.severity,
      stage: 'integrity',
      file: subjectId ? packageFile(subjectId) : 'content/',
      location: describePath(catalog, issue.path),
      message: issue.message,
    });
  }

  // 3. 正文
  const articles = new Map<string, IParsedArticle>();
  for (const [path, markdown] of input.articles) articles.set(path, parseArticle(markdown));

  const subjectIds = new Set(catalog.subjects.map((subject) => subject.id));
  const caseIds = new Set(catalog.cases.map((caseStudy) => caseStudy.id));
  const resourceAnchors = new Set(catalog.resources.map((resource) => resourceAnchorId(resource.id)));
  const cheatsheetAnchors = new Set(
    catalog.cheatsheets.flatMap((section) => section.entries.map((entry) => cheatsheetAnchorId(entry.id))),
  );
  const lessonBySlug = new Map(catalog.lessons.map((lesson) => [`${lesson.subjectId}/${lesson.slug}`, lesson]));

  /** 知识页上可以跳转的全部锚点：固定区块、代码片段与正文标题。 */
  const lessonAnchors = (lesson: ILesson): Set<string> => {
    const anchors = new Set<string>(RESERVED_SECTION_IDS);
    for (const snippet of lesson.codeSnippets) anchors.add(snippetAnchorId(snippet.id));
    const article = lesson.contentPath ? articles.get(lesson.contentPath) : undefined;
    for (const id of article?.headingIds ?? []) anchors.add(id);
    return anchors;
  };

  /** 返回站内链接的问题描述；链接有效时返回 null。 */
  const checkLink = (url: string, ownAnchors: ReadonlySet<string>): { severity: Severity; message: string } | null => {
    if (/^mailto:/i.test(url)) return null;
    if (/^http:\/\//i.test(url)) {
      return { severity: 'warning', message: `外部链接 ${url} 使用了 http，请改用 https` };
    }
    if (/^https:\/\//i.test(url)) return null;

    const [beforeHash, hash] = splitOnce(url, '#');
    if (url.startsWith('#')) {
      return hash && ownAnchors.has(hash) ? null : { severity: 'error', message: `页内锚点 ${url} 不存在` };
    }
    const pathname = beforeHash.split('?')[0] ?? '';
    if (!pathname.startsWith('/')) {
      return {
        severity: 'error',
        message: `站内链接 ${url} 应使用以 / 开头的路由路径，例如 /learn/python/uv-venv`,
      };
    }

    const segments = pathname.split('/').filter(Boolean).map(safeDecode);
    const [first, second, third, ...rest] = segments;
    const anchorProblem = (anchors: ReadonlySet<string>): { severity: Severity; message: string } | null =>
      hash === undefined || hash === '' || anchors.has(hash)
        ? null
        : { severity: 'error', message: `链接 ${url} 指向的锚点 #${hash} 在目标页面中不存在` };

    if (first === undefined) return null;
    if (rest.length === 0 && first === 'learn' && second !== undefined) {
      if (!subjectIds.has(second)) return { severity: 'error', message: `链接 ${url} 指向的学科 "${second}" 未注册` };
      if (third === undefined) return null;
      const target = lessonBySlug.get(`${second}/${third}`);
      if (!target) return { severity: 'error', message: `链接 ${url} 指向的知识点 slug "${third}" 不存在` };
      return anchorProblem(lessonAnchors(target));
    }
    if (segments.length === 1 && first === 'cheatsheets') return anchorProblem(cheatsheetAnchors);
    if (segments.length === 1 && first === 'resources') return anchorProblem(resourceAnchors);
    if (segments.length === 1 && first === 'projects') return null;
    if (segments.length === 2 && first === 'projects' && second !== undefined) {
      return caseIds.has(second) ? null : { severity: 'error', message: `链接 ${url} 指向的案例 "${second}" 不存在` };
    }
    return { severity: 'error', message: `无法识别的站内链接 ${url}` };
  };

  const checkArticle = (path: string, article: IParsedArticle, owner: ILesson | undefined): void => {
    const file = `content/${path}`;
    const at = (line: number | undefined): string => (line === undefined ? '正文' : `第 ${line} 行`);
    const add = (severity: Severity, line: number | undefined, message: string): void => {
      report({ severity, stage: 'article', file, location: at(line), message });
    };

    if (article.h2Count === 0) add('error', undefined, '正文至少需要一个 H2 标题（## 标题），页内目录与搜索都依赖它');
    const placeholder = findPlaceholder(article.markdown);
    if (placeholder) add('error', undefined, `正文包含占位或省略写法（匹配 ${placeholder.source}），请写出完整内容`);

    const ownAnchors = owner ? lessonAnchors(owner) : article.headingIds;
    visit(article.tree, (node) => {
      const line = node.position?.start.line;
      switch (node.type) {
        case 'containerDirective':
          if (!isArticleDirective(node.name)) {
            add('error', line, `未注册的容器指令 :::${node.name}，可用的指令：${ARTICLE_DIRECTIVES.join('、')}`);
          }
          break;
        case 'leafDirective':
          if (isArticleDirective(node.name)) {
            add('warning', line, `::${node.name} 是单行指令，不会被渲染为组件；容器指令需要写成 :::${node.name} 并以 ::: 结束`);
          }
          break;
        case 'code': {
          const lang = (node.lang ?? '').trim().toLowerCase();
          if (!PLAIN_TEXT_FENCES.has(lang) && resolveCodeLanguage(lang) === 'text') {
            add('warning', line, `代码块语言 "${node.lang ?? ''}" 不在支持列表中，将按纯文本显示`);
          }
          break;
        }
        case 'link':
        case 'definition': {
          const problem = checkLink(node.url, ownAnchors);
          if (problem) add(problem.severity, line, problem.message);
          break;
        }
        case 'image':
          if (/^https?:\/\//i.test(node.url)) {
            add('warning', line, `图片 ${node.url} 来自外部网站，离线时无法显示；请放进 public/ 目录并使用相对路径`);
          }
          break;
        default:
          break;
      }
    });
  };

  const referencedArticles = new Set<string>();
  for (const lesson of catalog.lessons) {
    if (lesson.contentStatus !== 'published' || lesson.contentPath === undefined) continue;
    referencedArticles.add(lesson.contentPath);
    const article = articles.get(lesson.contentPath);
    if (!article) {
      const index = catalog.lessons.indexOf(lesson);
      report({
        severity: 'error',
        stage: 'article',
        file: packageFile(lesson.subjectId),
        location: describePath(catalog, ['lessons', index, 'contentPath']),
        message: `正文文件 content/${lesson.contentPath} 不存在`,
      });
      continue;
    }
    checkArticle(lesson.contentPath, article, lesson);
  }
  for (const [path, article] of articles) {
    if (referencedArticles.has(path)) continue;
    report({
      severity: 'warning',
      stage: 'article',
      file: `content/${path}`,
      location: '正文',
      message: '没有 published 知识点引用这篇正文，它不会出现在网站上',
    });
    checkArticle(path, article, undefined);
  }

  // 4. 资料（Schema 已强制 verified / needs_link 的基本规则，这里补充更细的防幻觉检查）
  const firstQuery = new Map<string, string>();
  const firstUrl = new Map<string, string>();
  catalog.resources.forEach((resource, index) => {
    const file = packageFile(resource.subjectIds[0] ?? '');
    const location = describePath(catalog, ['resources', index]);
    const add = (severity: Severity, message: string): void => {
      report({ severity, stage: 'resource', file, location, message });
    };

    if (resource.status === 'needs_link' && resource.searchQuery) {
      const authorKey = resource.author.split(/[（(]/)[0]?.trim() ?? '';
      if (authorKey && !resource.searchQuery.toLowerCase().includes(authorKey.toLowerCase())) {
        add('warning', `searchQuery "${resource.searchQuery}" 没有包含作者名 "${authorKey}"，批量回填时难以精确定位`);
      }
      const queryKey = resource.searchQuery.trim().toLowerCase();
      const previous = firstQuery.get(queryKey);
      if (previous) add('warning', `searchQuery 与资料 "${previous}" 完全相同，请区分具体是哪一集或哪一章`);
      else firstQuery.set(queryKey, resource.id);
    }
    if (resource.url !== undefined) {
      const previous = firstUrl.get(resource.url);
      if (previous) add('warning', `url 与资料 "${previous}" 相同，资源中心会出现两张指向同一页面的卡片`);
      else firstUrl.set(resource.url, resource.id);
    }
    if (resource.verification && resource.verification.checkedAt > today) {
      add('error', `核验日期 ${resource.verification.checkedAt} 晚于今天（${today}），请填写实际核验的日期`);
    }
  });

  // 5. 体量底线与统计
  const trackIndex = buildTrackIndex(catalog);
  const subjects: ISubjectStats[] = catalog.subjects.map((subject) => {
    const modules = catalog.modules.filter((module) => module.subjectId === subject.id);
    const lessons = catalog.lessons.filter((lesson) => lesson.subjectId === subject.id);
    const cases = catalog.cases.filter((caseStudy) => caseStudy.subjectId === subject.id);
    const sections = catalog.cheatsheets.filter((section) => section.subjectId === subject.id);
    const resources = catalog.resources.filter((resource) => resource.subjectIds.includes(subject.id));
    const byPriority = Object.fromEntries(PRIORITIES.map((priority) => [priority, 0])) as Record<Priority, number>;
    for (const lesson of lessons) byPriority[lesson.priority] += 1;

    return {
      subjectId: subject.id,
      name: subject.name,
      modules: {
        mvp: modules.filter((module) => module.track === 'mvp').length,
        full: modules.filter((module) => module.track === 'full').length,
      },
      lessons: {
        total: lessons.length,
        mvp: getTrackLessonIds(trackIndex, subject.id, 'mvp').length,
        published: lessons.filter((lesson) => lesson.contentStatus === 'published').length,
        byPriority,
      },
      snippets: lessons.reduce((sum, lesson) => sum + lesson.codeSnippets.length, 0),
      cases: {
        mvp: cases.filter((caseStudy) => caseStudy.track === 'mvp').length,
        full: cases.filter((caseStudy) => caseStudy.track === 'full').length,
      },
      cheatsheet: {
        sections: sections.length,
        entries: sections.reduce((sum, section) => sum + section.entries.length, 0),
      },
      resources: {
        verified: resources.filter((resource) => resource.status === 'verified').length,
        needsLink: resources.filter((resource) => resource.status === 'needs_link').length,
      },
      baseline: input.baselines[subject.id],
    };
  });

  for (const stats of subjects) {
    const baseline = stats.baseline;
    const file = packageFile(stats.subjectId);
    const moduleCount = stats.modules.mvp + stats.modules.full;
    const add = (message: string): void => {
      report({ severity: 'error', stage: 'baseline', file, location: '体量底线', message });
    };
    if (baseline) {
      if (moduleCount < baseline.minModules) add(`模块数 ${moduleCount} 低于底线 ${baseline.minModules}`);
      if (stats.lessons.total < baseline.minLessons) add(`知识点数 ${stats.lessons.total} 低于底线 ${baseline.minLessons}`);
      if (stats.lessons.mvp < baseline.minMvpLessons) {
        add(`最小要求轨道知识点数 ${stats.lessons.mvp} 低于底线 ${baseline.minMvpLessons}`);
      }
    }
    const subject = catalog.subjects.find((item) => item.id === stats.subjectId);
    if (subject?.supportedTracks.includes('mvp') && stats.lessons.mvp === 0) {
      report({
        severity: 'warning',
        stage: 'baseline',
        file,
        location: 'subject.supportedTracks',
        message: '学科声明支持 mvp 轨道，但没有任何 core 知识点位于 mvp 模块中，最小要求路线将是空的',
      });
    }
  }

  return {
    issues,
    subjects,
    validPackages: packages.length,
    packageCount: input.packages.length,
    articleCount: input.articles.size,
  };
}

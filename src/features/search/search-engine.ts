import Fuse, { type IFuseOptions } from 'fuse.js';
import type { ISearchDocument, ISearchFilters } from '@/types';

/** [起始下标, 结束下标]（闭区间），用于高亮标题中的命中字符。 */
export type MatchRange = readonly [number, number];

export interface ISearchResult {
  doc: ISearchDocument;
  /** 0 = 完全匹配，越大越不相关。 */
  score: number;
  titleRanges: readonly MatchRange[];
}

export const DEFAULT_SEARCH_FILTERS: ISearchFilters = {
  subjectIds: [],
  track: 'all',
  contentTypes: [],
  difficulties: [],
  language: 'all',
};

const FUSE_OPTIONS: IFuseOptions<ISearchDocument> = {
  keys: [
    { name: 'title', weight: 0.55 },
    { name: 'keywords', weight: 0.25 },
    { name: 'excerpt', weight: 0.12 },
    { name: 'author', weight: 0.08 },
  ],
  // 中文没有空格分词，必须忽略命中位置，否则长文本后半段的匹配会被严重降权。
  ignoreLocation: true,
  threshold: 0.34,
  minMatchCharLength: 1,
  includeScore: true,
  includeMatches: true,
};

/** 组合筛选：数组为空表示不限；语言筛选只作用于有语言属性的文档（资料类）。 */
export function matchesFilters(doc: ISearchDocument, filters: ISearchFilters): boolean {
  if (filters.subjectIds.length > 0 && !doc.subjectIds.some((id) => filters.subjectIds.includes(id))) return false;
  if (filters.track !== 'all' && !doc.tracks.includes(filters.track)) return false;
  if (filters.contentTypes.length > 0 && !filters.contentTypes.includes(doc.contentType)) return false;
  if (filters.difficulties.length > 0 && (doc.difficulty === undefined || !filters.difficulties.includes(doc.difficulty))) {
    return false;
  }
  if (filters.language !== 'all' && doc.language !== undefined && doc.language !== filters.language) return false;
  return true;
}

/** 合并相邻或重叠的高亮区间。 */
function mergeRanges(ranges: readonly MatchRange[]): MatchRange[] {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1] + 1) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

const terms: Record<string, string> = {
  字符串拼接: 'join', 列表转字符串: 'join', 用逗号连接: 'join', 拼接字符串: 'join',
  切割字符串: 'split', 字符串分割: 'split', 字符串转列表: 'split', 去空格: 'strip',
};
export type SearchContext = { subject?: string; lesson?: string };

function priority(doc: ISearchDocument, term: string, ctx: SearchContext): number {
  const here = ctx.subject && doc.subjectIds.includes(ctx.subject);
  const local = here && doc.target.kind === 'lesson' && doc.target.lessonSlug === ctx.lesson;
  const name = doc.title.trim().toLowerCase();
  const word = term.toLowerCase();
  const exact = name === word || name.startsWith(word + '()') || name.startsWith(word + '：');
  if (here && exact) return 0;
  if (local && name.includes(word)) return 1;
  if (here && (name.includes(word) || doc.keywords.some(k => k.toLowerCase() === word))) return 2;
  if (exact) return 3;
  if (local) return 4;
  if (here && doc.excerpt.toLowerCase().includes(word)) return 5;
  return 6;
}

/** 离线检索引擎：Fuse 负责模糊匹配，过滤条件在匹配之后应用。 */
export class SearchEngine {
  private readonly fuse: Fuse<ISearchDocument>;

  constructor(docs: readonly ISearchDocument[]) {
    this.fuse = new Fuse([...docs], FUSE_OPTIONS);
  }

  search(query: string, filters: ISearchFilters, limit = 40, ctx: SearchContext = {}): ISearchResult[] {
    const raw = query.trim();
    const method = /^(?:str\.|\.)(\w+)(?:\(\))?$|^(\w+)\(\)$/i.exec(raw);
    const trimmed = method?.[1] ?? method?.[2] ?? (Object.hasOwn(terms, raw) ? terms[raw]! : raw);
    const context = { ...ctx, subject: filters.subjectIds.length === 1 ? filters.subjectIds[0] :
      (method || Object.hasOwn(terms, raw)) ? 'python' : ctx.subject };
    if (trimmed.length === 0) return [];
    const results: ISearchResult[] = [];
    for (const hit of this.fuse.search(trimmed)) {
      if (!matchesFilters(hit.item, filters)) continue;
      const titleRanges = (hit.matches ?? [])
        .filter((match) => match.key === 'title')
        .flatMap((match) => match.indices.map(([start, end]): MatchRange => [start, end]))
        // 单字符的零散命中对中文意义不大，只保留连续两个字符以上的区间。
        .filter(([start, end]) => end > start);
      results.push({ doc: hit.item, score: hit.score ?? 1, titleRanges: mergeRanges(titleRanges) });

    }
    return results.sort((a, b) => priority(a.doc, trimmed, context) - priority(b.doc, trimmed, context)).slice(0, limit);
  }

  /** 统计某个查询在不考虑轨道筛选时会多出多少结果（用于“切换到全部轨道可看到 N 条”的提示）。 */
  countWithoutTrack(query: string, filters: ISearchFilters): number {
    return this.search(query, { ...filters, track: 'all' }, Number.POSITIVE_INFINITY).length;
  }
}

import { resolveCaseTracks, resolvePriorityTracks } from '@/core/tracks';
import type {
  ICaseStudy,
  ICheatsheetEntry,
  ICheatsheetSection,
  IResourceLink,
  ISubject,
  LanguageFilter,
  ResourceStatus,
  ResourceType,
  SubjectId,
  TrackId,
} from '@/types';

/**
 * 聚合页筛选（纯函数，便于测试）。关键词匹配采用“全部词都出现”的子串规则，
 * 不区分大小写；聚合页数据量小，精确匹配比模糊匹配更可预期。模糊搜索交给 Cmd/Ctrl + K。
 */

export function normalizeKeyword(keyword: string): string[] {
  return keyword.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

export function matchesKeywords(terms: readonly string[], fields: readonly (string | undefined)[]): boolean {
  if (terms.length === 0) return true;
  const haystack = fields.filter(Boolean).join('\n').toLowerCase();
  return terms.every((term) => haystack.includes(term));
}

export interface IHubSubjectFilter {
  /** null 表示全部学科。 */
  subjectId: SubjectId | null;
  track: TrackId;
  keyword: string;
}

export interface ICheatsheetGroup {
  subject: ISubject;
  sections: { section: ICheatsheetSection; entries: ICheatsheetEntry[] }[];
}

export function filterCheatsheets(
  subjects: readonly ISubject[],
  sectionsBySubject: ReadonlyMap<SubjectId, readonly ICheatsheetSection[]>,
  filter: IHubSubjectFilter,
): ICheatsheetGroup[] {
  const terms = normalizeKeyword(filter.keyword);
  return subjects
    .filter((subject) => filter.subjectId === null || subject.id === filter.subjectId)
    .map((subject) => ({
      subject,
      sections: (sectionsBySubject.get(subject.id) ?? [])
        .map((section) => ({
          section,
          entries: section.entries.filter(
            (entry) =>
              resolvePriorityTracks(entry.priority, subject.supportedTracks).includes(filter.track) &&
              matchesKeywords(terms, [
                entry.title,
                entry.description,
                section.title,
                ...entry.tags,
                ...entry.variants.map((variant) => variant.code),
              ]),
          ),
        }))
        .filter((group) => group.entries.length > 0),
    }))
    .filter((group) => group.sections.length > 0);
}

export function filterCases(
  cases: readonly ICaseStudy[],
  subjectById: ReadonlyMap<SubjectId, ISubject>,
  filter: IHubSubjectFilter,
): ICaseStudy[] {
  const terms = normalizeKeyword(filter.keyword);
  return cases.filter((caseStudy) => {
    const subject = subjectById.get(caseStudy.subjectId);
    if (!subject) return false;
    if (filter.subjectId !== null && caseStudy.subjectId !== filter.subjectId) return false;
    if (!resolveCaseTracks(caseStudy, subject.supportedTracks).includes(filter.track)) return false;
    return matchesKeywords(terms, [
      caseStudy.title,
      caseStudy.businessContext,
      ...caseStudy.requirements,
      ...caseStudy.techStack,
      ...caseStudy.tags,
      ...(caseStudy.dirtyDataScenarios?.flatMap((scenario) => [scenario.name, scenario.description]) ?? []),
      ...(caseStudy.evaluationMetrics?.map((item) => item.metric) ?? []),
    ]);
  });
}

export interface IResourceFilter {
  subjectId: SubjectId | null;
  lang: LanguageFilter;
  type: ResourceType | 'all';
  status: ResourceStatus | 'all';
  keyword: string;
}

const STATUS_ORDER: Record<ResourceStatus, number> = { verified: 0, needs_link: 1 };

export function filterResources(resources: readonly IResourceLink[], filter: IResourceFilter): IResourceLink[] {
  const terms = normalizeKeyword(filter.keyword);
  return resources
    .filter(
      (resource) =>
        (filter.subjectId === null || resource.subjectIds.includes(filter.subjectId)) &&
        (filter.lang === 'all' || resource.language === filter.lang) &&
        (filter.type === 'all' || resource.type === filter.type) &&
        (filter.status === 'all' || resource.status === filter.status) &&
        matchesKeywords(terms, [resource.title, resource.author, resource.reason, resource.searchQuery, ...resource.tags]),
    )
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.title.localeCompare(b.title, 'zh-CN'));
}

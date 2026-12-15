import type { CaseId, SearchTarget, SubjectId } from '@/types';

/**
 * 路由路径（Hash 模式下实际地址形如 `#/learn/python/uv-venv?track=full#lesson-code`）。
 * 页面与组件只通过这些函数生成链接，路由结构调整只改这一个文件。
 */
export const ROUTES = {
  home: '/',
  subject: '/learn/:subjectId',
  lesson: '/learn/:subjectId/:lessonSlug',
  cheatsheets: '/cheatsheets',
  projects: '/projects',
  caseDetail: '/projects/:caseId',
  resources: '/resources',
  progress: '/progress',
} as const;

export function subjectPath(subjectId: SubjectId): string {
  return `/learn/${encodeURIComponent(subjectId)}`;
}

export function lessonPath(subjectId: SubjectId, slug: string): string {
  return `${subjectPath(subjectId)}/${encodeURIComponent(slug)}`;
}

export function casePath(caseId: CaseId): string {
  return `${ROUTES.projects}/${encodeURIComponent(caseId)}`;
}

export interface IRouteTarget {
  pathname: string;
  /** 额外查询参数（与当前全局参数合并）。 */
  params?: Readonly<Record<string, string>>;
  /** 页内锚点 id（不含 #）。 */
  hash?: string;
}

/** 资料与速查条目在聚合页中的锚点 id。 */
export function resourceAnchorId(resourceId: string): string {
  return `res-${resourceId}`;
}

export function cheatsheetAnchorId(entryId: string): string {
  return `cs-${entryId}`;
}

export function snippetAnchorId(snippetId: string): string {
  return `snippet-${snippetId}`;
}

/** 搜索结果 → 路由目标。 */
export function searchTargetRoute(target: SearchTarget): IRouteTarget {
  switch (target.kind) {
    case 'lesson':
      return {
        pathname: lessonPath(target.subjectId, target.lessonSlug),
        ...(target.anchor ? { hash: target.anchor } : {}),
      };
    case 'case':
      return { pathname: casePath(target.caseId) };
    case 'resource':
      return { pathname: ROUTES.resources, hash: resourceAnchorId(target.resourceId) };
    case 'cheatsheet':
      return {
        pathname: ROUTES.cheatsheets,
        params: { subject: target.subjectId },
        hash: cheatsheetAnchorId(target.entryId),
      };
  }
}

import { useCallback, useMemo } from 'react';
import { matchPath, useLocation, useNavigate, useSearchParams, type To } from 'react-router';
import { parseUrlState, serializeUrlState } from '@/core/url-state';
import type { IRouteTarget } from '@/lib/routes';
import type { IUrlState } from '@/types';

/**
 * URL Query ⇄ 全局状态（学科、轨道、资料语言、搜索关键词、路线视图）。
 * 刷新不丢失、链接可精确分享；路由中的学科（/learn/:subjectId）优先于 ?subject=。
 */

/** 页面跳转时自动携带的全局参数：切换页面后轨道与语言偏好保持不变。 */
export const CARRIED_PARAM_KEYS = ['track', 'lang'] as const;

export interface IUrlStateApi {
  state: IUrlState;
  /** 学科是否来自路由参数（此时 ?subject= 被忽略）。 */
  subjectFromRoute: boolean;
  setUrlState: (patch: Partial<IUrlState>, options?: { replace?: boolean }) => void;
}

export function useUrlState(): IUrlStateApi {
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const routeSubject = matchPath('/learn/:subjectId/*', pathname)?.params.subjectId ?? null;

  const state = useMemo<IUrlState>(() => {
    const parsed = parseUrlState(params);
    return routeSubject ? { ...parsed, subject: routeSubject } : parsed;
  }, [params, routeSubject]);

  const setUrlState = useCallback(
    (patch: Partial<IUrlState>, options: { replace?: boolean } = {}) => {
      setParams(
        (previous) => {
          const next = { ...parseUrlState(previous), ...patch };
          return serializeUrlState(next, previous);
        },
        { replace: options.replace ?? false, preventScrollReset: true },
      );
    },
    [setParams],
  );

  return { state, subjectFromRoute: routeSubject !== null, setUrlState };
}

/** 把路由目标与当前全局参数合并为 react-router 的 To 对象。 */
export function buildTo(target: IRouteTarget | string, current: URLSearchParams): To {
  const route = typeof target === 'string' ? { pathname: target } : target;
  const params = new URLSearchParams();
  for (const key of CARRIED_PARAM_KEYS) {
    const value = current.get(key);
    if (value) params.set(key, value);
  }
  for (const [key, value] of Object.entries(route.params ?? {})) params.set(key, value);
  const search = params.toString();
  return {
    pathname: route.pathname,
    search: search ? `?${search}` : '',
    hash: route.hash ? `#${route.hash}` : '',
  };
}

/** 生成携带全局参数的跳转目标。 */
export function useBuildTo(): (target: IRouteTarget | string) => To {
  const [params] = useSearchParams();
  return useCallback((target: IRouteTarget | string) => buildTo(target, params), [params]);
}

/** 携带全局参数的编程式跳转。 */
export function useAppNavigate(): (target: IRouteTarget | string, options?: { replace?: boolean }) => void {
  const navigate = useNavigate();
  const build = useBuildTo();
  return useCallback(
    (target: IRouteTarget | string, options: { replace?: boolean } = {}) => {
      void navigate(build(target), { replace: options.replace ?? false });
    },
    [navigate, build],
  );
}

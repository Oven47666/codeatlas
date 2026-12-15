import type { ComponentProps } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import type { IRouteTarget } from '@/lib/routes';
import { useBuildTo } from './url-state';

type LinkProps = Omit<ComponentProps<typeof Link>, 'to'> & { to: IRouteTarget | string };

/** 站内链接：自动携带当前轨道与语言参数。 */
export function AppLink({ to, ...props }: LinkProps) {
  const build = useBuildTo();
  return <Link to={build(to)} {...props} />;
}

type NavLinkProps = Omit<ComponentProps<typeof NavLink>, 'to'> & { to: IRouteTarget | string };

export function AppNavLink({ to, ...props }: NavLinkProps) {
  const build = useBuildTo();
  return <NavLink to={build(to)} {...props} />;
}

/**
 * 页内锚点链接。Hash 路由下不能直接写 href="#id"（会被当成路由），
 * 这里改为“保留当前路径与查询参数、只替换 location.hash”，由 ScrollManager 负责滚动。
 */
export function AnchorLink({ id, ...props }: Omit<ComponentProps<typeof Link>, 'to'> & { id: string }) {
  const location = useLocation();
  return (
    <Link
      to={{ pathname: location.pathname, search: location.search, hash: `#${id}` }}
      replace
      preventScrollReset
      {...props}
    />
  );
}

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigation } from 'react-router';
import { OutlineContext, type IActiveOutline } from '@/app/outline-context';
import { ScrollManager } from '@/app/ScrollManager';
import { useUrlState } from '@/app/url-state';
import { ROUTES } from '@/lib/routes';
import { AppNoticeBar } from './AppNoticeBar';
import { ReadingProgressBar } from './ReadingProgressBar';
import { MobileDrawer, Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

/**
 * 搜索面板（Fuse.js 与索引构建）不进主包，页面空闲时预加载：
 * 用户按下 Ctrl/Cmd + K 后立刻输入，第一个字符也不会因为代码尚未加载而丢失。
 */
type SearchDialogComponent = typeof import('@/components/search/SearchDialog').SearchDialog;

/** 预加载完成后直接同步渲染，避免 React.lazy 即使模块已就绪也要挂起一次而吞掉按键。 */
let PreloadedSearchDialog: SearchDialogComponent | null = null;
const loadSearchDialog = () =>
  import('@/components/search/SearchDialog').then((module) => {
    PreloadedSearchDialog = module.SearchDialog;
    return module;
  });
const LazySearchDialog = lazy(async () => ({ default: (await loadSearchDialog()).SearchDialog }));

function usePreloadSearch(): void {
  useEffect(() => {
    const preload = (): void => void loadSearchDialog();
    if ('requestIdleCallback' in window) {
      const handle = window.requestIdleCallback(preload, { timeout: 3000 });
      return () => window.cancelIdleCallback(handle);
    }
    const timer = setTimeout(preload, 1500);
    return () => clearTimeout(timer);
  }, []);
}

/** 页面代码按需加载时，在顶部显示一条细的加载指示。 */
function NavigationIndicator() {
  const navigation = useNavigation();
  if (navigation.state === 'idle') return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden" role="status" aria-label="正在加载页面">
      <div className="h-full w-1/3 animate-pulse bg-accent" />
    </div>
  );
}

/** 聚合页把 ?q= 当作页面内的关键词筛选；其他页面上 ?q= 代表全局搜索面板的关键词。 */
const PAGES_WITH_KEYWORD_FILTER: readonly string[] = [ROUTES.cheatsheets, ROUTES.projects, ROUTES.resources];

export function AppLayout() {
  const { pathname } = useLocation();
  const { state, setUrlState } = useUrlState();
  const [focus, setFocus] = useState(false);
  const isLesson = /^\/learn\/[^/]+\/[^/]+/.test(pathname);
  const reading = isLesson && focus;
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [outline, setOutline] = useState<IActiveOutline | null>(null);
  const outlineApi = useMemo(() => ({ outline, setOutline }), [outline]);
  const hasKeywordFilter = PAGES_WITH_KEYWORD_FILTER.includes(pathname);
  usePreloadSearch();

  // 打开带 ?q= 的分享链接时，自动展开搜索面板（聚合页除外）。
  const initial = useRef({ q: state.q, pathname });
  useEffect(() => {
    if (initial.current.q.trim() && !PAGES_WITH_KEYWORD_FILTER.includes(initial.current.pathname)) {
      setSearchOpen(true);
    }
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    if (!hasKeywordFilter) setUrlState({ q: '' }, { replace: true });
  }, [hasKeywordFilter, setUrlState]);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  return (
    <OutlineContext value={outlineApi}>
      <ReadingProgressBar />
      <NavigationIndicator />
      <ScrollManager />
      <button
        type="button"
        onClick={() => document.getElementById('main-content')?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
      >
        跳到正文
      </button>
      <TopBar reading={reading} onFocus={isLesson ? () => setFocus(!focus) : undefined} onOpenSearch={() => setSearchOpen(true)} onOpenMenu={() => setDrawerOpen(true)} />
      <AppNoticeBar />
      <div className={reading ? 'ca-focus mx-auto flex max-w-[59rem]' : 'mx-auto flex max-w-[96rem]'}>
        {!reading && <Sidebar />}
        <main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 overflow-clip bg-surface outline-none lg:content-panel lg:mt-2 lg:mr-3 lg:mb-3 lg:min-h-[calc(100dvh-var(--header-height)-1.25rem)] lg:rounded-[24px]"
        >
          <Outlet />
        </main>
      </div>
      <MobileDrawer open={drawerOpen} onClose={closeDrawer} />
      {searchOpen &&
        (PreloadedSearchDialog ? (
          <PreloadedSearchDialog onClose={closeSearch} />
        ) : (
          <Suspense fallback={null}>
            <LazySearchDialog onClose={closeSearch} />
          </Suspense>
        ))}
    </OutlineContext>
  );
}

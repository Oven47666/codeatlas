import { Menu, Search } from 'lucide-react';
import { AppLink, AppNavLink } from '@/app/AppLink';
import { useCatalog } from '@/app/catalog-context';
import { useUrlState } from '@/app/url-state';
import { cn } from '@/lib/cn';
import { ROUTES, subjectPath } from '@/lib/routes';
import { ThemeToggle } from './ThemeToggle';
import { TrackSwitcher } from './TrackSwitcher';

export const HUB_LINKS = [
  { to: ROUTES.cheatsheets, label: '速查表' },
  { to: ROUTES.projects, label: '实战项目' },
  { to: ROUTES.resources, label: '资源中心' },
  { to: ROUTES.progress, label: '学习记录' },
] as const;

export function isMacPlatform(): boolean {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent);
}

/** 品牌标识：一段竖向轨道 + 两个站点，呼应目录树中的学习轨道。 */
export function BrandMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden>
      <rect width="24" height="24" rx="6" className="fill-accent" />
      <path d="M8 6v12" stroke="white" strokeWidth="2" strokeLinecap="round" />
      <circle cx="8" cy="7.5" r="2.3" fill="white" />
      <circle cx="8" cy="16.5" r="2.1" fill="none" stroke="white" strokeWidth="1.6" />
      <path d="M13 7.5h5M13 16.5h5" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function TopBar({ onOpenSearch, onOpenMenu }: { onOpenSearch: () => void; onOpenMenu: () => void }) {
  const index = useCatalog();
  const { state } = useUrlState();
  const shortcut = isMacPlatform() ? '⌘K' : 'Ctrl K';

  return (
    <header className="sticky top-0 z-40 h-(--header-height) border-b border-line bg-canvas/90 backdrop-blur supports-[backdrop-filter]:bg-canvas/75">
      <div className="mx-auto flex h-full max-w-[96rem] items-center gap-3 px-3 sm:px-5">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="打开目录"
          className="inline-flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink lg:hidden"
        >
          <Menu size={18} aria-hidden />
        </button>

        <AppLink to={ROUTES.home} className="flex items-center gap-2 font-semibold tracking-tight text-ink">
          <BrandMark />
          <span className="hidden sm:inline">CodeAtlas</span>
        </AppLink>

        <nav aria-label="学科" className="ml-2 hidden items-center gap-1 md:flex">
          {index.subjects.map((subject) => (
            <AppLink
              key={subject.id}
              to={subjectPath(subject.id)}
              aria-current={state.subject === subject.id ? 'true' : undefined}
              className={cn(
                'rounded-md px-2.5 py-1 text-[13.5px]',
                state.subject === subject.id ? 'bg-subtle font-medium text-ink' : 'text-ink-muted hover:text-ink',
              )}
            >
              {subject.name}
            </AppLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={onOpenSearch}
          className="ml-auto flex h-8 min-w-0 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-[13px] text-ink-faint hover:border-line-strong sm:w-64 lg:ml-6"
          aria-label={`搜索（快捷键 ${shortcut}）`}
        >
          <Search size={15} aria-hidden className="shrink-0" />
          <span className="hidden truncate sm:inline">搜索知识点、代码与资料</span>
          <kbd className="ml-auto hidden rounded border border-line px-1.5 font-sans text-[11px] text-ink-faint sm:inline">
            {shortcut}
          </kbd>
        </button>

        <div className="hidden sm:block">
          <TrackSwitcher size="sm" />
        </div>

        <nav aria-label="聚合页" className="hidden items-center gap-1 xl:flex">
          {HUB_LINKS.map((hub) => (
            <AppNavLink
              key={hub.to}
              to={hub.to}
              className={({ isActive }) =>
                cn('rounded-md px-2 py-1 text-[13.5px]', isActive ? 'font-medium text-ink' : 'text-ink-muted hover:text-ink')
              }
            >
              {hub.label}
            </AppNavLink>
          ))}
        </nav>

        <ThemeToggle />
      </div>
    </header>
  );
}

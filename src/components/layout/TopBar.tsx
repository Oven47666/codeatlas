import { BookOpen, Check, ChevronDown, Menu, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { useProgressSnapshot } from '@/app/adapters-context';
import { AppLink, AppNavLink } from '@/app/AppLink';
import { useCatalog } from '@/app/catalog-context';
import { useUrlState } from '@/app/url-state';
import { SubjectIcon } from '@/components/ui/SubjectIcon';
import { computeTrackProgress } from '@/core/progress/stats';
import { getTrackLessons } from '@/features/catalog/catalog-index';
import { cn } from '@/lib/cn';
import { formatPercent, TRACK_SHORT_LABELS } from '@/lib/labels';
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
      <rect width="24" height="24" rx="6.5" className="fill-brand" />
      <path d="M8 6v12" stroke="white" strokeWidth="2" strokeLinecap="round" />
      <circle cx="8" cy="7.5" r="2.3" fill="white" />
      <circle cx="8" cy="16.5" r="2.1" fill="none" stroke="white" strokeWidth="1.6" />
      <path d="M13 7.5h5M13 16.5h5" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 学科下拉选择器（Subject Switcher Dropdown）：
 * 顶栏固定只占一个紧凑按钮位，显示当前学科图标、名称与当前轨道进度摘要；
 * 点击展开全部已注册学科，扩展到 10+ 学科时依然保持单行顶栏不挤压不换行。
 */
function SubjectSwitcherDropdown() {
  const index = useCatalog();
  const snapshot = useProgressSnapshot();
  const { state } = useUrlState();
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const items = useMemo(
    () =>
      index.subjects.map((subject) => ({
        subject,
        progress: computeTrackProgress(state.track, getTrackLessons(index, subject.id, state.track), snapshot),
      })),
    [index, state.track, snapshot],
  );

  const currentItem = items.find((item) => item.subject.id === state.subject) ?? null;
  const displayItem = currentItem ?? items[0] ?? null;
  const totalCompleted = items.reduce((sum, item) => sum + item.progress.completed, 0);
  const totalLessons = items.reduce((sum, item) => sum + item.progress.total, 0);

  useEffect(() => {
    setOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event: MouseEvent): void => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!displayItem) return null;

  return (
    <div ref={containerRef} className="relative ml-1 hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="切换学科"
        className={cn(
          'inline-flex h-8 max-w-[14rem] items-center gap-2 rounded-full pr-2.5 pl-3 text-[13px] transition-[background-color,box-shadow]',
          open || currentItem
            ? 'bg-surface font-medium text-ink shadow-control'
            : 'bg-surface/80 text-ink-muted shadow-control hover:bg-surface hover:text-ink',
        )}
      >
        {currentItem ? (
          <>
            <SubjectIcon name={currentItem.subject.icon} size={15} className="shrink-0 text-accent" />
            <span className="truncate">{currentItem.subject.name}</span>
            <span className="shrink-0 rounded-full bg-subtle px-1.5 py-px text-[11px] font-normal text-ink-muted tabular-nums">
              {currentItem.progress.completed}/{currentItem.progress.total}
            </span>
          </>
        ) : (
          <>
            <BookOpen size={15} aria-hidden className="shrink-0 text-ink-muted" />
            <span className="truncate">选择学科</span>
            <span className="shrink-0 rounded-full bg-subtle px-1.5 py-px text-[11px] font-normal text-ink-faint tabular-nums">
              {totalCompleted}/{totalLessons}
            </span>
          </>
        )}
        <ChevronDown
          size={14}
          aria-hidden
          className={cn('shrink-0 text-ink-faint transition-transform duration-150', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div
          role="region"
          aria-label="全部注册学科"
          className="scrollbar-thin absolute top-full left-0 z-50 mt-2 max-h-[min(24rem,calc(100dvh-4.5rem))] w-72 overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-lift"
        >
          <div className="flex items-center justify-between px-2.5 py-1.5 text-[11.5px] text-ink-faint">
            <span>全部学科（{items.length}）</span>
            <span>{TRACK_SHORT_LABELS[state.track]}路线进度</span>
          </div>
          <ul className="space-y-0.5">
            {items.map(({ subject, progress }) => {
              const active = state.subject === subject.id;
              return (
                <li key={subject.id}>
                  <AppLink
                    to={subjectPath(subject.id)}
                    onClick={() => setOpen(false)}
                    aria-current={active ? 'true' : undefined}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors',
                      active ? 'bg-accent-soft/70 text-ink' : 'hover:bg-subtle text-ink',
                    )}
                  >
                    <SubjectIcon
                      name={subject.icon}
                      size={17}
                      className={cn('shrink-0', active ? 'text-accent' : 'text-ink-muted')}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={cn('truncate text-[13.5px]', active ? 'font-semibold text-accent' : 'font-medium')}>
                          {subject.name}
                        </span>
                        <span className="shrink-0 text-[11.5px] text-ink-muted tabular-nums">
                          {progress.completed}/{progress.total}（{formatPercent(progress.completionRate)}）
                        </span>
                      </div>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-subtle" aria-hidden>
                        <div
                          className={cn('h-full rounded-full', state.track === 'mvp' ? 'bg-mvp' : 'bg-full')}
                          style={{ width: formatPercent(progress.completionRate) }}
                        />
                      </div>
                    </div>
                    {active && <Check size={14} aria-hidden className="shrink-0 text-accent" />}
                  </AppLink>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

export function TopBar({ onOpenSearch, onOpenMenu, reading, onFocus }: { reading: boolean; onFocus?: () => void; onOpenSearch: () => void; onOpenMenu: () => void }) {
  const shortcut = isMacPlatform() ? '⌘K' : 'Ctrl K';

  return (
    <header className="glass sticky top-0 z-40 h-(--header-height) border-b border-line/70">
      <div className="mx-auto flex h-full max-w-[96rem] items-center gap-2.5 px-3 sm:px-5">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="打开目录"
          className="inline-flex size-9 items-center justify-center rounded-full text-ink-muted hover:bg-subtle hover:text-ink lg:hidden"
        >
          <Menu size={18} aria-hidden />
        </button>

        <AppLink to={ROUTES.home} className="flex shrink-0 items-center gap-2 font-semibold tracking-tight text-ink">
          <BrandMark />
          <span className="hidden sm:inline">CodeAtlas</span>
        </AppLink>

        <SubjectSwitcherDropdown />

        <button
          type="button"
          onClick={onOpenSearch}
          className="ml-auto flex h-9 min-w-0 items-center gap-2 rounded-full bg-subtle px-3.5 text-[13px] text-ink-faint transition-[background-color,box-shadow] hover:bg-surface hover:shadow-control sm:w-64 lg:ml-auto"
          aria-label={`搜索（快捷键 ${shortcut}）`}
        >
          <Search size={15} aria-hidden className="shrink-0" />
          <span className="hidden truncate sm:inline">搜索知识点、代码与资料</span>
          <kbd className="ml-auto hidden rounded-md bg-surface px-1.5 font-sans text-[11px] text-ink-faint shadow-[0_0_0_1px_var(--ca-line)] sm:inline">
            {shortcut}
          </kbd>
        </button>

        <div className="hidden md:block">
          <TrackSwitcher size="sm" />
        </div>

        <nav aria-label="聚合页" className="hidden shrink-0 items-center gap-1 xl:flex">
          {HUB_LINKS.map((hub) => (
            <AppNavLink
              key={hub.to}
              to={hub.to}
              className={({ isActive }) =>
                cn(
                  'rounded-full px-3 py-1.5 text-[13.5px] transition-colors',
                  isActive ? 'bg-accent-soft font-medium text-accent' : 'text-ink-muted hover:bg-subtle hover:text-ink',
                )
              }
            >
              {hub.label}
            </AppNavLink>
          ))}
        </nav>

        {onFocus && <button type="button" onClick={onFocus} aria-pressed={reading} title="隐藏或恢复两侧目录"
          className="hidden shrink-0 rounded-full border border-line px-3 py-1.5 text-[13px] text-ink-muted hover:bg-subtle aria-pressed:bg-accent-soft aria-pressed:text-accent lg:block">
          {reading ? '退出专注' : '专注阅读'}
        </button>}
        <ThemeToggle />
      </div>
    </header>
  );
}

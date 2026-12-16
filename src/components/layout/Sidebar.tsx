import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { AppNavLink } from '@/app/AppLink';
import { NavTree } from '@/components/nav/NavTree';
import { cn } from '@/lib/cn';
import { HUB_LINKS } from './TopBar';
import { TrackSwitcher } from './TrackSwitcher';

function HubLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <ul className="space-y-0.5">
      {HUB_LINKS.map((hub) => (
        <li key={hub.to}>
          <AppNavLink
            to={hub.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'block rounded-full px-3 py-1.5 text-[13.5px] transition-colors',
                isActive ? 'bg-accent-soft font-medium text-accent' : 'text-ink-muted hover:bg-subtle hover:text-ink',
              )
            }
          >
            {hub.label}
          </AppNavLink>
        </li>
      ))}
    </ul>
  );
}

/** 桌面端左侧栏。 */
export function Sidebar() {
  return (
    <aside className="scrollbar-thin sticky top-(--header-height) hidden h-[calc(100dvh-var(--header-height))] w-72 shrink-0 overflow-y-auto px-3 pt-5 pb-10 lg:block">
      <div className="mb-5 xl:hidden">
        <HubLinks />
      </div>
      <NavTree />
    </aside>
  );
}

/** 移动端抽屉：轨道切换、聚合页入口与完整目录树。 */
export function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="目录">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden />
      <div className="scrollbar-thin absolute inset-y-0 left-0 flex w-[min(20rem,88vw)] flex-col overflow-y-auto border-r border-line app-canvas px-3 pt-3 pb-10">
        <div className="mb-4 flex items-center justify-between">
          <TrackSwitcher size="sm" />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="关闭目录"
            className="inline-flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-subtle"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        <div className="mb-5">
          <HubLinks onNavigate={onClose} />
        </div>
        <NavTree onNavigate={onClose} />
      </div>
    </div>
  );
}

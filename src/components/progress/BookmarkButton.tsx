import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useAdapters, useProgressSnapshot } from '@/app/adapters-context';
import { bookmarkKey, isActiveBookmark } from '@/core/progress/reducers';
import { cn } from '@/lib/cn';
import type { BookmarkKind } from '@/types';

/** 收藏开关：状态直接读进度快照，其他标签页或导入备份后的变化会立即反映出来。 */
export function BookmarkButton({ kind, targetId, className }: { kind: BookmarkKind; targetId: string; className?: string }) {
  const { progress } = useAdapters();
  const snapshot = useProgressSnapshot();
  const active = isActiveBookmark(snapshot.bookmarks[bookmarkKey(kind, targetId)]);
  const Icon = active ? BookmarkCheck : Bookmark;

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => void progress.setBookmark(kind, targetId, !active)}
      className={cn(
        'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-[12.5px] font-medium',
        active
          ? 'border-accent/40 bg-accent-soft text-accent'
          : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink',
        className,
      )}
    >
      <Icon size={14} aria-hidden />
      {active ? '已收藏' : '收藏'}
    </button>
  );
}

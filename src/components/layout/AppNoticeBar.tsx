import { TriangleAlert, X } from 'lucide-react';
import { useLocation } from 'react-router';
import { AppLink } from '@/app/AppLink';
import { appNotices, useAppNotices } from '@/app/notices';
import { ROUTES } from '@/lib/routes';

/** 页面顶部的存储告警：提醒用户进度可能没有保存，并指向导出备份的位置。 */
export function AppNoticeBar() {
  const notices = useAppNotices();
  const { pathname } = useLocation();
  if (notices.length === 0) return null;

  return (
    <div role="alert" className="border-b border-eco/30 bg-eco-soft">
      <ul className="mx-auto max-w-[96rem] px-3 py-2 sm:px-5">
        {notices.map((notice) => (
          <li key={notice.id} className="flex items-start gap-2 py-0.5 text-[13px] leading-relaxed text-ink">
            <TriangleAlert size={15} className="mt-0.5 shrink-0 text-eco" aria-hidden />
            <span className="min-w-0 flex-1">
              {notice.message}
              {pathname !== ROUTES.progress && (
                <AppLink
                  to={{ pathname: ROUTES.progress, hash: 'progress-backup' }}
                  className="ml-2 font-medium text-accent hover:underline"
                >
                  打开备份与恢复
                </AppLink>
              )}
            </span>
            <button
              type="button"
              onClick={() => appNotices.dismiss(notice.id)}
              aria-label="关闭这条提示"
              className="inline-flex size-6 shrink-0 items-center justify-center rounded text-ink-muted hover:bg-surface hover:text-ink"
            >
              <X size={14} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

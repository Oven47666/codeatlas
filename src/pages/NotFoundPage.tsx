import { isRouteErrorResponse, useRouteError } from 'react-router';
import { AppLink } from '@/app/AppLink';
import { EmptyState, PageContainer, useDocumentTitle } from '@/components/ui/Page';
import { ROUTES } from '@/lib/routes';

export function NotFoundPage({ message }: { message?: string }) {
  useDocumentTitle('页面不存在');
  return (
    <PageContainer>
      <EmptyState
        title="页面不存在"
        action={
          <AppLink to={ROUTES.home} className="inline-flex h-8 items-center rounded-md bg-accent px-3 text-[13px] font-medium text-white dark:text-canvas">
            回到首页
          </AppLink>
        }
      >
        {message ?? '链接可能已失效，或者内容已经调整了位置。可以按 Ctrl K（Mac 上是 ⌘K）搜索想找的内容。'}
      </EmptyState>
    </PageContainer>
  );
}

/** 路由级错误边界：渲染异常时给出可操作的提示，而不是白屏。 */
export function RouteErrorPage() {
  const error = useRouteError();
  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : String(error);
  return (
    <div className="mx-auto max-w-xl px-6 py-24">
      <h1 className="text-xl font-semibold text-ink">页面渲染出错</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">
        这通常是内容数据与页面不匹配导致的。先刷新页面重试；如果问题仍然存在，检查最近修改过的 content/ 目录数据，下方是错误详情。
      </p>
      <pre className="mt-4 overflow-x-auto rounded-md border border-line bg-code p-3 font-mono text-[12.5px] whitespace-pre-wrap text-danger">
        {detail}
      </pre>
      <a href="#/" className="mt-6 inline-flex h-8 items-center rounded-md border border-line px-3 text-[13px] text-ink hover:border-line-strong">
        回到首页
      </a>
    </div>
  );
}

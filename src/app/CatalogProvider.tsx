import { useEffect, useState, type ReactNode } from 'react';
import { isAdapterError } from '@/adapters';
import { buildCatalogIndex, type ICatalogIndex } from '@/features/catalog/catalog-index';
import { useAdapters } from './adapters-context';
import { CatalogContext } from './catalog-context';

type CatalogState =
  | { status: 'loading' }
  | { status: 'ready'; index: ICatalogIndex }
  | { status: 'error'; message: string; details: readonly string[] };

/** 加载内容目录并建立索引；失败时展示可操作的错误信息（开发环境会列出每一条校验问题）。 */
export function CatalogProvider({ children }: { children: ReactNode }) {
  const { content } = useAdapters();
  const [state, setState] = useState<CatalogState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    content.loadCatalog().then(
      (catalog) => {
        if (!cancelled) setState({ status: 'ready', index: buildCatalogIndex(catalog) });
      },
      (error: unknown) => {
        if (cancelled) return;
        setState({
          status: 'error',
          message: error instanceof Error ? error.message : String(error),
          details: isAdapterError(error) ? error.details : [],
        });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [content]);

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-ink-faint" role="status">
        正在载入知识库目录
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-xl font-semibold text-danger">内容目录加载失败</h1>
        <p className="mt-3 text-ink-muted">{state.message}</p>
        {state.details.length > 0 && (
          <>
            <p className="mt-6 text-sm text-ink-muted">请按下列提示修改 content/ 目录中的数据后刷新页面：</p>
            <ul className="mt-3 space-y-1.5 rounded-lg border border-line bg-surface p-4 font-mono text-xs leading-relaxed text-ink-muted">
              {state.details.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          </>
        )}
      </main>
    );
  }

  return <CatalogContext value={state.index}>{children}</CatalogContext>;
}

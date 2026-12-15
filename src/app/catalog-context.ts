import { createContext, useContext } from 'react';
import type { ICatalogIndex } from '@/features/catalog/catalog-index';

export const CatalogContext = createContext<ICatalogIndex | null>(null);

/** 已加载并建好索引的内容目录（CatalogProvider 保证子树渲染时一定可用）。 */
export function useCatalog(): ICatalogIndex {
  const index = useContext(CatalogContext);
  if (!index) throw new Error('useCatalog 必须在 <CatalogProvider> 内使用');
  return index;
}

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { AdaptersContext } from '@/app/adapters-context';
import { CatalogProvider } from '@/app/CatalogProvider';
import { createBrowserAdapters } from '@/app/create-browser-adapters';
import { reportAdapterError } from '@/app/notices';
import { createAppRouter } from '@/app/router';
import './styles/index.css';
import './styles/learning.css';

// 适配器的非致命错误（例如 localStorage 写入失败）不打断学习，在页面顶部提示用户及时导出备份。
const adapters = createBrowserAdapters(reportAdapterError);
const router = createAppRouter();

const container = document.getElementById('root');
if (!container) throw new Error('index.html 缺少 #root 挂载点');

createRoot(container).render(
  <StrictMode>
    <AdaptersContext value={adapters}>
      <CatalogProvider>
        <RouterProvider router={router} />
      </CatalogProvider>
    </AdaptersContext>
  </StrictMode>,
);

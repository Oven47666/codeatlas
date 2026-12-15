import { createHashRouter } from 'react-router';
import { AppLayout } from '@/components/layout/AppLayout';
import { ROUTES } from '@/lib/routes';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage, RouteErrorPage } from '@/pages/NotFoundPage';
import { SubjectRoadmapPage } from '@/pages/SubjectRoadmapPage';

/**
 * Hash 路由：地址形如 `index.html#/learn/python/uv-venv?track=full#lesson-code`。
 * 静态托管（npx serve dist、GitHub Pages 子路径）都无需配置 SPA 回退规则。
 *
 * 首页与学科路线页随主包加载；知识页（Markdown 渲染链）、三大聚合页与学习记录页按路由懒加载，
 * 切换页面时旧页面保持显示，新页面代码就绪后再替换。所有 chunk 都在本地 dist 中，离线可用。
 */
export function createAppRouter() {
  return createHashRouter([
    {
      path: '/',
      element: <AppLayout />,
      errorElement: <RouteErrorPage />,
      // 直接打开懒加载页面的链接时，页面代码就绪前显示的占位。
      hydrateFallbackElement: (
        <p className="px-6 py-24 text-center text-[13.5px] text-ink-faint" role="status">
          正在载入页面
        </p>
      ),
      children: [
        { index: true, element: <HomePage /> },
        { path: ROUTES.subject, element: <SubjectRoadmapPage /> },
        {
          path: ROUTES.lesson,
          lazy: async () => ({ Component: (await import('@/pages/LessonPage')).LessonPage }),
        },
        {
          path: ROUTES.cheatsheets,
          lazy: async () => ({ Component: (await import('@/pages/CheatsheetHubPage')).CheatsheetHubPage }),
        },
        {
          path: ROUTES.projects,
          lazy: async () => ({ Component: (await import('@/pages/ProjectHubPage')).ProjectHubPage }),
        },
        {
          path: ROUTES.caseDetail,
          lazy: async () => ({ Component: (await import('@/pages/ProjectHubPage')).CaseDetailPage }),
        },
        {
          path: ROUTES.resources,
          lazy: async () => ({ Component: (await import('@/pages/ResourceHubPage')).ResourceHubPage }),
        },
        {
          path: ROUTES.progress,
          lazy: async () => ({ Component: (await import('@/pages/ProgressPage')).ProgressPage }),
        },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ]);
}

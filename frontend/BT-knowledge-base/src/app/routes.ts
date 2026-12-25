import { createBrowserRouter } from 'react-router';
import { Login } from '@/app/components/login';
import { Departments } from '@/app/components/departments';
import { Dashboard } from '@/app/components/dashboard';
import { AiSearch } from '@/app/components/ai-search';
import { ArticlesList } from '@/app/components/articles-list';
import { ArticleView } from '@/app/components/article-view';
import { ArticleEditor } from '@/app/components/article-editor';
import { ArticleImprove } from '@/app/components/article-improve';
import { UserManagement } from '@/app/components/user-management';
import { Settings } from '@/app/components/settings';
import { ProtectedLayout } from '@/app/auth';

export const router = createBrowserRouter([
  {
    path: '/login',
    Component: Login,
  },
  {
    path: '/',
    Component: ProtectedLayout,
    children: [
      {
        index: true,
        Component: Departments,
      },
      {
        path: 'docs',
        Component: ArticlesList,
      },
      {
        path: 'ask',
        Component: AiSearch,
      },
      {
        path: 'dashboard',
        Component: Dashboard,
      },
      {
        path: 'articles/:id',
        Component: ArticleView,
      },
      {
        path: 'articles/:id/edit',
        Component: ArticleEditor,
      },
      {
        path: 'articles/:id/improve',
        Component: ArticleImprove,
      },
      {
        path: 'users',
        Component: UserManagement,
      },
      {
        path: 'settings',
        Component: Settings,
      },
    ],
  },
]);

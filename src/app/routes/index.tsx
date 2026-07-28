import { createBrowserRouter, type RouteObject } from 'react-router-dom';

import { App } from '@/app/App';
import { AuthenticatedLayout } from '@/app/layouts/AuthenticatedLayout';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { LoginPage, RequireAnonymous, RequireAuthentication } from '@/features/auth';
import { AcceptInvitationPage, GroupsPage } from '@/features/groups';
import { RecipesPage } from '@/features/recipes';
import { PreparationSession } from '@/features/preparations';

import { FoundationPage } from './FoundationPage';
import { NotFoundPage } from './NotFoundPage';

export const appRoutes: RouteObject[] = [
  {
    path: '/',
    element: <App />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, element: <FoundationPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        element: <RequireAnonymous />,
        children: [{ path: 'entrar', element: <LoginPage /> }],
      },
      {
        element: <RequireAuthentication />,
        children: [
          {
            path: 'app',
            element: <AuthenticatedLayout />,
            children: [
              { index: true, element: <GroupsPage /> },
              { path: 'receitas', element: <RecipesPage /> },
              { path: 'preparo/:id', element: <PreparationSession /> },
              { path: 'convite/:inviteCode', element: <AcceptInvitationPage /> },
            ],
          },
        ],
      },
    ],
  },
];

export const router = createBrowserRouter(appRoutes);

import { createBrowserRouter, type RouteObject } from 'react-router-dom';

import { App } from '@/app/App';
import { AuthenticatedLayout } from '@/app/layouts/AuthenticatedLayout';
import { PublicLayout } from '@/app/layouts/PublicLayout';

import { AuthenticatedPlaceholderPage } from './AuthenticatedPlaceholderPage';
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
        path: 'app',
        element: <AuthenticatedLayout />,
        children: [{ index: true, element: <AuthenticatedPlaceholderPage /> }],
      },
    ],
  },
];

export const router = createBrowserRouter(appRoutes);

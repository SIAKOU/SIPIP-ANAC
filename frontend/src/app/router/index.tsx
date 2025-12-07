import { Suspense, lazy } from 'react';
import { Outlet, RouteObject } from 'react-router-dom';
import RootLayout from '@/shared/components/layout/RootLayout'; // Ensure this path is correct
import PageLoader from '@/shared/components/PageLoader'; // Will create this component

// Lazy load pages
const DashboardPage = lazy(() => import('@/features/dashboard/pages/DashboardPage'));
const CamerasPage = lazy(() => import('@/features/cameras/pages/CamerasPage'));
const CameraDetailPage = lazy(() => import('@/features/cameras/pages/CameraDetailPage'));
const IncidentsPage = lazy(() => import('@/features/incidents/pages/IncidentsPage'));
const IncidentDetailPage = lazy(() => import('@/features/incidents/pages/IncidentDetailPage'));
const AnalyticsPage = lazy(() => import('@/features/analytics/pages/AnalyticsPage'));
const ChatAIPage = lazy(() => import('@/features/chat-ai/pages/ChatAIPage'));
const SettingsPage = lazy(() => import('@/features/settings/pages/SettingsPage'));
const UsersPage = lazy(() => import('@/features/admin/pages/UsersPage')); // Placeholder
const LogsPage = lazy(() => import('@/features/admin/pages/LogsPage')); // Placeholder
const NotFoundPage = lazy(() => import('@/shared/pages/NotFoundPage'));

/**
 * Defines the main application routes as an array of RouteObject.
 * This structure is used by react-router-dom's useRoutes hook in App.tsx.
 */
export const mainRoutes: RouteObject[] = [
  {
    path: '/',
    element: (
      <Suspense fallback={<PageLoader />}>
        <RootLayout>
          <Outlet />
        </RootLayout>
      </Suspense>
    ),
    children: [
      { index: true, element: <DashboardPage /> }, // Default route for '/'
      { path: 'cameras', element: <CamerasPage /> },
      { path: 'cameras/:id', element: <CameraDetailPage /> },
      { path: 'incidents', element: <IncidentsPage /> },
      { path: 'incidents/:id', element: <IncidentDetailPage /> },
      { path: 'analytics', element: <AnalyticsPage /> },
      { path: 'chat', element: <ChatAIPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'users', element: <UsersPage /> },
      { path: 'logs', element: <LogsPage /> },
      { path: '*', element: <NotFoundPage /> }, // Catch-all for 404
    ],
  },
];
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { RequireAuth, GuestOnly, Loading } from './guards';

// Pages — semua lazy-loaded untuk code splitting
const LoginPage       = lazy(() => import('../pages/LoginPage'));
const RegisterPage    = lazy(() => import('../pages/RegisterPage'));
const DashboardPage   = lazy(() => import('../pages/DashboardPage'));
const SelectCatPage   = lazy(() => import('../pages/SelectCatPage'));
const CustomizerPage  = lazy(() => import('../pages/CustomizerPage'));
const ArenaPage       = lazy(() => import('../pages/ArenaPage'));
const ResultPage      = lazy(() => import('../pages/ResultPage'));
const ProfilePage     = lazy(() => import('../pages/ProfilePage'));
const SettingsPage    = lazy(() => import('../pages/SettingsPage'));

function wrap(el: React.ReactNode) {
  return <Suspense fallback={<Loading />}>{el}</Suspense>;
}

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/dashboard" replace /> },

  // Guest-only
  { path: '/login',    element: <GuestOnly>{wrap(<LoginPage />)}</GuestOnly> },
  { path: '/register', element: <GuestOnly>{wrap(<RegisterPage />)}</GuestOnly> },

  // Protected
  { path: '/dashboard',  element: <RequireAuth>{wrap(<DashboardPage />)}</RequireAuth> },
  { path: '/cats',       element: <RequireAuth>{wrap(<SelectCatPage />)}</RequireAuth> },
  { path: '/cats/:id/customize', element: <RequireAuth>{wrap(<CustomizerPage />)}</RequireAuth> },
  { path: '/arena',      element: <RequireAuth>{wrap(<ArenaPage />)}</RequireAuth> },
  { path: '/result/:matchId', element: <RequireAuth>{wrap(<ResultPage />)}</RequireAuth> },
  { path: '/profile',    element: <RequireAuth>{wrap(<ProfilePage />)}</RequireAuth> },
  { path: '/settings',   element: <RequireAuth>{wrap(<SettingsPage />)}</RequireAuth> },
]);

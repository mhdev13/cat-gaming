import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

/** Redirect ke /login jika belum auth */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}

/** Redirect ke /dashboard jika sudah auth */
export function GuestOnly({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <>{children}</>;
}

export function Loading() {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
      <span className="size-8 border-2 border-zinc-700 border-t-orange-500 rounded-full animate-spin" />
    </div>
  );
}

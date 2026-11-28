import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="bg-surface border border-default rounded-xl px-6 py-5 flex items-center gap-3">
          <div className="w-4 h-4 rounded-full border-2 border-accent-primary border-t-transparent animate-spin" />
          <span className="text-[14px] font-medium text-secondary">
            Memverifikasi sesi belajar...
          </span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

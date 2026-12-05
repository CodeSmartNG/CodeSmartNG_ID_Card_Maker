// frontend/src/components/layout/ProtectedRoute.jsx
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Spinner from '../ui/Spinner';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    // `index.html` splash is on screen during initial render.
    // Only show a spinner if auth bootstrap outlasts it.
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-to-br from-slate-50 to-indigo-50/50 font-sans">
        <div className="flex flex-col items-center gap-4">
          <Spinner />
          <p className="text-sm font-semibold text-slate-500 tracking-wide">
            Verifying your session…
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    );
  }

  return <Outlet />;
}

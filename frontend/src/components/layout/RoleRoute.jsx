// frontend/src/components/layout/RoleRoute.jsx
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';

/**
 * Requires an authenticated user with one of the given roles.
 * Assumes it's nested inside <ProtectedRoute /> (auth already checked).
 *
 * Usage:
 *   <Route element={<RoleRoute roles={['ADMIN']} />}>
 *     <Route path="/staff" element={<Staff />} />
 *   </Route>
 */
export default function RoleRoute({ roles = [], fallback = '/dashboard' }) {
  const { user } = useAuth();
  const toast = useToast();
  const location = useLocation();

  // Defensive: not logged in (shouldn't happen inside ProtectedRoute)
  if (!user) return <Navigate to="/login" replace />;

  // Normalize for case-insensitive comparison
  const normalizedRoles = roles.map((r) => String(r).toUpperCase());
  const userRole = String(user.role ?? '').toUpperCase();

  // No roles specified = route is open to any authenticated user
  if (normalizedRoles.length === 0) return <Outlet />;

  // Role check failed — notify and redirect
  if (!normalizedRoles.includes(userRole)) {
    toast?.error?.('You do not have permission to access that page.');
    return (
      <Navigate
        to={fallback}
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  return <Outlet />;
}

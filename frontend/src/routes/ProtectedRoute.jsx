import { Navigate, Outlet, useLocation } from 'react-router-dom';
import FullPageLoader from '../components/FullPageLoader';
import { useAuth } from '../context/useAuth';

/**
 * Wraps pages that need a signed-in user.
 * Pass allowedRoles to limit a group of pages to certain roles.
 */
export default function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoader />;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // A temporary password must be changed before anything else is allowed.
  if (user.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }

  return <Outlet />;
}
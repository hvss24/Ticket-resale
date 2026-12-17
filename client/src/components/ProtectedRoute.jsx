import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function ProtectedRoute({ children, requiredRole }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="Checking your session">
      <span className="size-9 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-700" />
    </div>;
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (requiredRole && user.role !== requiredRole) return <Navigate to="/" replace />;
  return children;
}

export function UserRoute({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}

export function AdminRoute({ children }) {
  return <ProtectedRoute requiredRole="admin">{children}</ProtectedRoute>;
}

export default ProtectedRoute;

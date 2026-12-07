import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="p-8 text-center text-slate-600">Restoring your session...</div>;
  }
  return user ? <Navigate to="/dashboard" replace /> : <Outlet />;
}

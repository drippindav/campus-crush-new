import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  // 1. Wait for the auth check to finish
  if (loading) {
    return <div className="page-center"><h2>Loading...</h2></div>;
  }

  // 2. If there is no user, kick them to login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // 3. If there is a user, render the page they asked for
  return children;
}
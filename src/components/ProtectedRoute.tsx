import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, admin, loading } = useAuth();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F4F4]">
      <div className="w-8 h-8 border-4 border-[#1D1D1B] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!token || !admin) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

export default ProtectedRoute;

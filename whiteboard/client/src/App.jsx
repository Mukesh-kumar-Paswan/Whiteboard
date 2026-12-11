import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { CrayonTextureFilter } from './components/common/AnimatedAnimals';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import WhiteboardRoom from './pages/WhiteboardRoom';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="sketch-paper flex h-screen w-screen items-center justify-center">
        <div className="sketch-island flex items-center gap-3 px-5 py-3">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
          <span className="font-hand text-base font-medium">Loading ArchBoard...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    const redirectPath = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirectPath)}`} replace />;
  }

  return children;
};

export default function App() {
  const { isAuthenticated, loading } = useAuth();

  return (
    <>
      <CrayonTextureFilter />
      <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/room/:roomId"
        element={
          <ProtectedRoute>
            <WhiteboardRoom />
          </ProtectedRoute>
        }
      />
      <Route
        path="/"
        element={
          loading ? (
            <div className="sketch-paper flex h-screen w-screen items-center justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
            </div>
          ) : (
            <Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />
          )
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}
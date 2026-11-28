// Sends visitors who are not logged in as staff to the login page.
// (This only hides the pages - the real protection is on the backend, which
// rejects staff API requests without a valid token.)

import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { LoadingState } from './StateViews.jsx';

export default function ProtectedRoute({ children }) {
  const { isStaff, checking } = useAuth();
  const location = useLocation();

  if (checking) return <LoadingState message="Checking your session..." />;
  if (!isStaff) return <Navigate to="/staff/login" replace state={{ from: location.pathname }} />;
  return children;
}

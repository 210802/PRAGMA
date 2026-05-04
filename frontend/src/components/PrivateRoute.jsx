import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function PrivateRoute({ children, allowedRoles }) {
  const { user, role } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/signin" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    const fallback = role === 'field_agent' ? '/agent'
                   : role === 'msme_user'   ? '/mobile'
                   : '/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return children;
}

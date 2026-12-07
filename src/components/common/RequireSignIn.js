import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function RequireSignIn({ children }) {
  const { isSignedIn } = useAuth();
  const location = useLocation();
  return isSignedIn ? children : <Navigate to="/sign-in" replace state={{ from: location }} />;
}

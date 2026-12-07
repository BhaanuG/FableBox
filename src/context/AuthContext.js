import React, { createContext, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [isSignedIn, setIsSignedIn] = useState(() => sessionStorage.getItem('bingeo-session') === 'active');
  const signIn = () => {
    sessionStorage.setItem('bingeo-session', 'active');
    setIsSignedIn(true);
  };
  const signOut = () => {
    sessionStorage.removeItem('bingeo-session');
    setIsSignedIn(false);
  };
  const value = useMemo(() => ({ isSignedIn, signIn, signOut }), [isSignedIn]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used within AuthProvider');
  return auth;
}

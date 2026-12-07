import React, { createContext, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [isSignedIn, setIsSignedIn] = useState(() => sessionStorage.getItem('bingeo-session') === 'active');
  const [profile, setProfile] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('bingeo-profile') || 'null') || { name: 'Bingeo Member', email: '' }; }
    catch { return { name: 'Bingeo Member', email: '' }; }
  });
  const signIn = (email = '', name = '') => {
    const nextProfile = { name: name || email.split('@')[0] || 'Bingeo Member', email };
    sessionStorage.setItem('bingeo-session', 'active');
    sessionStorage.setItem('bingeo-profile', JSON.stringify(nextProfile));
    setProfile(nextProfile);
    setIsSignedIn(true);
  };
  const signOut = () => {
    sessionStorage.removeItem('bingeo-session');
    sessionStorage.removeItem('bingeo-profile');
    setProfile({ name: 'Bingeo Member', email: '' });
    setIsSignedIn(false);
  };
  const value = useMemo(() => ({ isSignedIn, profile, signIn, signOut }), [isSignedIn, profile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used within AuthProvider');
  return auth;
}

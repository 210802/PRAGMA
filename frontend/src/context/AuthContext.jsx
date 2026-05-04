import React from 'react';
import { supabase } from '../lib/supabase';
import { setAuthToken } from '../lib/api';

export const ROLE_LABELS = {
  owner:        'NBFC Manager',
  field_agent:  'Field Agent',
  msme_user:    'MSME Owner',
  nbfc_manager: 'NBFC Manager',
};

const ROLE_REDIRECTS = {
  owner:        '/dashboard',
  nbfc_manager: '/dashboard',
  field_agent:  '/agent',
  msme_user:    '/mobile',
};

export const AuthCtx = React.createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = React.useState(null);
  const [token, setToken] = React.useState(null);
  const [role, setRole] = React.useState(null);
  const [isLoading, setIsLoading] = React.useState(false);

  // Listen for Supabase auth state changes (handles silent token refresh)
  React.useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session) {
          const newToken = session.access_token;
          const r = session.user?.app_metadata?.role || 'owner';
          setUser(session.user);
          setToken(newToken);
          setRole(r);
          setAuthToken(newToken);
        } else {
          setUser(null);
          setToken(null);
          setRole(null);
          setAuthToken(null);
        }
      },
    );
    return () => subscription.unsubscribe();
  }, []);

  async function signIn(email, password) {
    setIsLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    setIsLoading(false);

    if (error) {
      throw new Error(error.message);
    }

    const r = data.user?.app_metadata?.role || 'owner';
    setUser(data.user);
    setToken(data.session.access_token);
    setRole(r);
    setAuthToken(data.session.access_token);

    return { redirect: ROLE_REDIRECTS[r] || '/dashboard' };
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUser(null);
    setToken(null);
    setRole(null);
    setAuthToken(null);
  }

  return (
    <AuthCtx.Provider value={{ user, token, role, isLoading, signIn, signOut, ROLE_LABELS }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  return React.useContext(AuthCtx);
}

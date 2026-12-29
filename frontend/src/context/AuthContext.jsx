import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { api, clearToken, getToken, setExpiredHandler, setToken } from '../lib/api.js';
import { parseError } from '../lib/errors.js';
import { useToast } from './ToastContext.jsx';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (getToken() ? 'loading' : 'anonymous'));
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const toast = useToast();

  const signIn = useCallback((token, userData) => {
    setToken(token);
    setUser(userData);
    setStatus('authenticated');
  }, []);

  const signOut = useCallback(() => {
    clearToken();
    setUser(null);
    setStatus('anonymous');
  }, []);

  const validate = useCallback(async () => {
    setStatus('loading');
    try {
      const { data } = await api.get('/auth/me');
      if (!getToken()) return;
      setUser(data.user);
      setStatus('authenticated');
    } catch (e) {
      if (!getToken()) return; // 401 já tratado pelo interceptor
      setError(parseError(e).message);
      setStatus('offline');
    }
  }, []);

  useEffect(() => {
    setExpiredHandler(() => {
      signOut();
      toast('Sua sessão expirou', 'error');
      navigate('/login', { replace: true });
    });
  }, [signOut, toast, navigate]);

  useEffect(() => { if (getToken()) validate(); }, [validate]);

  return (
    <AuthContext.Provider value={{ user, status, error, signIn, signOut, retry: validate }}>
      {children}
    </AuthContext.Provider>
  );
}
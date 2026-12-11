import { createContext, useCallback, useEffect, useState } from 'react';
import { TOKEN_KEY } from '../services/api';
import { authService } from '../services/authService';

export const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadAlerts, setUnreadAlerts] = useState(0);

  const refreshAlerts = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setUnreadAlerts(0);
      return;
    }
    try {
      const res = await authService.getAlerts();
      setUnreadAlerts(res.unreadCount || 0);
    } catch (_err) {
      setUnreadAlerts(0);
    }
  }, []);

  const bootstrap = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setMember(null);
      setLoading(false);
      return;
    }
    try {
      const me = await authService.whoami();
      setMember(me);
      await refreshAlerts();
    } catch (_err) {
      localStorage.removeItem(TOKEN_KEY);
      setMember(null);
    } finally {
      setLoading(false);
    }
  }, [refreshAlerts]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const setSession = useCallback(
    async (token, nextMember) => {
      localStorage.setItem(TOKEN_KEY, token);
      setMember(nextMember);
      await refreshAlerts();
    },
    [refreshAlerts]
  );

  const clearSession = useCallback(async () => {
    try {
      await authService.signout();
    } catch (_err) {
      // ignore network failure on signout
    }
    localStorage.removeItem(TOKEN_KEY);
    setMember(null);
    setUnreadAlerts(0);
  }, []);

  return (
    <SessionContext.Provider
      value={{
        member,
        loading,
        unreadAlerts,
        setMember,
        setSession,
        clearSession,
        refreshAlerts,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

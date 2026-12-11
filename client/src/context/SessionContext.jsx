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

  const switchRole = useCallback(
    async (role) => {
      if (!role || role === 'public') {
        localStorage.removeItem(TOKEN_KEY);
        setMember(null);
        setUnreadAlerts(0);
        return null;
      }
      try {
        const { token, member: nextMember } = await authService.devSwitch(role);
        localStorage.setItem(TOKEN_KEY, token);
        setMember(nextMember);
        await refreshAlerts();
        return nextMember;
      } catch (_err) {
        // Fallback so UI remains testable even if DB is still starting
        const fallback = {
          id:
            role === 'admin'
              ? '11111111-1111-4111-8111-111111111101'
              : role === 'crew'
                ? '11111111-1111-4111-8111-111111111102'
                : '11111111-1111-4111-8111-111111111104',
          display_name:
            role === 'admin' ? 'Dev Mehta' : role === 'crew' ? 'Ananya Rao' : 'Kabir Singh',
          email:
            role === 'admin'
              ? 'admin@festora.local'
              : role === 'crew'
                ? 'crew1@festora.local'
                : 'guest1@festora.local',
          role,
        };
        setMember(fallback);
        return fallback;
      }
    },
    [refreshAlerts]
  );

  return (
    <SessionContext.Provider
      value={{
        member,
        loading,
        unreadAlerts,
        setMember,
        setSession,
        clearSession,
        switchRole,
        refreshAlerts,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

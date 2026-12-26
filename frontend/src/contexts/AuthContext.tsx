import React, { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { Usuario, AuthResponse } from '../types';
import toast from 'react-hot-toast';

interface AuthContextType {
  user: Usuario | null;
  token: string | null;
  login: (loginInput: string, senha: string) => Promise<void>;
  logout: () => void;
  loading: boolean;
  updateUser: (user: Usuario) => void;
}

// O frontend e a API compartilham o mesmo domínio em produção.
const API_BASE_URL = '';
const SESSION_IDLE_LIMIT_MS = 2 * 60 * 60 * 1000;
const REFRESH_BEFORE_EXPIRATION_MS = 5 * 60 * 1000;
const ACTIVITY_STORAGE_KEY = 'lastActivityAt';

const readTokenTimestamp = (token: string, claim: 'iat' | 'exp'): number | null => {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(window.atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')));
    return typeof decoded[claim] === 'number' ? decoded[claim] * 1000 : null;
  } catch {
    return null;
  }
};

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<Usuario | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [lastActivityAt, setLastActivityAt] = useState(0);
  const [loading, setLoading] = useState(true);
  const lastActivityRef = useRef(0);
  const refreshInProgressRef = useRef(false);

  const clearSession = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userId');
    localStorage.removeItem(ACTIVITY_STORAGE_KEY);
    lastActivityRef.current = 0;
    setLastActivityAt(0);
    setUser(null);
    setToken(null);
  }, []);

  const expireSession = useCallback(() => {
    clearSession();
    toast.error('Sua sessão expirou. Entre novamente para continuar.');
  }, [clearSession]);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  useEffect(() => {
    if (token) {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser));
        } catch {
          clearSession();
        }
      }

      const storedActivityAt = Number(localStorage.getItem(ACTIVITY_STORAGE_KEY));
      // Para sessões antigas sem registro de atividade, use a emissão do próprio JWT
      // para não reiniciar o prazo de duas horas simplesmente ao recarregar a página.
      const initialActivityAt = storedActivityAt || readTokenTimestamp(token, 'iat');
      if (!initialActivityAt || Date.now() - initialActivityAt >= SESSION_IDLE_LIMIT_MS) {
        expireSession();
      } else {
        lastActivityRef.current = initialActivityAt;
        setLastActivityAt(initialActivityAt);
        localStorage.setItem(ACTIVITY_STORAGE_KEY, String(initialActivityAt));
      }
    }
    setLoading(false);
  // A inicialização é executada uma vez; login/refresh controlam o estado em seus próprios fluxos.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!token || loading) return;

    const recordActivity = () => {
      const now = Date.now();
      if (now - lastActivityRef.current >= SESSION_IDLE_LIMIT_MS) {
        expireSession();
        return;
      }
      // Limita gravações durante movimentos contínuos do ponteiro sem ignorar atividade real.
      if (now - lastActivityRef.current < 1000) return;
      lastActivityRef.current = now;
      localStorage.setItem(ACTIVITY_STORAGE_KEY, String(now));
      setLastActivityAt(now);
    };

    document.addEventListener('pointerdown', recordActivity, true);
    document.addEventListener('pointermove', recordActivity, { capture: true, passive: true });
    document.addEventListener('keydown', recordActivity, true);
    document.addEventListener('touchstart', recordActivity, { capture: true, passive: true });
    return () => {
      document.removeEventListener('pointerdown', recordActivity, true);
      document.removeEventListener('pointermove', recordActivity, true);
      document.removeEventListener('keydown', recordActivity, true);
      document.removeEventListener('touchstart', recordActivity, true);
    };
  }, [token, loading, lastActivityAt, expireSession]);

  useEffect(() => {
    if (!token || loading || !lastActivityAt) return;

    const now = Date.now();
    const idleDeadline = lastActivityAt + SESSION_IDLE_LIMIT_MS;
    if (now >= idleDeadline) {
      expireSession();
      return;
    }

    const expiresAt = readTokenTimestamp(token, 'exp') ?? idleDeadline;
    const refreshAt = Math.min(idleDeadline, expiresAt - REFRESH_BEFORE_EXPIRATION_MS);
    const delay = Math.max(0, refreshAt - now);
    const timer = window.setTimeout(async () => {
      if (Date.now() - lastActivityRef.current >= SESSION_IDLE_LIMIT_MS) {
        expireSession();
        return;
      }
      if (refreshInProgressRef.current) return;

      refreshInProgressRef.current = true;
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error('Refresh JWT recusado');
        const data: AuthResponse = await response.json();
        if (!data?.token) throw new Error('Resposta de refresh inválida');

        // Evita sobrescrever ou encerrar outra sessão iniciada enquanto o refresh estava em voo.
        if (localStorage.getItem('token') !== token) return;
        localStorage.setItem('token', data.token);
        setToken(data.token);
        window.dispatchEvent(new Event('auth:token-updated'));
      } catch {
        if (localStorage.getItem('token') === token) expireSession();
      } finally {
        refreshInProgressRef.current = false;
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [token, lastActivityAt, loading, expireSession]);

  const login = async (loginStr: string, senha: string) => {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: loginStr, senha }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = 'Erro ao fazer login';
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.message || errorJson.error || errorMessage;
      } catch {
        if (errorText) errorMessage = errorText;
      }
      throw new Error(errorMessage);
    }

    const textData = await response.text();
    if (!textData) throw new Error('O servidor respondeu sem conteúdo (corpo vazio).');
    const data: AuthResponse = JSON.parse(textData);

    localStorage.setItem('token', data.token);
    localStorage.setItem('userId', String(data.userId));
    const activityAt = Date.now();
    localStorage.setItem(ACTIVITY_STORAGE_KEY, String(activityAt));
    lastActivityRef.current = activityAt;
    setLastActivityAt(activityAt);

    const fallbackUser = {
      id: data.userId,
      login: data.login,
      nome: data.nome,
      email: '',
      telefone: '',
      // O login devolve `tipoUsuario`; normaliza para maiúsculas para que
      // comparações como user.tipo === "PROFESSOR" nunca falhem por casing.
      tipo: String((data as any).tipoUsuario ?? (data as any).tipo ?? '').trim().toUpperCase(),
      instituicao: '',
      avatar: '',
      bio: '',
      criadoEm: '',
    } as unknown as Usuario;

    let userData: Usuario = fallbackUser;
    try {
      const userResponse = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${data.token}` },
      });
      if (userResponse.ok) {
        const userText = await userResponse.text();
        if (userText) {
          const parsed = JSON.parse(userText) as any;
          // /me devolve `tipo`, mas aceita legado `tipoUsuario` e normaliza o casing.
          parsed.tipo = String(parsed.tipo ?? parsed.tipoUsuario ?? fallbackUser.tipo ?? '')
            .trim()
            .toUpperCase();
          userData = parsed as Usuario;
        }
      }
    } catch {
      // Mantém os dados retornados pelo endpoint de login.
    }

    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    setToken(data.token);
  };

  const updateUser = useCallback((userData: Usuario) => {
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { Admin, Faculty, Student, UserRole } from '../types';
import { setAuthTokens, clearAuthTokens, getAccessToken } from '../services/api';
import { campusApi } from '../services/campusApi';

type User = Admin | Faculty | Student;

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuth = !!user;

  useEffect(() => {
    const initAuth = async () => {
      const token = getAccessToken();
      if (token) {
        try {
          const response = await campusApi.getProfile();
          if (response.success && response.data) {
            setUser(response.data);
            setRole(response.data.role);
            sessionStorage.setItem('user', JSON.stringify(response.data));
          } else {
            clearAuthTokens();
          }
        } catch {
          clearAuthTokens();
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);

    try {
      const response = await campusApi.login(email, password);

      if (response.success && response.data) {
        const { user: loggedInUser, token, refreshToken } = response.data;
        setAuthTokens(token, refreshToken);
        sessionStorage.setItem('user', JSON.stringify(loggedInUser));
        setUser(loggedInUser);
        setRole(loggedInUser.role);
        return { success: true };
      }

      return { success: false, message: response.message || 'Invalid credentials' };
    } catch (error) {
      return { success: false, message: error instanceof Error ? error.message : 'Login failed' };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    clearAuthTokens();
    setUser(null);
    setRole(null);
    window.location.href = '/login';
  }, []);

  const refreshUser = useCallback(async () => {
    if (!user) return;

    try {
      const response = await campusApi.getProfile();
      if (response.success && response.data) {
        sessionStorage.setItem('user', JSON.stringify(response.data));
        setUser(response.data);
        setRole(response.data.role);
      }
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, role, isLoading, isAuthenticated: isAuth, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Role-based access hook
export function useRoleAccess(allowedRoles: UserRole[]) {
  const { role, isLoading } = useAuth();

  const hasAccess = role ? allowedRoles.includes(role) : false;

  return { hasAccess, isLoading, role };
}
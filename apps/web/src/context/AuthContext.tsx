import React, { createContext, useContext, useState, useEffect } from 'react';

export interface User {
  id: string;
  phone: string;
  name?: string;
  email?: string;
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (token: string, user: User) => void;
  loginWithOtp: (phone: string, otp: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem('printnova_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('printnova_token');
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);

  const login = (accessToken: string, authenticatedUser: User) => {
    setUser(authenticatedUser);
    setToken(accessToken);
    localStorage.setItem('printnova_user', JSON.stringify(authenticatedUser));
    localStorage.setItem('printnova_token', accessToken);
  };

  const loginWithOtp = async (phone: string, otp: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/v1/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Authentication failed');
        return false;
      }

      login(data.accessToken, data.user);
      return true;
    } catch (err) {
      console.error(err);
      alert('Failed to connect to authentication backend server');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    if (token) {
      fetch('/api/v1/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }

    setUser(null);
    setToken(null);
    localStorage.removeItem('printnova_user');
    localStorage.removeItem('printnova_token');
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, loginWithOtp, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

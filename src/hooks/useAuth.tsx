import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { authApi } from '@/services/api';
import api from '@/services/api';

export interface User {
  id: number;
  email: string;
  username: string;
  avatar?: string;
  status: 'online' | 'offline' | 'typing';
  role: 'admin' | 'moderator' | 'user';
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signUp: (email: string, password: string, username: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }

      const response = await api.get('/users/me');
      const userData = response.data;
      setUser(userData);
      // Store user ID for later use
      localStorage.setItem('user_id', userData.id.toString());
    } catch (error) {
      console.error("Failed to fetch user", error);
      localStorage.removeItem('token');
      localStorage.removeItem('user_id');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  const signUp = async (email: string, password: string, username: string) => {
    try {
      const response = await authApi.register({ email, password, username });
      // Automatically sign in after signup
      const loginResponse = await authApi.login({ email, password });
      const { access_token } = loginResponse.data;
      localStorage.setItem('token', access_token);
      await fetchUser();
      return { error: null };
    } catch (error: any) {
      console.error('Signup error:', error);
      return { error: error.response?.data?.detail || error.message };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const response = await authApi.login({ email, password });
      const { access_token, user: userData } = response.data;
      localStorage.setItem('token', access_token);
      
      // If user data is in response, use it; otherwise fetch it
      if (userData) {
        setUser(userData);
        localStorage.setItem('user_id', userData.id.toString());
      } else {
        await fetchUser();
      }
      
      return { error: null };
    } catch (error: any) {
      console.error('Login error:', error);
      return { error: error.response?.data?.detail || "Login failed" };
    }
  };

  const signOut = async () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user_id');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      signUp,
      signIn,
      signOut,
      isAuthenticated: !!user
    }}>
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

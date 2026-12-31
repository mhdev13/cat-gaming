import { create } from 'zustand';
import type { PlayerProfile, User } from '../types';
import { authApi } from '../services/api';

interface AuthState {
  user: User | null;
  profile: PlayerProfile | null;
  token: string | null;
  isAuthenticated: boolean;

  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  fetchProfile: () => Promise<void>;
  setToken: (token: string) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  token: localStorage.getItem('token'),
  isAuthenticated: !!localStorage.getItem('token'),

  setToken: (token) => {
    localStorage.setItem('token', token);
    set({ token, isAuthenticated: true });
  },

  clear: () => {
    localStorage.removeItem('token');
    set({ user: null, profile: null, token: null, isAuthenticated: false });
  },

  login: async (email, password) => {
    const { data } = await authApi.login({ email: email.trim(), password: password.trim() });
    localStorage.setItem('token', data.token);
    set({ token: data.token, user: data.user, isAuthenticated: true });
  },

  register: async (name, email, password) => {
    const { data } = await authApi.register({
      name: name.trim(),
      email: email.trim(),
      password,
      password_confirmation: password,
    });
    localStorage.setItem('token', data.token);
    set({ token: data.token, user: data.user, isAuthenticated: true });
  },

  logout: async () => {
    try {
      await authApi.logout();
    } finally {
      localStorage.removeItem('token');
      set({ user: null, profile: null, token: null, isAuthenticated: false });
    }
  },

  fetchProfile: async () => {
    const { data } = await authApi.profile();
    set({ user: data.user, profile: data.profile });
  },
}));

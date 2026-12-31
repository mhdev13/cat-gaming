import type { AuthResponse, ProfileResponse } from '../../types';
import client from './client';

export const authApi = {
  register: (data: { name: string; email: string; password: string; password_confirmation: string }) =>
    client.post<AuthResponse>('/register', data),

  login: (data: { email: string; password: string }) =>
    client.post<AuthResponse>('/login', data),

  logout: () =>
    client.post<{ message: string }>('/logout'),

  profile: () =>
    client.get<ProfileResponse>('/profile'),
};

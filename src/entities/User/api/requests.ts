import axios from 'axios';
import type { AuthUserDto } from '@/entities/GrowthFactor/types';

/** Authentication is intentionally direct Axios, not the generated REST client. */
const authClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

export const authApi = {
  login: (username: string, password: string) =>
    authClient.post<{ message: string }>('/users/login', { username, password }),
  me: () => authClient.get<AuthUserDto>('/users/me'),
  logout: () => authClient.post<{ message: string }>('/users/logout'),
};

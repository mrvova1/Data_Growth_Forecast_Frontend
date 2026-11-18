import axios from 'axios';
import type { AuthUserDto } from '../types/service';

/**
 * Direct Axios calls for the authentication domain, as required by Lab 6.
 * The backend creates an HttpOnly `session_id` cookie backed by Redis;
 * there is no JWT response body and the cookie must not be written by JS.
 */
const authClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

export const authApi = {
  register: (username: string, password: string) =>
    authClient.post<AuthUserDto>('/users/register', { username, password }),

  login: (username: string, password: string) =>
    authClient.post<{ message: string }>('/users/login', { username, password }),

  me: () => authClient.get<AuthUserDto>('/users/me'),

  logout: () => authClient.post<{ message: string }>('/users/logout'),
};

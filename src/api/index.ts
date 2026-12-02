import { Api } from './generated/Api';

// Same-origin Vite reverse proxy: the browser (including a phone opening the
// laptop's IP address) calls /api over HTTPS and Vite forwards it to FastAPI.
export const api = new Api({
  baseURL: '/api',
  withCredentials: true,
});

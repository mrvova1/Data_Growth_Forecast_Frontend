import { Api } from './generated/Api';

/** Generated Axios client for the GrowthFactor REST domain. */
export const api = new Api({
  baseURL: '/api',
  withCredentials: true,
});

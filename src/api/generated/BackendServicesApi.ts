/*
 * Bootstrap for the swagger-typescript-api client.
 * Run `npm run generate-api` with the backend running to replace this file
 * with a client generated from the backend's own /openapi.json.
 */
import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios';

export class Api {
  private readonly http: AxiosInstance;

  constructor() {
    this.http = axios.create({ baseURL: '/api', withCredentials: true });
  }

  servicesList(params: Record<string, number | undefined> = {}, requestConfig: AxiosRequestConfig = {}): Promise<AxiosResponse> {
    return this.http.get('/services', { ...requestConfig, params });
  }

  servicesCreate(body: FormData, requestConfig: AxiosRequestConfig = {}): Promise<AxiosResponse> {
    return this.http.post('/services', body, requestConfig);
  }

  servicesDraft(requestConfig: AxiosRequestConfig = {}): Promise<AxiosResponse> {
    return this.http.get('/services/draft', requestConfig);
  }

  servicesPublishDraft(body: unknown, requestConfig: AxiosRequestConfig = {}): Promise<AxiosResponse> {
    return this.http.put('/services/draft', body, requestConfig);
  }

  servicesFeedFirst(requestConfig: AxiosRequestConfig = {}): Promise<AxiosResponse> {
    return this.http.get('/services/feed', requestConfig);
  }

  servicesFeedById(id: number, query: { next?: boolean } = {}, requestConfig: AxiosRequestConfig = {}): Promise<AxiosResponse> {
    return this.http.get(`/services/feed/${id}`, { ...requestConfig, params: query });
  }

  servicesLike(id: number, body: { like: 0 | 1 }, requestConfig: AxiosRequestConfig = {}): Promise<AxiosResponse> {
    return this.http.post(`/services/${id}/like`, body, requestConfig);
  }

  servicesDelete(id: number, requestConfig: AxiosRequestConfig = {}): Promise<AxiosResponse> {
    return this.http.delete(`/services/${id}`, requestConfig);
  }
}

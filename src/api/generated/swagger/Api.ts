/* Bootstrap shape for the swagger-typescript-api output.
 * Run `npm run generate-api` to replace this file with the real generated client.
 */
import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios';
import type { ApiEnvelope, PublishDraftRequest, Service } from '../../../types/service';

export interface ServicesListParams {
  growth_coefficient_min?: number;
  growth_coefficient_max?: number;
}
export interface FeedParams { id?: number; next?: boolean; }
export interface FeedEnvelope<T> { status?: string; data?: T; }
export interface LikeRequest { like: 0 | 1; }

export interface ApiConfig extends AxiosRequestConfig { baseURL?: string; }

export class Api {
  public readonly instance: AxiosInstance;
  public readonly services: {
    servicesList: (params?: ServicesListParams, config?: AxiosRequestConfig) => Promise<AxiosResponse<ApiEnvelope<Service[]>>>;
    servicesFeed: (params?: FeedParams, config?: AxiosRequestConfig) => Promise<AxiosResponse<FeedEnvelope<Service>>>;
    servicesDraft: (config?: AxiosRequestConfig) => Promise<AxiosResponse<ApiEnvelope<Service | null>>>;
    servicesCreate: (body: FormData, config?: AxiosRequestConfig) => Promise<AxiosResponse<ApiEnvelope<Service>>>;
    servicesPublishDraft: (body: PublishDraftRequest, config?: AxiosRequestConfig) => Promise<AxiosResponse<ApiEnvelope<Service>>>;
    servicesDelete: (id: number, config?: AxiosRequestConfig) => Promise<AxiosResponse<void>>;
    servicesLike: (id: number, body: LikeRequest, config?: AxiosRequestConfig) => Promise<AxiosResponse<ApiEnvelope<{ like: 0 | 1; likes_count: number }>>>;
  };
  constructor(config: ApiConfig = {}) {
    this.instance = axios.create({ baseURL: config.baseURL ?? '/api', withCredentials: true, ...config });
    this.services = {
      servicesList: (params, requestConfig) => this.instance.get('/services', { ...requestConfig, params }),
      servicesFeed: (params, requestConfig) => this.instance.get('/services/feed', { ...requestConfig, params }),
      servicesDraft: (requestConfig) => this.instance.get('/services/draft', requestConfig),
      servicesCreate: (body, requestConfig) => this.instance.post('/services', body, requestConfig),
      servicesPublishDraft: (body, requestConfig) => this.instance.put('/services/draft', body, requestConfig),
      servicesDelete: (id, requestConfig) => this.instance.delete(`/services/${id}`, requestConfig),
      servicesLike: (id, body, requestConfig) => this.instance.post(`/services/${id}/like`, body, requestConfig),
    };

  }
}

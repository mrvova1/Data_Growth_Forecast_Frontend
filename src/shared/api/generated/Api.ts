/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

/** Body_create_growth_factor_post_growth_factor_create_post */
export interface BodyCreateGrowthFactorPostGrowthFactorCreatePost {
  /** Growth Factor Name */
  growth_factor_name: string;
}

/** Body_create_growth_factor_api_growth_factors_post */
export interface BodyCreateGrowthFactorApiGrowthFactorsPost {
  /** Growth Factor Name */
  growth_factor_name: string;
  /** Image File */
  image_file: File;
  /** Video File */
  video_file: File;
}

/** Body_delete_growth_factor_post_growth_factor_delete_post */
export interface BodyDeleteGrowthFactorPostGrowthFactorDeletePost {
  /** Growth Factor Id */
  growth_factor_id: number;
}

/** Body_publish_growth_factor_post_growth_factor_publish_post */
export interface BodyPublishGrowthFactorPostGrowthFactorPublishPost {
  /** Growth Factor Description */
  growth_factor_description: string;
  /** Growth Coefficient */
  growth_coefficient: number;
  /** Storage Impact Coefficient */
  storage_impact_coefficient: number;
}

/** GrowthFactorDraftOut */
export interface GrowthFactorDraftOut {
  /** Id */
  id: number;
  /** Growth Factor Status */
  growth_factor_status?: "черновик";
  /** Growth Factor Name */
  growth_factor_name: string;
  /** Growth Factor Description */
  growth_factor_description?: string | null;
  /** Image Url */
  image_url?: string | null;
  /** Video Url */
  video_url?: string | null;
  /** Growth Coefficient */
  growth_coefficient?: number | null;
  /** Storage Impact Coefficient */
  storage_impact_coefficient?: number | null;
  /**
   * Created At
   * @format date-time
   */
  created_at: string;
}

/** HTTPValidationError */
export interface HTTPValidationError {
  /** Detail */
  detail?: ValidationError[];
}

/** GrowthFactorLikeIn */
export interface GrowthFactorLikeIn {
  /**
   * Like
   * @min 0
   * @max 1
   */
  like: 0 | 1;
}

/** GrowthFactorLikeOut */
export interface GrowthFactorLikeOut {
  like: 0 | 1;
  likes_count: number;
}

/** GrowthFactorPublishIn */
export interface GrowthFactorPublishIn {
  /**
   * Growth Factor Description
   * @minLength 1
   * @maxLength 500
   */
  growth_factor_description: string;
  /**
   * Growth Coefficient
   * @min 1
   * @max 2
   */
  growth_coefficient: number;
  /**
   * Storage Impact Coefficient
   * @min 0
   * @max 2
   */
  storage_impact_coefficient: number;
}

/** GrowthFactorOut */
export interface GrowthFactorOut {
  /** Id */
  id: number;
  /** Growth Factor Status */
  growth_factor_status: "черновик" | "опубликован" | "удален";
  /** Growth Factor Name */
  growth_factor_name: string;
  /** Growth Factor Description */
  growth_factor_description?: string | null;
  /** Image Url */
  image_url?: string | null;
  /** Video Url */
  video_url?: string | null;
  /** Growth Coefficient */
  growth_coefficient?: number | null;
  /** Storage Impact Coefficient */
  storage_impact_coefficient?: number | null;
  /**
   * Created At
   * @format date-time
   */
  created_at: string;
  /** Formed At */
  formed_at?: string | null;
  /**
   * Likes Count
   * @default 0
   */
  likes_count?: number;
  /**
   * Is Creator
   * @min 0
   * @max 1
   */
  is_creator: number;
  /**
   * Is Liked
   * @min 0
   * @max 1
   */
  is_liked: number;
}

/** UserLoginIn */
export interface UserLoginIn {
  /** Username */
  username: string;
  /** Password */
  password: string;
}

/** UserOut */
export interface UserOut {
  /** Id */
  id: number;
  /** Username */
  username: string;
}

/** UserRegisterIn */
export interface UserRegisterIn {
  /**
   * Username
   * @minLength 3
   * @maxLength 50
   */
  username: string;
  /**
   * Password
   * @minLength 6
   * @maxLength 128
   */
  password: string;
}

/** ValidationError */
export interface ValidationError {
  /** Location */
  loc: (string | number)[];
  /** Message */
  msg: string;
  /** Error Type */
  type: string;
  /** Input */
  input?: any;
  /** Context */
  ctx?: object;
}

import type {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  HeadersDefaults,
  ResponseType,
} from "axios";
import axios from "axios";

export type QueryParamsType = Record<string | number, any>;

export interface FullRequestParams
  extends Omit<AxiosRequestConfig, "data" | "params" | "url" | "responseType"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseType;
  /** request body */
  body?: unknown;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown>
  extends Omit<AxiosRequestConfig, "data" | "cancelToken"> {
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<AxiosRequestConfig | void> | AxiosRequestConfig | void;
  secure?: boolean;
  format?: ResponseType;
}

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public instance: AxiosInstance;
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private secure?: boolean;
  private format?: ResponseType;

  constructor({
    securityWorker,
    secure,
    format,
    ...axiosConfig
  }: ApiConfig<SecurityDataType> = {}) {
    this.instance = axios.create({
      ...axiosConfig,
      baseURL: axiosConfig.baseURL || "/api",
    });
    this.secure = secure;
    this.format = format;
    this.securityWorker = securityWorker;
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected mergeRequestParams(
    params1: AxiosRequestConfig,
    params2?: AxiosRequestConfig,
  ): AxiosRequestConfig {
    const method = params1.method || (params2 && params2.method);

    return {
      ...this.instance.defaults,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...((method &&
          this.instance.defaults.headers[
            method.toLowerCase() as keyof HeadersDefaults
          ]) ||
          {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected stringifyFormItem(formItem: unknown) {
    if (typeof formItem === "object" && formItem !== null) {
      return JSON.stringify(formItem);
    } else {
      return `${formItem}`;
    }
  }

  protected createFormData(input: Record<string, unknown>): FormData {
    if (input instanceof FormData) {
      return input;
    }
    return Object.keys(input || {}).reduce((formData, key) => {
      const property = input[key];
      const propertyContent: any[] =
        property instanceof Array ? property : [property];

      for (const formItem of propertyContent) {
        const isFileType = formItem instanceof Blob || formItem instanceof File;
        formData.append(
          key,
          isFileType ? formItem : this.stringifyFormItem(formItem),
        );
      }

      return formData;
    }, new FormData());
  }

  public request = async <T = any, _E = any>({
    secure,
    path,
    type,
    query,
    format,
    body,
    ...params
  }: FullRequestParams): Promise<AxiosResponse<T>> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const responseFormat = format || this.format || undefined;

    if (
      type === ContentType.FormData &&
      body &&
      body !== null &&
      typeof body === "object"
    ) {
      body = this.createFormData(body as Record<string, unknown>);
    }

    if (
      type === ContentType.Text &&
      body &&
      body !== null &&
      typeof body !== "string"
    ) {
      body = JSON.stringify(body);
    }

    return this.instance.request({
      ...requestParams,
      headers: {
        ...(requestParams.headers || {}),
        ...(type ? { "Content-Type": type } : {}),
      },
      params: query,
      responseType: responseFormat,
      data: body,
      url: path,
    });
  };
}

/**
 * @title Прогноз роста объёма данных — ЛР4
 * @version 1.0
 * @baseUrl /api
 */
export class Api<
  SecurityDataType extends unknown,
> extends HttpClient<SecurityDataType> {
  growthFactors = {
    /**
     * No description
     *
     * @tags REST API
     * @name GrowthFactorsList
     * @summary List Growth Factors
     * @request GET:/growth-factors
     */
    growthFactorsList: (
      query?: {
        /** Growth Coefficient Min */
        growth_coefficient_min?: number | null;
        /** Growth Coefficient Max */
        growth_coefficient_max?: number | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<GrowthFactorOut[], HTTPValidationError>({
        path: `/growth-factors`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags REST API
     * @name GrowthFactorsCreate
     * @summary Create Growth Factor
     * @request POST:/growth-factors
     */
    growthFactorsCreate: (
      data: BodyCreateGrowthFactorApiGrowthFactorsPost,
      params: RequestParams = {},
    ) =>
      this.request<GrowthFactorDraftOut, HTTPValidationError>({
        path: `/growth-factors`,
        method: "POST",
        body: data,
        type: ContentType.FormData,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags REST API
     * @name GrowthFactorsDraft
     * @summary Get Draft
     * @request GET:/growth-factors/draft
     */
    growthFactorsDraft: (params: RequestParams = {}) =>
      this.request<GrowthFactorDraftOut, HTTPValidationError>({
        path: `/growth-factors/draft`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags REST API
     * @name GrowthFactorsPublishDraft
     * @summary Publish Draft
     * @request PUT:/growth-factors/draft
     */
    growthFactorsPublishDraft: (data: GrowthFactorPublishIn, params: RequestParams = {}) =>
      this.request<GrowthFactorOut, HTTPValidationError>({
        path: `/growth-factors/draft`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags REST API
     * @name GrowthFactorsFeedFirst
     * @summary Get Feed First
     * @request GET:/growth-factors/feed
     */
    growthFactorsFeedFirst: (params: RequestParams = {}) =>
      this.request<GrowthFactorOut, HTTPValidationError>({
        path: `/growth-factors/feed`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags REST API
     * @name GrowthFactorsFeedById
     * @summary Get Feed By Id
     * @request GET:/growth-factors/feed/{growth_factor_id}
     */
    growthFactorsFeedById: (
      growthFactorId: number,
      query?: {
        /**
         * Next
         * @default false
         */
        next?: boolean;
      },
      params: RequestParams = {},
    ) =>
      this.request<GrowthFactorOut, HTTPValidationError>({
        path: `/growth-factors/feed/${growthFactorId}`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags REST API
     * @name GrowthFactorsLike
     * @summary Set Like
     * @request POST:/growth-factors/{growth_factor_id}/like
     */
    growthFactorsLike: (
      growthFactorId: number,
      data: GrowthFactorLikeIn,
      params: RequestParams = {},
    ) =>
      this.request<GrowthFactorLikeOut, HTTPValidationError>({
        path: `/growth-factors/${growthFactorId}/like`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags REST API
     * @name GrowthFactorsDelete
     * @summary Delete Growth Factor
     * @request DELETE:/growth-factors/{growth_factor_id}
     */
    growthFactorsDelete: (growthFactorId: number, params: RequestParams = {}) =>
      this.request<void, HTTPValidationError>({
        path: `/growth-factors/${growthFactorId}`,
        method: "DELETE",
        ...params,
      }),
  };
}

/**
 * Generic API envelope used by a few auth/metadata responses and by callers
 * that wrap DTOs. The current services endpoints in SPA_backend_swagger return
 * bare DTOs or arrays, so service thunks must not unwrap this shape.
 */
export interface ApiEnvelope<T = unknown> {
  status?: string;
  data: T;
}

/** Backward-compatible spelling used by earlier generated/frontend code. */
export type ApiEnvelop<T = unknown> = ApiEnvelope<T>;

/** Exact DTO returned by the backend's ServiceOut Pydantic model. */
export interface BackendServiceDto {
  id: number;
  growth_factor_name: string;
  growth_factor_description?: string | null;
  image_url?: string | null;
  video_url?: string | null;
  growth_coefficient?: number | null;
  storage_impact_coefficient?: number | null;
  created_at: string;
  formed_at?: string | null;
  likes_count?: number;
  is_creator?: number;
  is_liked?: number;
}

/** Exact DTO returned by the backend's DraftOut model. */
export interface BackendDraftDto {
  id: number;
  growth_factor_name: string;
  growth_factor_description?: string | null;
  image_url?: string | null;
  video_url?: string | null;
  growth_coefficient?: number | null;
  storage_impact_coefficient?: number | null;
  created_at: string;
  // Optional fields are absent from DraftOut but present on ServiceOut.
  formed_at?: string | null;
  likes_count?: number;
  is_creator?: number;
  is_liked?: number;
}

/** Normalized view model used by React cards, feed and draft editor. */
export interface Service extends BackendDraftDto {
  growth_factor_status: 'черновик' | 'опубликован' | 'удален';
  formed_at: string | null;
  likes_count: number;
  is_creator: 0 | 1;
  is_liked: 0 | 1;
}

export interface ServiceFilters {
  minGrowth: string;
  maxGrowth: string;
}

export interface LikeResult {
  like: 0 | 1;
  likes_count: number;
}

export interface AuthUserDto {
  id: number;
  username: string;
}

export interface CreateDraftRequest {
  growth_factor_name: string;
  image_file: File;
  video_file: File;
}

export interface PublishDraftRequest {
  growth_factor_description: string;
  growth_coefficient: number;
  storage_impact_coefficient: number;
}

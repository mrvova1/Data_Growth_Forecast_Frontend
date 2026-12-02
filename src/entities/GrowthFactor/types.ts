export interface GrowthFactorDto {
  id: number;
  growth_factor_status?: 'черновик' | 'опубликован' | 'удален';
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

export type GrowthFactorDraftDto = GrowthFactorDto;

export interface GrowthFactor extends GrowthFactorDto {
  growth_factor_status: 'черновик' | 'опубликован' | 'удален';
  formed_at: string | null;
  likes_count: number;
  is_creator: 0 | 1;
  is_liked: 0 | 1;
}


export interface GrowthFactorFilters {
  minGrowth: string;
  maxGrowth: string;
}

export interface GrowthFactorLikeResult {
  like: 0 | 1;
  likes_count: number;
}

export interface AuthUserDto {
  id: number;
  username: string;
}

export interface CreateGrowthFactorDraftRequest {
  growth_factor_name: string;
  image_file: File;
  video_file: File;
}

export interface PublishGrowthFactorDraftRequest {
  growth_factor_description: string;
  growth_coefficient: number;
  storage_impact_coefficient: number;
}

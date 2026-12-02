import axios from 'axios';
import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { api } from '@/shared/api/api';
import { IS_STATIC_DEMO } from '@/shared/config/runtime';
import type { GrowthFactor, GrowthFactorDraftDto, GrowthFactorDto, GrowthFactorFilters, CreateGrowthFactorDraftRequest, PublishGrowthFactorDraftRequest, GrowthFactorLikeResult } from '@/entities/GrowthFactor/types';

interface GrowthFactorsState {
  items: GrowthFactor[];
  activeFeed: GrowthFactor | null;
  draft: GrowthFactor | null;
  loadingCount: number;
  error: string | null;
  dataSource: 'backend' | 'mock' | null;
}

const initialState: GrowthFactorsState = {
  items: [],
  activeFeed: null,
  draft: null,
  loadingCount: 0,
  error: null,
  dataSource: null,
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    return error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

/**
 * Mock fallback is reserved for a guest when the backend cannot be reached.
 * A stopped FastAPI behind Vite's proxy may be surfaced as HTTP 500 with an
 * ECONNREFUSED/proxy-error body, not as an Axios error without a response.
 * Ordinary application 4xx/5xx errors must remain visible to the user.
 */
function isBackendUnavailable(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  if (!error.response) return true;
  if ([502, 503, 504].includes(error.response.status)) return true;

  const body = typeof error.response.data === 'string' ? error.response.data : '';
  const diagnostic = `${error.message} ${body}`;
  return error.response.status === 500 && /ECONNREFUSED|ECONNRESET|EHOSTUNREACH|ENOTFOUND|EAI_AGAIN|socket hang up|proxy error/i.test(diagnostic);
}

/** Normalize the backend's GrowthFactorOut and GrowthFactorDraftOut DTOs into one UI model. */
function normalizeGrowthFactor(
  item: GrowthFactorDto | GrowthFactorDraftDto,
  inferredStatus: GrowthFactor['growth_factor_status'] = 'опубликован',
): GrowthFactor {
  return {
    id: item.id,
    growth_factor_name: item.growth_factor_name,
    growth_factor_description: item.growth_factor_description ?? null,
    growth_factor_status: item.growth_factor_status ?? inferredStatus,
    image_url: item.image_url ?? null,
    video_url: item.video_url ?? null,
    growth_coefficient: item.growth_coefficient ?? null,
    storage_impact_coefficient: item.storage_impact_coefficient ?? null,
    created_at: item.created_at ?? new Date().toISOString(),
    formed_at: item.formed_at ?? null,
    likes_count: item.likes_count ?? 0,
    is_creator: item.is_creator === 1 ? 1 : 0,
    is_liked: item.is_liked === 1 ? 1 : 0,
  };
}

const staticMockUrl = `${import.meta.env.BASE_URL}mock/growth-factors.json`;


async function loadMockGrowthFactors(): Promise<GrowthFactorDto[]> {
  const response = await axios.get<GrowthFactorDto[]>(staticMockUrl);
  return response.data;
}

function locallyFilter(items: GrowthFactor[], filters: GrowthFactorFilters): GrowthFactor[] {
  return items.filter((item) => {
    const minOk = !filters.minGrowth || (item.growth_coefficient ?? 0) >= Number(filters.minGrowth);
    const maxOk = !filters.maxGrowth || (item.growth_coefficient ?? Number.POSITIVE_INFINITY) <= Number(filters.maxGrowth);
    return minOk && maxOk;
  });
}

export const fetchGrowthFactors = createAsyncThunk<
  { items: GrowthFactor[]; dataSource: 'backend' | 'mock' },
  { filters: GrowthFactorFilters; isAuthenticated: boolean },
  { rejectValue: string }
>('growthFactors/fetchList', async ({ filters, isAuthenticated }, { rejectWithValue }) => {
  const params = {
    ...(filters.minGrowth ? { growth_coefficient_min: Number(filters.minGrowth) } : {}),
    ...(filters.maxGrowth ? { growth_coefficient_max: Number(filters.maxGrowth) } : {}),
  };
  if (IS_STATIC_DEMO) {
    try {
      const items = (await loadMockGrowthFactors()).map((item) => normalizeGrowthFactor(item));
      return { items: locallyFilter(items, filters), dataSource: 'mock' };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Не удалось загрузить mock-коллекцию GitHub Pages.'));
    }
  }

  try {
    // Backend returns a bare list[GrowthFactorOut], not {status, data}.
    // withCredentials is configured in the generated API client for session_id.
    const response = await api.growthFactors.growthFactorsList(params);
    const items = Array.isArray(response.data)
      ? response.data.map((item) => normalizeGrowthFactor(item))
      : [];
    return { items: locallyFilter(items, filters), dataSource: 'backend' };
  } catch (error) {
    if (isAuthenticated || !isBackendUnavailable(error)) {
      return rejectWithValue(getErrorMessage(error, 'Не удалось загрузить факторы с сервера.'));
    }
    try {
      const items = await loadMockGrowthFactors();
      return {
        items: locallyFilter(items.map((item) => normalizeGrowthFactor(item)), filters),
        dataSource: 'mock',
      };
    } catch (mockError) {
      return rejectWithValue(getErrorMessage(mockError, 'Бэкенд недоступен, а mock-коллекция не загрузилась.'));
    }
  }
});

export const fetchGrowthFactorFeed = createAsyncThunk<
  GrowthFactor | null,
  { id?: number; next?: boolean; isAuthenticated: boolean },
  { rejectValue: string }
>('growthFactors/fetchGrowthFactorFeed', async ({ id, next, isAuthenticated }, { rejectWithValue }) => {
  if (IS_STATIC_DEMO) {
    try {
      const items = (await loadMockGrowthFactors()).map((item) => normalizeGrowthFactor(item));
      if (!items.length) return null;
      if (id === undefined) return items[0] ?? null;
      if (next) {
        const currentIndex = items.findIndex((item) => item.id === id);
        return currentIndex >= 0 ? items[currentIndex + 1] ?? items[0] ?? null : items[0] ?? null;
      }
      return items.find((item) => item.id === id) ?? null;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Не удалось загрузить mock-коллекцию GitHub Pages.'));
    }
  }

  try {
    // Actual backend routes:
    // GET /api/growth-factors/feed               -> first published factor
    // GET /api/growth-factors/feed/{id}?next=true -> next factor (wraps to the first at end)
    const response = id === undefined
      ? await api.growthFactors.growthFactorsFeedFirst()
      : await api.growthFactors.growthFactorsFeedById(id, { next: Boolean(next) });
    return normalizeGrowthFactor(response.data);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null;
    if (isAuthenticated || !isBackendUnavailable(error)) {
      return rejectWithValue(getErrorMessage(error, 'Ошибка загрузки ленты.'));
    }

    // The feed can be opened directly: its guest mock fallback does not depend
    // on opening the tile page or preloading Redux.growthFactors.items first.
    try {
      const mockItems = await loadMockGrowthFactors();
      const items = mockItems.map((item) => normalizeGrowthFactor(item));
      if (!items.length) return null;
      if (id === undefined) return items[0] ?? null;
      if (next) {
        const currentIndex = items.findIndex((item) => item.id === id);
        return currentIndex >= 0 ? items[currentIndex + 1] ?? items[0] ?? null : items[0] ?? null;
      }
      return items.find((item) => item.id === id) ?? null;
    } catch (mockError) {
      return rejectWithValue(getErrorMessage(mockError, 'Бэкенд недоступен, а mock-коллекция не загрузилась.'));
    }
  }
});

export const fetchGrowthFactorDraft = createAsyncThunk<GrowthFactor | null, boolean, { rejectValue: string }>(
  'growthFactors/fetchGrowthFactorDraft', async (isAuthenticated, { rejectWithValue }) => {
    if (!isAuthenticated) return null;
    try {
      // The backend returns a bare GrowthFactorDraftOut. Missing draft is HTTP 404.
      const response = await api.growthFactors.growthFactorsDraft();
      return normalizeGrowthFactor(response.data, 'черновик');
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) return null;
      return rejectWithValue(getErrorMessage(error, 'Не удалось загрузить черновик.'));
    }
  },
);

export const createGrowthFactorDraft = createAsyncThunk<GrowthFactor, { data: CreateGrowthFactorDraftRequest; isAuthenticated: boolean }, { rejectValue: string }>(
  'growthFactors/createDraft', async ({ data, isAuthenticated }, { rejectWithValue }) => {
    if (!isAuthenticated) return rejectWithValue('Для создания фактора необходимо войти.');
    try {
      // Swagger's FastAPI UploadFile fields are generated as File; the Axios
      // client serializes this object to multipart/form-data with the right boundary.
      const response = await api.growthFactors.growthFactorsCreate({
        growth_factor_name: data.growth_factor_name,
        image_file: data.image_file,
        video_file: data.video_file,
      });
      return normalizeGrowthFactor(response.data, 'черновик');
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Не удалось создать черновик.'));
    }
  },
);

export const publishGrowthFactorDraft = createAsyncThunk<GrowthFactor, { data: PublishGrowthFactorDraftRequest; isAuthenticated: boolean }, { rejectValue: string }>(
  'growthFactors/publishDraft', async ({ data, isAuthenticated }, { rejectWithValue }) => {
    if (!isAuthenticated) return rejectWithValue('Для публикации фактора необходимо войти.');
    try {
      // PublishIn accepts only description and both coefficients; system fields are server-side.
      const response = await api.growthFactors.growthFactorsPublishDraft(data);
      return normalizeGrowthFactor(response.data, 'опубликован');
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Не удалось опубликовать фактор.'));
    }
  },
);

export const deleteGrowthFactor = createAsyncThunk<number, { id: number; isAuthenticated: boolean }, { rejectValue: string }>(
  'growthFactors/delete', async ({ id, isAuthenticated }, { rejectWithValue }) => {
    if (!isAuthenticated) return rejectWithValue('Для удаления фактора необходимо войти.');
    try {
      // FastAPI returns HTTP 204 No Content on successful logical deletion.
      await api.growthFactors.growthFactorsDelete(id);
      return id;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Не удалось удалить фактор.'));
    }
  },
);

export const toggleGrowthFactorLike = createAsyncThunk<
  { id: number } & GrowthFactorLikeResult,
  { id: number; like: 0 | 1; isAuthenticated: boolean },
  { rejectValue: string }
>('growthFactors/toggleLike', async ({ id, like, isAuthenticated }, { rejectWithValue }) => {
  if (!isAuthenticated) return rejectWithValue('Для оценки фактора необходимо войти.');
  try {
    // GrowthFactorLikeIn key is `like` (0/1); backend returns {like, likes_count} without an envelope.
    const response = await api.growthFactors.growthFactorsLike(id, { like });
    return { id, ...response.data };
  } catch (error) {
    return rejectWithValue(getErrorMessage(error, 'Не удалось изменить оценку.'));
  }
});

const growthFactorsSlice = createSlice({
  name: 'growthFactors',
  initialState,
  reducers: {
    clearPrivateGrowthFactors(state) {
      state.draft = null;
      state.activeFeed = null;
      state.items = state.items.map((item) => ({ ...item, is_liked: 0, is_creator: 0 }));
    },
    clearGrowthFactorError(state) {
      state.error = null;
    },
  },
  extraReducers(builder) {
    const pending = (state: GrowthFactorsState) => { state.loadingCount += 1; state.error = null; };
    const fulfilled = (state: GrowthFactorsState) => { state.loadingCount = Math.max(0, state.loadingCount - 1); };
    const rejected = (state: GrowthFactorsState, action: { payload?: string }) => {
      state.loadingCount = Math.max(0, state.loadingCount - 1);
      state.error = action.payload ?? 'Запрос завершился ошибкой.';
    };

    builder
      .addCase(fetchGrowthFactors.pending, pending)
      .addCase(fetchGrowthFactors.fulfilled, (state, action) => {
        fulfilled(state);
        state.items = action.payload.items;
        state.dataSource = action.payload.dataSource;
      })
      .addCase(fetchGrowthFactors.rejected, rejected)
      .addCase(fetchGrowthFactorFeed.pending, pending)
      .addCase(fetchGrowthFactorFeed.fulfilled, (state, action) => {
        fulfilled(state);
        state.activeFeed = action.payload;
      })
      .addCase(fetchGrowthFactorFeed.rejected, rejected)
      .addCase(fetchGrowthFactorDraft.pending, pending)
      .addCase(fetchGrowthFactorDraft.fulfilled, (state, action) => {
        fulfilled(state);
        state.draft = action.payload;
      })
      .addCase(fetchGrowthFactorDraft.rejected, rejected)
      .addCase(createGrowthFactorDraft.pending, pending)
      .addCase(createGrowthFactorDraft.fulfilled, (state, action) => {
        fulfilled(state);
        state.draft = action.payload;
      })
      .addCase(createGrowthFactorDraft.rejected, rejected)
      .addCase(publishGrowthFactorDraft.pending, pending)
      .addCase(publishGrowthFactorDraft.fulfilled, (state, action) => {
        fulfilled(state);
        state.draft = null;
        state.items = [action.payload, ...state.items.filter((item) => item.id !== action.payload.id)];
      })
      .addCase(publishGrowthFactorDraft.rejected, rejected)
      .addCase(deleteGrowthFactor.pending, pending)
      .addCase(deleteGrowthFactor.fulfilled, (state, action: PayloadAction<number>) => {
        fulfilled(state);
        state.items = state.items.filter((item) => item.id !== action.payload);
        if (state.activeFeed?.id === action.payload) state.activeFeed = null;
      })
      .addCase(deleteGrowthFactor.rejected, rejected)
      .addCase(toggleGrowthFactorLike.pending, pending)
      .addCase(toggleGrowthFactorLike.fulfilled, (state, action) => {
        fulfilled(state);
        const { id, like, likes_count } = action.payload;
        const target = state.items.find((item) => item.id === id);
        if (target) { target.is_liked = like; target.likes_count = likes_count; }
        if (state.activeFeed?.id === id) {
          state.activeFeed.is_liked = like;
          state.activeFeed.likes_count = likes_count;
        }
      })
      .addCase(toggleGrowthFactorLike.rejected, rejected);
  },
});

export const { clearPrivateGrowthFactors, clearGrowthFactorError } = growthFactorsSlice.actions;
export default growthFactorsSlice.reducer;

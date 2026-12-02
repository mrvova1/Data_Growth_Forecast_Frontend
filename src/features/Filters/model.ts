import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { GrowthFactorFilters } from '@/entities/GrowthFactor/types';

const initialFilters: GrowthFactorFilters = { minGrowth: '', maxGrowth: '' };
const filtersSlice = createSlice({
  name: 'growthFactorFilters',
  initialState: initialFilters,
  reducers: {
    setMinGrowth(state, action: PayloadAction<string>) { state.minGrowth = action.payload; },
    setMaxGrowth(state, action: PayloadAction<string>) { state.maxGrowth = action.payload; },
    resetFilters() { return initialFilters; },
  },
});

export const { setMinGrowth, setMaxGrowth, resetFilters } = filtersSlice.actions;
export default filtersSlice.reducer;

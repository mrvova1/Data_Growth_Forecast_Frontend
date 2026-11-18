import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ServiceFilters } from '../types/service';

const initialFilters: ServiceFilters = {
  minGrowth: '',
  maxGrowth: '',
};

const filtersSlice = createSlice({
  name: 'serviceFilters',
  initialState: initialFilters,
  reducers: {
    setMinGrowth(state, action: PayloadAction<string>) {
      state.minGrowth = action.payload;
    },
    setMaxGrowth(state, action: PayloadAction<string>) {
      state.maxGrowth = action.payload;
    },
    resetFilters() {
      return initialFilters;
    },
  },
});

export const { setMinGrowth, setMaxGrowth, resetFilters } = filtersSlice.actions;
export default filtersSlice.reducer;

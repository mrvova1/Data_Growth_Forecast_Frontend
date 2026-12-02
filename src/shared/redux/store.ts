import { configureStore } from '@reduxjs/toolkit';
import growthFactorsReducer from '@/entities/GrowthFactor/model/slice';
import { userReducer } from '@/entities/User/model/slice';
import filtersReducer from '@/features/Filters/model';

export const store = configureStore({
  reducer: {
    user: userReducer,
    growthFactorFilters: filtersReducer,
    growthFactors: growthFactorsReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

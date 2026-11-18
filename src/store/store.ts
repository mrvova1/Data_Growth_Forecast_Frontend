import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import filtersReducer from './filtersSlice';
import servicesReducer from './servicesSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    serviceFilters: filtersReducer,
    services: servicesReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

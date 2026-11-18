import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface AuthUser {
  userId: number;
  username: string;
  role: 'creator';
}

interface AuthState {
  isAuthenticated: boolean;
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  // Lab 6 demo scenario: Redux resets to Guest on F5. The backend's
  // HttpOnly session_id cookie remains in the browser and is sent automatically.
  isAuthenticated: false,
  user: null,
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    authRequestStarted(state) {
      state.loading = true;
      state.error = null;
    },
    authRequestFinished(state) {
      state.loading = false;
    },
    authRequestFailed(state, action: PayloadAction<string>) {
      state.loading = false;
      state.error = action.payload;
    },
    loginSucceeded(state, action: PayloadAction<AuthUser>) {
      state.isAuthenticated = true;
      state.user = action.payload;
      state.loading = false;
      state.error = null;
    },
    logoutSucceeded(state) {
      state.isAuthenticated = false;
      state.user = null;
      state.loading = false;
      state.error = null;
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
});

export const {
  authRequestStarted,
  authRequestFinished,
  authRequestFailed,
  loginSucceeded,
  logoutSucceeded,
  clearAuthError,
} = authSlice.actions;

export default authSlice.reducer;

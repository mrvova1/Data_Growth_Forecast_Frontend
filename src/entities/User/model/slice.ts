import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface AuthUser {
  userId: number;
  username: string;
}

interface UserState {
  isAuthenticated: boolean;
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
}

const initialState: UserState = {
  // Deliberately reset to Guest on reload for the Lab 6 demo.
  // The backend HttpOnly session_id cookie remains in the browser.
  isAuthenticated: false,
  user: null,
  loading: false,
  error: null,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    authRequestStarted(state) { state.loading = true; state.error = null; },
    authRequestFinished(state) { state.loading = false; },
    authRequestFailed(state, action: PayloadAction<string>) { state.loading = false; state.error = action.payload; },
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
    clearUserError(state) { state.error = null; },
  },
});

export const {
  authRequestStarted,
  authRequestFinished,
  authRequestFailed,
  loginSucceeded,
  logoutSucceeded,
  clearUserError,
} = userSlice.actions;

export const userReducer = userSlice.reducer;

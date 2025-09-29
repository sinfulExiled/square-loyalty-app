import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { User, SquareConnectionStatus } from '@/types';

interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  isLoading: boolean;
  error: string | null;
  squareConnection: SquareConnectionStatus;
}

const initialState: AuthState = {
  isAuthenticated: false,
  user: null,
  isLoading: false,
  error: null,
  squareConnection: {
    isConnected: false
  }
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginStart: (state) => {
      state.isLoading = true;
      state.error = null;
    },
    loginSuccess: (state, action: PayloadAction<{
      id: string;
      name: string;
      email: string;
      image?: string;
      loyaltyAccountId?: string;
      squareConnected?: boolean;
    }>) => {
      state.isLoading = false;
      state.isAuthenticated = true;
      state.user = {
        id: action.payload.id,
        name: action.payload.name,
        email: action.payload.email,
        image: action.payload.image,
        loyaltyAccountId: action.payload.loyaltyAccountId
      };
      state.error = null;
      
      if (action.payload.squareConnected !== undefined) {
        state.squareConnection.isConnected = action.payload.squareConnected;
      }
    },
    loginFailure: (state, action: PayloadAction<string>) => {
      state.isLoading = false;
      state.isAuthenticated = false;
      state.user = null;
      state.error = action.payload;
    },
    logout: (state) => {
      state.isAuthenticated = false;
      state.user = null;
      state.error = null;
      state.squareConnection = { isConnected: false };
    },
    setSquareConnection: (state, action: PayloadAction<SquareConnectionStatus>) => {
      state.squareConnection = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    updateUser: (state, action: PayloadAction<Partial<User>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    }
  },
});

export const { 
  loginStart, 
  loginSuccess, 
  loginFailure, 
  logout, 
  setSquareConnection,
  clearError,
  updateUser
} = authSlice.actions;

export default authSlice.reducer;
// store/slices/loyaltySlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { LoyaltyEvent, StoredLoyaltyAccount } from '@/types';

export interface LoyaltyState {
  points: number;
  history: LoyaltyEvent[];
  isLoading: boolean;
  error: string | null;
  selectedAccountId: string | null;
  accounts: StoredLoyaltyAccount[];
  lastUpdated: string | null;
}

const initialState: LoyaltyState = {
  points: 0,
  history: [],
  isLoading: false,
  error: null,
  selectedAccountId: null,
  accounts: [],
  lastUpdated: null,
};

export const loyaltySlice = createSlice({
  name: 'loyalty',
  initialState,
  reducers: {
    // Start loading loyalty data
    fetchLoyaltyStart: (state) => {
      state.isLoading = true;
      state.error = null;
    },

    // Successfully loaded loyalty data
    fetchLoyaltySuccess: (state, action: PayloadAction<{
      points: number;
      history: LoyaltyEvent[];
      selectedAccountId?: string | null;
    }>) => {
      state.isLoading = false;
      state.error = null;
      state.points = action.payload.points;
      state.history = action.payload.history;
      state.lastUpdated = new Date().toISOString();
      
      if (action.payload.selectedAccountId !== undefined) {
        state.selectedAccountId = action.payload.selectedAccountId;
      }
    },

    // Failed to load loyalty data
    fetchLoyaltyFailure: (state, action: PayloadAction<string>) => {
      state.isLoading = false;
      state.error = action.payload;
      state.lastUpdated = new Date().toISOString();
    },

    // Update points
    updatePoints: (state, action: PayloadAction<number>) => {
      state.points = action.payload;
      state.lastUpdated = new Date().toISOString();
      
      // Update points in the selected account if exists
      if (state.selectedAccountId) {
        const accountIndex = state.accounts.findIndex(acc => acc.id === state.selectedAccountId);
        if (accountIndex !== -1) {
          state.accounts[accountIndex].points = action.payload;
          state.accounts[accountIndex].last_activity = new Date().toISOString();
        }
      }
    },

    // Add a loyalty event to history
    addLoyaltyEvent: (state, action: PayloadAction<LoyaltyEvent>) => {
      state.history.unshift(action.payload);
      
      // Keep only the last 100 events to prevent memory issues
      if (state.history.length > 100) {
        state.history = state.history.slice(0, 100);
      }
      
      state.lastUpdated = new Date().toISOString();
    },

    // Set loading state
    setLoyaltyLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },

    // Clear error
    clearLoyaltyError: (state) => {
      state.error = null;
    },

    // Set selected account
    setSelectedAccount: (state, action: PayloadAction<string | null>) => {
      state.selectedAccountId = action.payload;
      
      // If selecting an account, try to load its data from stored accounts
      if (action.payload) {
        const account = state.accounts.find(acc => acc.id === action.payload);
        if (account) {
          state.points = account.points;
        }
      } else {
        // If clearing selection, reset to user's account data
        state.points = 0;
        state.history = [];
      }
    },

    // Add or update stored accounts
    setStoredAccounts: (state, action: PayloadAction<StoredLoyaltyAccount[]>) => {
      state.accounts = action.payload;
    },

    // Add a new stored account
    addStoredAccount: (state, action: PayloadAction<StoredLoyaltyAccount>) => {
      const existingIndex = state.accounts.findIndex(acc => acc.id === action.payload.id);
      
      if (existingIndex !== -1) {
        // Update existing account
        state.accounts[existingIndex] = action.payload;
      } else {
        // Add new account
        state.accounts.push(action.payload);
      }
    },

    // Update stored account points
    updateStoredAccountPoints: (state, action: PayloadAction<{
      accountId: string;
      points: number;
    }>) => {
      const accountIndex = state.accounts.findIndex(acc => acc.id === action.payload.accountId);
      if (accountIndex !== -1) {
        state.accounts[accountIndex].points = action.payload.points;
        state.accounts[accountIndex].last_activity = new Date().toISOString();
      }
    },

    // Delete stored account
    deleteStoredAccount: (state, action: PayloadAction<string>) => {
      state.accounts = state.accounts.filter(acc => acc.id !== action.payload);
      
      // If deleted account was selected, clear selection
      if (state.selectedAccountId === action.payload) {
        state.selectedAccountId = null;
        state.points = 0;
        state.history = [];
      }
    },

    // Update account activity
    updateAccountActivity: (state, action: PayloadAction<{
      accountId: string;
      lastActivity: string;
    }>) => {
      const accountIndex = state.accounts.findIndex(acc => acc.id === action.payload.accountId);
      if (accountIndex !== -1) {
        state.accounts[accountIndex].last_activity = action.payload.lastActivity;
      }
    },

    // Clear all loyalty data (logout)
    clearLoyaltyData: (state) => {
      state.points = 0;
      state.history = [];
      state.isLoading = false;
      state.error = null;
      state.selectedAccountId = null;
      state.accounts = [];
      state.lastUpdated = null;
    },

    // Reset loyalty state to initial
    resetLoyaltyState: () => {
      return initialState;
    },

    // Sync with localStorage
    syncWithLocalStorage: (state) => {
      try {
        // Load accounts from localStorage
        const storedAccounts = localStorage.getItem('loyaltyAccounts');
        if (storedAccounts) {
          state.accounts = JSON.parse(storedAccounts);
        }

        // Load selected account from localStorage
        const selectedAccountId = localStorage.getItem('selectedLoyaltyAccountId');
        if (selectedAccountId) {
          state.selectedAccountId = selectedAccountId;
          
          // Load points for selected account
          const selectedAccount = state.accounts.find(acc => acc.id === selectedAccountId);
          if (selectedAccount) {
            state.points = selectedAccount.points;
          }
        }
      } catch (error) {
        console.error('Failed to sync with localStorage:', error);
      }
    },

    // Bulk update history
    setLoyaltyHistory: (state, action: PayloadAction<LoyaltyEvent[]>) => {
      state.history = action.payload;
      state.lastUpdated = new Date().toISOString();
    },

    // Filter history by type (for display purposes)
    filterHistoryByType: (state, action: PayloadAction<string>) => {
      if (action.payload === 'ALL') {
        // Reset to full history - actual filtering should be done in components
        return;
      }
      // Note: This is just for display filtering, actual filtering should be done in components
      // We keep all history but components can filter based on type
    },

    // Sort history
    sortHistory: (state, action: PayloadAction<{
      field: keyof LoyaltyEvent;
      direction: 'asc' | 'desc';
    }>) => {
      const { field, direction } = action.payload;
      
      state.history.sort((a, b) => {
        let aValue = a[field];
        let bValue = b[field];
        
        // Handle date comparisons
        if (field === 'created_at') {
          aValue = new Date(aValue as string).getTime();
          bValue = new Date(bValue as string).getTime();
        }
        
        // Handle number comparisons
        if (typeof aValue === 'number' && typeof bValue === 'number') {
          return direction === 'asc' ? aValue - bValue : bValue - aValue;
        }
        
        // Handle string comparisons
        if (typeof aValue === 'string' && typeof bValue === 'string') {
          return direction === 'asc' 
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
        }
        
        return 0;
      });
    },

    // Update account details
    updateAccountDetails: (state, action: PayloadAction<{
      accountId: string;
      updates: Partial<StoredLoyaltyAccount>;
    }>) => {
      const accountIndex = state.accounts.findIndex(acc => acc.id === action.payload.accountId);
      if (accountIndex !== -1) {
        state.accounts[accountIndex] = {
          ...state.accounts[accountIndex],
          ...action.payload.updates
        };
      }
    },

    // Batch update accounts
    batchUpdateAccounts: (state, action: PayloadAction<StoredLoyaltyAccount[]>) => {
      action.payload.forEach(updatedAccount => {
        const existingIndex = state.accounts.findIndex(acc => acc.id === updatedAccount.id);
        if (existingIndex !== -1) {
          state.accounts[existingIndex] = updatedAccount;
        } else {
          state.accounts.push(updatedAccount);
        }
      });
    },

    // Import accounts (replace all)
    importAccounts: (state, action: PayloadAction<StoredLoyaltyAccount[]>) => {
      state.accounts = action.payload;
    },
  },
});

// Action creators
export const {
  fetchLoyaltyStart,
  fetchLoyaltySuccess,
  fetchLoyaltyFailure,
  updatePoints,
  addLoyaltyEvent,
  setLoyaltyLoading,
  clearLoyaltyError,
  setSelectedAccount,
  setStoredAccounts,
  addStoredAccount,
  updateStoredAccountPoints,
  deleteStoredAccount,
  updateAccountActivity,
  clearLoyaltyData,
  resetLoyaltyState,
  syncWithLocalStorage,
  setLoyaltyHistory,
  filterHistoryByType,
  sortHistory,
  updateAccountDetails,
  batchUpdateAccounts,
  importAccounts,
} = loyaltySlice.actions;

// Selectors
export const selectLoyaltyPoints = (state: { loyalty: LoyaltyState }) => state.loyalty.points;
export const selectLoyaltyHistory = (state: { loyalty: LoyaltyState }) => state.loyalty.history;
export const selectLoyaltyIsLoading = (state: { loyalty: LoyaltyState }) => state.loyalty.isLoading;
export const selectLoyaltyError = (state: { loyalty: LoyaltyState }) => state.loyalty.error;
export const selectSelectedAccountId = (state: { loyalty: LoyaltyState }) => state.loyalty.selectedAccountId;
export const selectStoredAccounts = (state: { loyalty: LoyaltyState }) => state.loyalty.accounts;
export const selectLastUpdated = (state: { loyalty: LoyaltyState }) => state.loyalty.lastUpdated;

// Derived selectors
export const selectSelectedAccount = (state: { loyalty: LoyaltyState }) => {
  if (!state.loyalty.selectedAccountId) return null;
  return state.loyalty.accounts.find(acc => acc.id === state.loyalty.selectedAccountId) || null;
};

export const selectAccountById = (state: { loyalty: LoyaltyState }, accountId: string) => {
  return state.loyalty.accounts.find(acc => acc.id === accountId) || null;
};

export const selectLoyaltyStats = (state: { loyalty: LoyaltyState }) => {
  const history = state.loyalty.history;
  
  const totalEarned = history
    .filter(activity => activity.type === 'EARN')
    .reduce((sum, activity) => sum + (activity.points || 0), 0);

  const totalRedeemed = history
    .filter(activity => activity.type === 'REDEEM')
    .reduce((sum, activity) => sum + (activity.points || 0), 0);

  const recentActivities = history.slice(0, 10);

  return {
    totalEarned,
    totalRedeemed,
    netPoints: totalEarned - totalRedeemed,
    activityCount: history.length,
    recentActivities,
    averagePointsPerTransaction: history.length > 0 ? (totalEarned + totalRedeemed) / history.length : 0,
  };
};

export const selectFilteredHistory = (state: { loyalty: LoyaltyState }, type?: string) => {
  if (!type || type === 'ALL') {
    return state.loyalty.history;
  }
  return state.loyalty.history.filter(activity => activity.type === type);
};

export const selectAccountsByPoints = (state: { loyalty: LoyaltyState }, sortOrder: 'asc' | 'desc' = 'desc') => {
  const accounts = [...state.loyalty.accounts];
  return accounts.sort((a, b) => {
    return sortOrder === 'desc' ? b.points - a.points : a.points - b.points;
  });
};

export const selectRecentAccounts = (state: { loyalty: LoyaltyState }, limit: number = 5) => {
  const accounts = [...state.loyalty.accounts];
  return accounts
    .sort((a, b) => {
      const aTime = new Date(a.last_activity || a.created_at).getTime();
      const bTime = new Date(b.last_activity || b.created_at).getTime();
      return bTime - aTime;
    })
    .slice(0, limit);
};

export const selectTotalPointsAcrossAccounts = (state: { loyalty: LoyaltyState }) => {
  return state.loyalty.accounts.reduce((total, account) => total + account.points, 0);
};

export const selectActiveAccountsCount = (state: { loyalty: LoyaltyState }) => {
  return state.loyalty.accounts.filter(account => 
    account.points > 0 || 
    (account.last_activity && Date.now() - new Date(account.last_activity).getTime() < 30 * 24 * 60 * 60 * 1000)
  ).length;
};

export default loyaltySlice.reducer;
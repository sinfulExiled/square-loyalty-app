// types/index.ts

// Square Loyalty Types
export interface LoyaltyAccount {
  id: string;
  status: 'ACTIVE' | 'TERMINATED' | 'SUSPENDED';
  membership_number?: string;
  program_id: string;
  balance: number; // Square uses 'balance' not 'points'
  lifetime_points: number;
  customer_id?: string;
  enrolled_at?: string;
  created_at: string;
  updated_at: string;
  mapping?: {
    phone_number?: string;
    email?: string;
  };
  expired_points?: Array<{
    points: number;
    expired_at: string;
  }>;
}

export interface LoyaltyEvent {
  id: string;
  type: 'ACCUMULATE_POINTS' | 'REDEEM_REWARD' | 'CREATE_ACCOUNT' | 'ADJUST_POINTS' | 'EXPIRE_POINTS' | 'EARN' | 'REDEEM';
  created_at: string;
  accumulated_points?: number;
  redeemed_points?: number;
  loyalty_account_id: string;
  source: 'SQUARE' | 'API' | 'DASHBOARD';
  order_id?: string;
  location_id?: string;
  description?: string;
  points?: number;
}

export interface LoyaltyActivity {
  id: string;
  type: 'ACCUMULATE' | 'REDEEM' | 'CREATE' | 'DELETE' | 'ADJUST' | 'EXPIRE';
  created_at: string;
  loyalty_account_id: string;
  source: 'SQUARE' | 'API' | 'LOYALTY';
  accumulate_points?: {
    points: number;
    order_id?: string;
    loyalty_program_id?: string;
  };
  redeem_points?: {
    points: number;
    reward_id?: string;
    order_id?: string;
  };
  location_id?: string;
  created_by?: string;
}

export interface LoyaltyProgram {
  id: string;
  status: 'ACTIVE' | 'TERMINATED' | 'SUSPENDED';
  reward_tiers: LoyaltyRewardTier[];
  terminology: {
    one: string;
    other: string;
  };
  location_ids: string[];
  created_at: string;
  updated_at: string;
  accrual_rules: LoyaltyAccrualRule[];
  expiration_policy?: {
    expiration_duration: string;
  };
}

export interface LoyaltyRewardTier {
  id: string;
  name: string;
  points: number;
  definition?: {
    scope: 'ORDER' | 'ITEM';
    discount_type: 'FIXED_AMOUNT' | 'FIXED_PERCENTAGE';
    percentage_discount?: string;
    fixed_discount_money?: {
      amount: number;
      currency: string;
    };
  };
  created_at: string;
  pricing_rule_reference?: {
    object_id: string;
    object_type: string;
  };
}

export interface LoyaltyAccrualRule {
  accrual_type: 'VISIT' | 'SPEND';
  points?: number;
  visit_minimum_amount_money?: {
    amount: number;
    currency: string;
  };
  spend_amount_money?: {
    amount: number;
    currency: string;
  };
}

// Stored Account Types
export interface StoredLoyaltyAccount {
  id: string;
  phone_number: string;
  created_at: string;
  merchant_id: string;
  points: number; 
  last_activity?: string;
  customer_name?: string;
  email?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  lifetime_points?: number;
}

// Square API Response Types
export interface SquareApiResponse<T> {
  loyalty_account?: T;
  loyalty_accounts?: T[];
  activities?: LoyaltyActivity[];
  errors?: SquareError[];
  cursor?: string;
}

export interface SquareError {
  category: string;
  code: string;
  detail: string;
  field?: string;
}

export interface SquareTokenData {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  merchantId: string;
  tokenType: string;
}

export interface SquareConnectionStatus {
  isConnected: boolean;
  merchantId?: string;
  merchantName?: string;
  locations?: BusinessLocation[];
  lastSynced?: string;
  isValid?: boolean;
  error?: string;
}

export interface BusinessLocation {
  id: string;
  name: string;
  address: {
    address_line_1: string;
    locality: string;
    administrative_district_level_1: string;
    postal_code: string;
    country: string;
  };
  timezone: string;
  status: 'ACTIVE' | 'INACTIVE';
  created_at: string;
  merchant_id: string;
  country: string;
  language_code: string;
  currency: string;
  business_name: string;
  type: 'PHYSICAL' | 'MOBILE';
  business_hours?: {
    periods: Array<{
      day_of_week: string;
      start_local_time: string;
      end_local_time: string;
    }>;
  };
  mcc: string;
}

// Redux State Types
export interface LoyaltyState {
  balance: number;
  history: LoyaltyEvent[];
  isLoading: boolean;
  error: string | null;
  selectedAccountId: string | null;
  accounts: StoredLoyaltyAccount[];
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  squareToken: SquareTokenData | null;
  squareStatus: SquareConnectionStatus;
}

export interface User {
  id: string;
  name: string;
  email: string;
  image?: string;
  loyaltyAccountId?: string;
  squareConnected: boolean;
  createdAt?: string;
  lastLogin?: string;
}

// Form Data Types
export interface EarnPointsFormData {
  orderId: string;
  points: number;
  locationId?: string;
}

export interface RedeemPointsFormData {
  points: number;
  rewardId?: string;
}

export interface CreateAccountFormData {
  phoneNumber: string;
  customerName?: string;
  email?: string;
}

// API Service Types
export interface SquareService {
  // Loyalty Accounts
  createLoyaltyAccount: (merchantId: string, phoneNumber: string, email?: string) => Promise<LoyaltyAccount>;
  searchLoyaltyAccounts: (merchantId: string, phoneNumber: string) => Promise<LoyaltyAccount[]>;
  getLoyaltyAccount: (merchantId: string, accountId: string) => Promise<LoyaltyAccount>;
  accumulatePoints: (merchantId: string, accountId: string, orderId: string, points: number) => Promise<void>;
  redeemPoints: (merchantId: string, accountId: string, rewardId: string, points: number) => Promise<void>;
  
  // Loyalty Activities
  getLoyaltyActivities: (merchantId: string, accountId: string, limit?: number) => Promise<{ activities: LoyaltyActivity[] }>;
  
  // Merchant Info
  getMerchantProfile: (merchantId: string) => Promise<any>;
  getBusinessLocations: (merchantId: string) => Promise<BusinessLocation[]>;
  
  // OAuth
  generateAuthUrl: (redirectUri: string, state?: string) => string;
  exchangeCodeForToken: (code: string, redirectUri: string) => Promise<SquareTokenData>;
  revokeToken: (merchantId: string) => Promise<void>;
  getTokenStatus: (merchantId: string) => Promise<{ isValid: boolean }>;
}

// Component Props Types
export interface PointsEarnFormProps {
  onPointsEarned?: (newBalance: number) => void;
  defaultPoints?: number;
}

export interface PointsRedeemFormProps {
  currentBalance: number;
  onPointsRedeemed?: (newBalance: number) => void;
}

export interface ActivityHistoryProps {
  activities: LoyaltyEvent[];
  loading?: boolean;
  onRefresh?: () => void;
}

export interface LoyaltyAccountListProps {
  onAccountSelect: (account: StoredLoyaltyAccount) => void;
  refreshTrigger: number;
  selectedAccountId?: string | null;
}

export interface LoyaltyAccountCreateProps {
  onAccountCreated: (account: StoredLoyaltyAccount) => void;
}

// Hook Return Types
export interface UseLoyaltyReturn {
  // State
  balance: number;
  history: LoyaltyEvent[];
  isLoading: boolean;
  error: string | null;
  selectedAccountId: string | null;
  storedAccounts: StoredLoyaltyAccount[];
  loyaltyAccount: LoyaltyAccount | null;
  
  // Capabilities
  canUseLoyalty: boolean;
  isSquareConnected: boolean;
  
  // Operations
  createLoyaltyAccount: (phoneNumber: string, customerName?: string, email?: string) => Promise<StoredLoyaltyAccount>;
  earnPoints: (orderId: string, points?: number, locationId?: string) => Promise<number>;
  redeemPoints: (points: number, rewardId?: string) => Promise<number>;
  loadLoyaltyData: (accountId?: string) => Promise<void>;
  refreshLoyaltyData: () => Promise<void>;
  selectLoyaltyAccount: (accountId: string) => Promise<void>;
  deleteStoredAccount: (accountId: string) => void;
  getAccountById: (accountId: string) => StoredLoyaltyAccount | undefined;
  clearError: () => void;
  
  // Statistics
  getStats: () => {
    totalEarned: number;
    totalRedeemed: number;
    netPoints: number;
    activityCount: number;
    recentActivities: LoyaltyEvent[];
  };
}

export interface UseAuthReturn {
  // Authentication state
  isAuthenticated: boolean;
  user: User | null;
  isLoading: boolean;
  error: string | null;
  
  // Session
  session: any;
  sessionStatus: string;
  
  // Square connection state
  squareToken: SquareTokenData | null;
  squareStatus: SquareConnectionStatus;
  isSquareConnected: boolean;
  
  // Authentication methods
  loginWithGoogle: () => Promise<void>;
  login: (email: string) => Promise<any>;
  logout: () => Promise<void>;
  
  // Square connection methods
  connectSquare: () => Promise<void>;
  disconnectSquare: () => Promise<void>;
  handleSquareCallback: (code: string, redirectUri: string) => Promise<SquareTokenData>;
  refreshSquareStatus: () => Promise<SquareConnectionStatus>;
  checkSquareConnection: () => Promise<boolean>;
  generateSquareAuthUrl: (redirectUri: string, state?: string) => string;
  getSquareService: () => SquareService;
  canUseSquare: () => boolean;
  
  // Token management
  getSquareTokenData: () => SquareTokenData | null;
  isTokenValid: (tokenData: SquareTokenData) => boolean;
  
  // Utility methods
  updateUser: (updates: Partial<User>) => void;
  clearError: () => void;
  checkTokenStatus: (merchantId: string) => Promise<SquareConnectionStatus>;
}

// Local Storage Keys
export interface LocalStorageKeys {
  SQUARE_TOKEN_DATA: 'squareTokenData';
  SQUARE_CONNECTION_STATUS: 'squareConnectionStatus';
  SQUARE_CONNECTED: 'squareConnected';
  LOYALTY_ACCOUNTS: 'loyaltyAccounts';
  SELECTED_ACCOUNT_ID: 'selectedLoyaltyAccountId';
  USER_SESSION: 'userSession';
}

// Error Types
export interface ApiError {
  message: string;
  code: string;
  details?: any;
  statusCode: number;
}

export interface LoyaltyOperationError extends ApiError {
  accountId?: string;
  operation: 'CREATE' | 'EARN' | 'REDEEM' | 'LOAD' | 'REFRESH';
}

// Validation Schemas
export interface ValidationSchemas {
  phoneNumber: RegExp;
  email: RegExp;
  loyaltyAccountId: RegExp;
}

// Constants
export const LOYALTY_PROGRAM_ID = {
  MAIN: 'main',
  DEFAULT: 'main'
} as const;

export const LOYALTY_EVENT_TYPES = {
  EARN: 'EARN',
  REDEEM: 'REDEEM',
  ADJUST: 'ADJUST',
  EXPIRE: 'EXPIRE'
} as const;

export const LOYALTY_ACCOUNT_STATUS = {
  ACTIVE: 'ACTIVE',
  TERMINATED: 'TERMINATED',
  SUSPENDED: 'SUSPENDED'
} as const;

// Utility Types
export type PointsOperation = 'earn' | 'redeem' | 'adjust';
export type LoyaltyActivityType = typeof LOYALTY_EVENT_TYPES[keyof typeof LOYALTY_EVENT_TYPES];
export type SquareEnvironment = 'sandbox' | 'production';

// API Configuration
export interface ApiConfig {
  square: {
    baseUrl: string;
    version: string;
    timeout: number;
  };
  loyalty: {
    maxPointsPerTransaction: number;
    defaultPoints: number;
    maxHistoryItems: number;
  };
}

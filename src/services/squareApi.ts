// services/squareApi.ts
import { LoyaltyAccount, LoyaltyActivity, SquareTokenData } from "@/types";

// Base URLs for Square API
const SQUARE_BASE_URL =
  process.env.NEXT_PUBLIC_SQUARE_ENVIRONMENT === "production"
    ? "https://connect.squareup.com"
    : "https://connect.squareupsandbox.com";

const OAUTH_BASE_URL =
  process.env.NEXT_PUBLIC_SQUARE_ENVIRONMENT === "production"
    ? "https://connect.squareup.com/oauth2"
    : "https://connect.squareupsandbox.com/oauth2";

// API Version - Updated to latest
const SQUARE_API_VERSION = "2024-09-19";

// Token storage interface
interface TokenStorage {
  getToken(merchantId: string): Promise<SquareTokenData | null>;
  saveToken(merchantId: string, tokenData: SquareTokenData): Promise<void>;
  deleteToken(merchantId: string): Promise<void>;
  getAllTokens(): Promise<Map<string, SquareTokenData>>;
}

// Memory-based token storage (replace with database in production)
class MemoryTokenStorage implements TokenStorage {
  private tokens = new Map<string, SquareTokenData>();

  async getToken(merchantId: string): Promise<SquareTokenData | null> {
    // First check memory
    const memoryToken = this.tokens.get(merchantId);
    console.log("Memory Token:");
    console.log(memoryToken);
    if (memoryToken) {
      return memoryToken;
    }

    try {
      const storedToken = localStorage.getItem("squareTokenData");
      console.log("storedToken:");
      console.log(storedToken);
      if (storedToken) {
        const tokenData = JSON.parse(storedToken);
        // Sync back to memory
        this.tokens.set(merchantId, tokenData);
        return tokenData;
      }
    } catch (error) {
      console.warn("Failed to load token from localStorage:", error);
    }

    return null;
  }

  async saveToken(
    merchantId: string,
    tokenData: SquareTokenData
  ): Promise<void> {
    // Store in memory
    this.tokens.set(merchantId, tokenData);

    try {
      localStorage.setItem("squareTokenData", JSON.stringify(tokenData));
      localStorage.setItem("squareConnected", "true");
    } catch (error) {
      console.warn("Failed to save token to localStorage:", error);
    }
  }

  async deleteToken(merchantId: string): Promise<void> {
    this.tokens.delete(merchantId);
    localStorage.removeItem("squareTokenData");
    localStorage.removeItem("squareConnected");
    localStorage.removeItem("squareConnectionStatus");
  }

  async getAllTokens(): Promise<Map<string, SquareTokenData>> {
    return new Map(this.tokens);
  }
}

export class SquareService {
  private tokenStorage: TokenStorage;
  private baseURL: string;
  private oauthURL: string;

  constructor() {
    this.tokenStorage = new MemoryTokenStorage();
    this.baseURL = SQUARE_BASE_URL;
    this.oauthURL = OAUTH_BASE_URL;
  }

  /**
   * Create a new loyalty account
   */
  async createLoyaltyAccount(
    merchantId: string,
    phoneNumber: string,
    email?: string,
    accessToken?: string
  ): Promise<LoyaltyAccount> {
    if (!accessToken) {
      throw new Error("Access token is required");
    }

    const response = await fetch("/api/square/loyalty/accounts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        merchantId,
        phoneNumber,
        email,
        accessToken,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to create loyalty account");
    }

    const data = await response.json();
    return data.account;
  }

  /**
   * Search for loyalty accounts by phone number
   */
  async searchLoyaltyAccounts(
    merchantId: string,
    phoneNumber: string,
    accessToken?: string
  ): Promise<LoyaltyAccount[]> {
    if (!accessToken) {
      throw new Error("Access token is required");
    }

    const response = await fetch("/api/square/loyalty/accounts/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        merchantId,
        phoneNumber,
        accessToken,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      // Return empty array if no accounts found (not an error)
      if (response.status === 404 || errorData.error?.includes("not found")) {
        return [];
      }
      throw new Error(errorData.error || "Failed to search loyalty accounts");
    }

    const data = await response.json();
    return data.accounts || [];
  }

  /**
   * Get loyalty account by ID
   */
  async getLoyaltyAccount(
    merchantId: string,
    accountId: string,
    accessToken?: string
  ): Promise<LoyaltyAccount> {
    if (!accessToken) {
      throw new Error("Access token is required");
    }

    const response = await fetch(`/api/square/loyalty/accounts/${accountId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        merchantId,
        accessToken,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to get loyalty account");
    }

    const data = await response.json();
    return data.account;
  }

  /**
   * Accumulate points for a loyalty account
   */

  generateAuthUrl(redirectUri: string, state?: string): string {
    if (!process.env.NEXT_PUBLIC_SQUARE_APP_ID) {
      throw new Error(
        "NEXT_PUBLIC_SQUARE_APP_ID environment variable is not set"
      );
    }

    const authUrl = new URL(`${this.oauthURL}/authorize`);

    const params = {
      client_id: process.env.NEXT_PUBLIC_SQUARE_APP_ID,
      scope: "LOYALTY_READ LOYALTY_WRITE MERCHANT_PROFILE_READ",
      redirect_uri: redirectUri,
      state: state,
      session: "false",
    };

    Object.entries(params).forEach(([key, value]) => {
      authUrl.searchParams.append(key, value);
    });

    return authUrl.toString();
  }

  async exchangeCodeForToken(
    code: string,
    redirectUri: string
  ): Promise<SquareTokenData> {
    if (
      !process.env.NEXT_PUBLIC_SQUARE_APP_ID ||
      !process.env.SQUARE_APP_SECRET
    ) {
      throw new Error("Square OAuth credentials are not configured");
    }

    const response = await fetch(`${this.oauthURL}/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Square-Version": SQUARE_API_VERSION,
      },
      body: JSON.stringify({
        client_id: process.env.NEXT_PUBLIC_SQUARE_APP_ID,
        client_secret: process.env.SQUARE_APP_SECRET,
        code,
        grant_type: "authorization_code",
        redirect_uri: redirectUri,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        errorData.message ||
          `HTTP ${response.status}: Failed to exchange code for token`
      );
    }

    const tokens = await response.json();

    if (!tokens.access_token || !tokens.merchant_id) {
      throw new Error("Invalid token response from Square");
    }

    const tokenData: SquareTokenData = {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: Date.now() + tokens.expires_in * 1000,
      merchantId: tokens.merchant_id,
    };

    await this.tokenStorage.saveToken(tokenData.merchantId, tokenData);
    return tokenData;
  }

  async accumulatePoints(
    merchantId: string,
    accountId: string,
    orderId: string,
    points: number,
    accessToken?: string
  ): Promise<void> {
    if (!accessToken) {
      throw new Error("Access token is required");
    }

    const response = await fetch("/api/square/loyalty/points/earn", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        merchantId,
        accountId,
        orderId,
        points,
        accessToken,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to accumulate points");
    }
  }

  /**
   * Redeem points for a loyalty account
   */
  async redeemPoints(
    merchantId: string,
    accountId: string,
    rewardId: string,
    points: number,
    accessToken?: string
  ): Promise<void> {
    if (!accessToken) {
      throw new Error("Access token is required");
    }

    const response = await fetch("/api/square/loyalty/points/redeem", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        merchantId,
        accountId,
        rewardId,
        points,
        accessToken,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to redeem points");
    }
  }

  /**
   * Get loyalty activities for an account
   */
  async getLoyaltyActivities(
    merchantId: string,
    accountId: string,
    accessToken?: string,
    limit: number = 50
  ): Promise<{ activities: LoyaltyActivity[] }> {
    if (!accessToken) {
      throw new Error("Access token is required");
    }

    const response = await fetch("/api/square/loyalty/activities", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        merchantId,
        accountId,
        accessToken,
        limit,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to get loyalty activities");
    }

    const data = await response.json();
    return {
      activities: data.activities || [],
    };
  }

  /**
   * Get stored token data from localStorage
   */
  getSquareTokenData(): SquareTokenData | null {
    try {
      if (typeof window === "undefined") {
        return null;
      }

      const tokenData = localStorage.getItem("squareTokenData");
      if (!tokenData) {
        return null;
      }

      return JSON.parse(tokenData);
    } catch (error) {
      console.error("Failed to get Square token data:", error);
      return null;
    }
  }

  /**
   * Check if token is valid
   */
  isTokenValid(tokenData: SquareTokenData): boolean {
    return tokenData && Date.now() < tokenData.expiresAt - 300000; // 5 minutes buffer
  }
}

// Singleton instance
export const squareService = new SquareService();

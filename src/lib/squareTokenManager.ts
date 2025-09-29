// lib/square-token-manager.ts
export class SquareTokenManager {
  async refreshAccessToken(
    refreshToken: string
  ): Promise<{ accessToken: string; expiresIn: number }> {
    const response = await fetch(
      "https://connect.squareupsandbox.com/oauth2/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Square-Version": "2025-01-23",
        },
        body: JSON.stringify({
          client_id: process.env.NEXT_PUBLIC_SQUARE_APP_ID,
          client_secret: process.env.SQUARE_APP_SECRET,
          grant_type: "refresh_token",
          refresh_token: refreshToken,
        }),
      }
    );

    if (!response.ok) {
      throw new Error("Failed to refresh access token");
    }

    const tokens = await response.json();
    return {
      accessToken: tokens.access_token,
      expiresIn: tokens.expires_in,
    };
  }

  isTokenExpired(expiresAt: number): boolean {
    return Date.now() >= expiresAt - 300000; // 5 minutes buffer
  }

  // Add method to get valid token
  async getValidToken(tokenData: any): Promise<string> {
    if (this.isTokenExpired(tokenData.expiresAt) && tokenData.refreshToken) {
      const newTokens = await this.refreshAccessToken(tokenData.refreshToken);
      
      // Update the token data with new values
      tokenData.accessToken = newTokens.accessToken;
      tokenData.expiresAt = Date.now() + (newTokens.expiresIn * 1000);
      
      // Save the updated token (you'll need to implement this)
      await this.saveToken(tokenData);
    }
    
    return tokenData.accessToken;
  }

  private async saveToken(tokenData: any): Promise<void> {
      localStorage.setItem('squareTokenData', JSON.stringify(tokenData));
    // In a real app, you might also want to save to your backend
  }
}

export const squareTokenManager = new SquareTokenManager();
// hooks/useAuth.ts
"use client";

import { useDispatch, useSelector } from "react-redux";
import { useCallback, useState, useEffect } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import { RootState, AppDispatch } from "@/store";
import {
  loginStart,
  loginSuccess,
  loginFailure,
  logout,
  setSquareConnection,
  clearError,
  updateUser,
} from "@/store/slices/authSlice";
import { squareService } from "@/services/squareApi";
import { SquareTokenData, SquareConnectionStatus, User } from "@/types";

export const useAuth = () => {
  const dispatch = useDispatch<AppDispatch>();
  const auth = useSelector((state: RootState) => state.auth);
  const { data: session, status } = useSession();

  const [squareToken, setSquareToken] = useState<SquareTokenData | null>(null);
  const [squareStatus, setSquareStatus] = useState<SquareConnectionStatus>({
    isConnected: false,
  });

  useEffect(() => {
    const loadSquareConnection = () => {
      try {
        const savedToken = localStorage.getItem("squareTokenData");
        const savedStatus = localStorage.getItem("squareConnectionStatus");

        if (savedToken) {
          const tokenData = JSON.parse(savedToken);
          setSquareToken(tokenData);

          if (isTokenValid(tokenData)) {
            checkTokenStatus(tokenData.merchantId);
          }
        }

        if (savedStatus) {
          const statusData = JSON.parse(savedStatus);
          setSquareStatus(statusData);
          dispatch(setSquareConnection(statusData));
        }
      } catch (error) {
        console.error("Failed to load Square connection:", error);
      }
    };

    loadSquareConnection();
  }, [dispatch]);

  useEffect(() => {
    if (session?.user && !auth.user) {
      handleSessionLogin(session.user);
    }
  }, [session, auth.user]);

  // Token validation helper
  const isTokenValid = useCallback((tokenData: SquareTokenData): boolean => {
    return tokenData && Date.now() < tokenData.expiresAt - 300000; // 5 minutes buffer
  }, []);

  // Get Square token data from storage
  const getSquareTokenData = useCallback((): SquareTokenData | null => {
    try {
      if (typeof window === "undefined") {
        return null;
      }

      const tokenData = localStorage.getItem("squareTokenData");
      if (!tokenData) {
        return null;
      }

      const parsed = JSON.parse(tokenData);

      if (!parsed.accessToken || !parsed.merchantId) {
        return null;
      }

      return parsed;
    } catch (error) {
      return null;
    }
  }, []);

  // Check Square token status
  const checkTokenStatus = useCallback(
    async (merchantId: string): Promise<SquareConnectionStatus> => {
      try {

        const status = await squareService.getTokenStatus(merchantId);

        const newStatus: SquareConnectionStatus = {
          isConnected: status.isValid,
          merchantId: merchantId,
          lastSynced: new Date().toISOString(),
          isValid: status.isValid,
        };

        setSquareStatus(newStatus);
        dispatch(setSquareConnection(newStatus));

        localStorage.setItem(
          "squareConnectionStatus",
          JSON.stringify(newStatus)
        );

        return newStatus;
      } catch (error) {
        const errorStatus: SquareConnectionStatus = {
          isConnected: false,
          error: "Failed to verify token status",
        };
        setSquareStatus(errorStatus);
        dispatch(setSquareConnection(errorStatus));
        return errorStatus;
      }
    },
    [dispatch]
  );

  const checkSquareConnection = useCallback(async (): Promise<boolean> => {
    const tokenData = getSquareTokenData();
    const isConnected = !!tokenData && isTokenValid(tokenData);


    if (tokenData) {
      return !!tokenData;
    } else {
      const newStatus: SquareConnectionStatus = {
        isConnected: false,
        lastSynced: new Date().toISOString(),
      };
      dispatch(setSquareConnection(newStatus));
      return false;
    }
  }, [dispatch, getSquareTokenData, isTokenValid, checkTokenStatus]);

  const handleSessionLogin = useCallback(
    async (user: any) => {
      dispatch(loginStart());

      try {
        let loyaltyAccount = null;

        if (squareStatus.isConnected && squareToken?.merchantId) {
          try {
            const phoneNumber = generatePhoneNumberFromEmail(user.email);
            loyaltyAccount = await squareService.createLoyaltyAccount(
              squareToken.merchantId,
              phoneNumber,
              user.email
            );
          } catch (error) {
          }
        }

        dispatch(
          loginSuccess({
            id: user.id!,
            name: user.name!,
            email: user.email!,
            image: user.image,
            loyaltyAccountId: loyaltyAccount?.id,
            squareConnected: squareStatus.isConnected,
          })
        );

        return loyaltyAccount;
      } catch (error: any) {
        dispatch(loginFailure(error.message));
        throw error;
      }
    },
    [dispatch, squareStatus.isConnected, squareToken]
  );

  // Google OAuth login
  const loginWithGoogle = useCallback(async () => {
    dispatch(loginStart());
    try {
      await signIn("google", {
        callbackUrl: "/",
        redirect: true,
      });
    } catch (error: any) {
      console.error("❌ Google login failed:", error);
      dispatch(loginFailure(error.message));
      throw error;
    }
  }, [dispatch]);

  // Manual login with email (for session sync)
  const login = useCallback(
    async (email: string) => {
      return handleSessionLogin({
        email,
        id: email,
        name: email.split("@")[0],
      });
    },
    [handleSessionLogin]
  );

  // Handle logout
  const handleLogout = useCallback(async () => {
    try {
      console.log("🚪 Logging out...");

      // Disconnect Square if connected
      if (squareStatus.isConnected && squareToken?.merchantId) {
        try {
          await squareService.revokeToken(squareToken.merchantId);
          console.log("✅ Square token revoked");
        } catch (error) {
          console.warn("⚠️ Failed to revoke Square token:", error);
        }
      }

      // Clear Square connection
      // clearSquareConnection();

      // Sign out from NextAuth
      await signOut({
        callbackUrl: "/",
        redirect: true,
      });

      dispatch(logout());

      console.log("✅ Logout completed");
    } catch (error: any) {
      console.error("❌ Logout error:", error);
      await signOut({ callbackUrl: "/" });
      dispatch(logout());
    }
  }, [dispatch, squareStatus.isConnected, squareToken]);
  const generateSquareAuthUrl = useCallback(
    (redirectUri: string, state?: string): string => {
      return squareService.generateAuthUrl(redirectUri, state);
    },
    []
  );

  const connectSquare = useCallback(async (): Promise<void> => {
    try {
      const redirectUri = `${window.location.origin}/api/auth/square/callback`;
      const authUrl = generateSquareAuthUrl(redirectUri);

      console.log("🔗 Redirecting to Square OAuth...");
      window.location.href = authUrl;
    } catch (error: any) {
      console.error("❌ Square connection failed:", error);
      throw new Error(error.message || "Failed to initiate Square connection");
    }
  }, [generateSquareAuthUrl]);

  // Handle Square OAuth callback
  const handleSquareCallback = useCallback(
    async (code: string, redirectUri: string): Promise<SquareTokenData> => {
      try {
        console.log("🔄 Handling Square OAuth callback...");

        const tokenData = await squareService.exchangeCodeForToken(
          code,
          redirectUri
        );

        // Store token data
        setSquareToken(tokenData);
        if (tokenData) {
          localStorage.setItem("squareTokenData", JSON.stringify(tokenData));
        }

        console.log(
          "✅ Square tokens stored for merchant:",
          tokenData.merchantId
        );

        // Get merchant info
        let merchantProfile = null;
        let locations = [];

        try {
          merchantProfile = await squareService.getMerchantProfile(
            tokenData.merchantId
          );
          locations = await squareService.getBusinessLocations(
            tokenData.merchantId
          );
          console.log(
            "✅ Merchant info retrieved:",
            merchantProfile.merchant?.business_name
          );
        } catch (error) {
          console.warn("⚠️ Failed to get merchant info:", error);
        }

        const connectionStatus: SquareConnectionStatus = {
          isConnected: true,
          merchantId: tokenData.merchantId,
          merchantName:
            merchantProfile?.merchant?.business_name || "Square Merchant",
          locations: locations,
          lastSynced: new Date().toISOString(),
          isValid: true,
        };

        setSquareStatus(connectionStatus);
        dispatch(setSquareConnection(connectionStatus));

        // Save to localStorage
        localStorage.setItem(
          "squareConnectionStatus",
          JSON.stringify(connectionStatus)
        );
        localStorage.setItem("squareConnected", "true");

        console.log("✅ Square connection completed successfully");
        return tokenData;
      } catch (error: any) {
        console.error("❌ Square OAuth callback failed:", error);
        // clearSquareConnection();
        throw new Error(
          error.message || "Failed to complete Square connection"
        );
      }
    },
    [dispatch]
  );

  // Disconnect Square account
  const disconnectSquare = useCallback(async (): Promise<void> => {
    try {
      console.log("🔌 Disconnecting Square...");

      if (squareToken?.merchantId) {
        await squareService.revokeToken(squareToken.merchantId);
        console.log("✅ Square token revoked");
      }

      // clearSquareConnection();
      console.log("✅ Square disconnected");
    } catch (error: any) {
      console.error("❌ Failed to disconnect Square:", error);
      throw new Error(error.message || "Failed to disconnect Square account");
    }
  }, [squareToken]);

  // Clear Square connection data
  // const clearSquareConnection = useCallback(() => {
  //   console.log("🧹 Clearing Square connection data...");

  //   setSquareToken(null);
  //   setSquareStatus({ isConnected: false });
  //   dispatch(setSquareConnection({ isConnected: false }));

  //   // Remove from localStorage
  //   localStorage.removeItem("squareTokenData");
  //   localStorage.removeItem("squareConnectionStatus");
  //   localStorage.removeItem("squareConnected");

  //   console.log("✅ Square connection data cleared");
  // }, [dispatch]);

  // Refresh Square connection status
  const refreshSquareStatus =
    useCallback(async (): Promise<SquareConnectionStatus> => {
      if (!squareToken?.merchantId) {
        console.log("🔄 No Square token available for refresh");
        const tokenData = getSquareTokenData();
        if (tokenData) {
          return await checkTokenStatus(tokenData.merchantId);
        }
        return { isConnected: false };
      }

      console.log("🔄 Refreshing Square status...");
      return await checkTokenStatus(squareToken.merchantId);
    }, [squareToken, getSquareTokenData, checkTokenStatus]);

  // Get Square API service instance for authenticated requests
  const getSquareService = useCallback(() => {
    return squareService;
  }, []);

  // Check if user can perform Square operations
  const canUseSquare = useCallback((): boolean => {
    const canUse =
      squareStatus.isConnected &&
      !!squareToken?.merchantId &&
      isTokenValid(squareToken);
    console.log("🔍 Can use Square:", {
      canUse,
      isConnected: squareStatus.isConnected,
      hasToken: !!squareToken,
      isValid: squareToken ? isTokenValid(squareToken) : false,
    });
    return canUse;
  }, [squareStatus.isConnected, squareToken, isTokenValid]);

  // Update user profile
  const updateUserProfile = useCallback(
    (updates: Partial<User>) => {
      dispatch(updateUser(updates));
    },
    [dispatch]
  );

  // Clear errors
  const clearAuthError = useCallback((): void => {
    dispatch(clearError());
  }, [dispatch]);

  return {
    // Authentication state
    isAuthenticated: auth.isAuthenticated,
    user: auth.user,
    isLoading: auth.isLoading || status === "loading",
    error: auth.error,

    // Session
    session,
    sessionStatus: status,

    // Square connection state
    squareToken,
    squareStatus,
    isSquareConnected: squareStatus.isConnected,

    // Authentication methods
    loginWithGoogle,
    login,
    logout: handleLogout,

    // Square connection methods
    connectSquare,
    disconnectSquare,
    handleSquareCallback,
    refreshSquareStatus,
    checkSquareConnection,
    generateSquareAuthUrl,
    getSquareService,
    canUseSquare,

    // Token management
    getSquareTokenData,
    isTokenValid,

    // Utility methods
    updateUser: updateUserProfile,
    clearError: clearAuthError,
    checkTokenStatus,
  };
};

// Helper function to generate phone number from email (for Square loyalty)
const generatePhoneNumberFromEmail = (email: string): string => {
  if (!email) return "+15550000000";

  let hash = 0;
  for (let i = 0; i < email.length; i++) {
    const char = email.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  const numericPart = Math.abs(hash).toString().substring(0, 7).padEnd(7, "0");
  return `+1555${numericPart}`;
};

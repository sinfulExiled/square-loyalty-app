// hooks/useLoyalty.ts
"use client";

import { useDispatch, useSelector } from "react-redux";
import { useCallback, useState, useEffect } from "react";
import { RootState, AppDispatch } from "@/store";
import {
  fetchLoyaltyStart,
  fetchLoyaltySuccess,
  fetchLoyaltyFailure,
  updatePoints,
  addLoyaltyEvent,
  setLoyaltyLoading,
  clearLoyaltyError,
  setSelectedAccount,
  addStoredAccount,
  updateStoredAccountPoints,
  deleteStoredAccount,
  setStoredAccounts,
} from "@/store/slices/loyaltySlice";
import { useAuth } from "./useAuth";
import { squareService } from "@/services/squareApi";
import {
  LoyaltyAccount,
  LoyaltyEvent,
  LoyaltyActivity,
  StoredLoyaltyAccount,
} from "@/types";

export const useLoyalty = () => {
  const dispatch = useDispatch<AppDispatch>();
  const loyalty = useSelector((state: RootState) => state.loyalty);
  const { user, isSquareConnected, getSquareTokenData } = useAuth();

  const [loyaltyAccount, setLoyaltyAccount] = useState<LoyaltyAccount | null>(
    null
  );
  const [storedAccounts, setStoredAccounts] = useState<StoredLoyaltyAccount[]>(
    []
  );

  // Load stored accounts from localStorage on mount
  useEffect(() => {
    loadStoredAccounts();
  }, []);

  const loadStoredAccounts = useCallback(() => {
    try {
      const stored = localStorage.getItem("loyaltyAccounts");
      if (stored) {
        const accounts = JSON.parse(stored);
        setStoredAccounts(accounts);
        dispatch(setStoredAccounts(accounts));
        return accounts;
      }
      return [];
    } catch (error) {
      console.error("Failed to load stored accounts:", error);
      return [];
    }
  }, [dispatch]);

  const saveStoredAccounts = useCallback(
    (accounts: StoredLoyaltyAccount[]) => {
      try {
        localStorage.setItem("loyaltyAccounts", JSON.stringify(accounts));
        setStoredAccounts(accounts);
        dispatch(setStoredAccounts(accounts));
      } catch (error) {
        console.error("Failed to save stored accounts:", error);
      }
    },
    [dispatch]
  );

  // Generate phone number from email for Square loyalty accounts
  const generatePhoneNumberFromEmail = useCallback((email: string): string => {
    if (!email) return "+15550000000";

    let hash = 0;
    for (let i = 0; i < email.length; i++) {
      const char = email.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    const numericPart = Math.abs(hash)
      .toString()
      .substring(0, 7)
      .padEnd(7, "0");
    return `+1555${numericPart}`;
  }, []);

  // Create a new loyalty account
  const createLoyaltyAccount = useCallback(
    async (
      phoneNumber: string,
      customerName?: string,
      email?: string
    ): Promise<StoredLoyaltyAccount> => {
      console.log("Creating loyalty account:", {
        phoneNumber,
        customerName,
        email,
      });

      if (!isSquareConnected) {
        throw new Error("Square connection required to create loyalty account");
      }

      const tokenData = getSquareTokenData();
      if (!tokenData?.merchantId || !tokenData?.accessToken) {
        throw new Error("Square token not found");
      }

      try {
        const account = await squareService.createLoyaltyAccount(
          tokenData.merchantId,
          phoneNumber,
          email,
          tokenData.accessToken
        );

        const newAccount: StoredLoyaltyAccount = {
          id: account.id,
          phone_number: phoneNumber,
          created_at: new Date().toISOString(),
          merchant_id: tokenData.merchantId,
          points: account.balance || 0,
          customer_name: customerName,
          email: email,
        };

        // Save to localStorage and Redux
        const existingAccounts = loadStoredAccounts();
        const updatedAccounts = [...existingAccounts, newAccount];
        saveStoredAccounts(updatedAccounts);
        dispatch(addStoredAccount(newAccount));

        console.log("Loyalty account created successfully:", newAccount.id);
        return newAccount;
      } catch (error: any) {
        console.error("Failed to create loyalty account:", error);
        throw new Error(error.message || "Failed to create loyalty account");
      }
    },
    [
      isSquareConnected,
      getSquareTokenData,
      loadStoredAccounts,
      saveStoredAccounts,
      dispatch,
    ]
  );

  // Search for loyalty accounts
  const searchLoyaltyAccounts = useCallback(
    async (phoneNumber: string): Promise<LoyaltyAccount[]> => {
      const tokenData = getSquareTokenData();
      if (!tokenData?.merchantId || !tokenData?.accessToken) {
        throw new Error("Square authentication required");
      }

      try {
        return await squareService.searchLoyaltyAccounts(
          tokenData.merchantId,
          phoneNumber,
          tokenData.accessToken
        );
      } catch (error: any) {
        console.error("Failed to search loyalty accounts:", error);
        throw error;
      }
    },
    [getSquareTokenData]
  );

  // Load loyalty data for a specific account
  const loadLoyaltyData = useCallback(
    async (accountId?: string): Promise<void> => {
      let targetAccountId = accountId || loyalty.selectedAccountId;

      console.log("loadLoyaltyData called:", {
        targetAccountId,
        hasUser: !!user,
        isSquareConnected,
      });

      if (!targetAccountId) {
        // If no account specified, try to load user's account
        if (!user?.email || !isSquareConnected) {
          console.log("Skipping loyalty data load - missing requirements");
          return;
        }

        // Load or create user's loyalty account
        await loadOrCreateUserAccount();
        return;
      }

      // Load specific account data
      dispatch(fetchLoyaltyStart());

      try {
        const tokenData = getSquareTokenData();
        if (!tokenData?.merchantId || !tokenData?.accessToken) {
          throw new Error("Square authentication required");
        }

        const [accountResponse, activitiesResponse] = await Promise.all([
          squareService.getLoyaltyAccount(
            tokenData.merchantId,
            targetAccountId,
            tokenData.accessToken
          ),
          squareService.getLoyaltyActivities(
            tokenData.merchantId,
            targetAccountId,
            tokenData.accessToken
          ),
        ]);

        const points = accountResponse.balance || 0;
        const activities = activitiesResponse.activities || [];

        console.log("Loyalty data loaded:", {
          points,
          activitiesCount: activities.length,
        });

        // Update stored account points
        const accounts = loadStoredAccounts();
        const updatedAccounts = accounts.map((acc) =>
          acc.id === targetAccountId
            ? {
                ...acc,
                points: points,
                last_activity: new Date().toISOString(),
              }
            : acc
        );
        saveStoredAccounts(updatedAccounts);
        dispatch(
          updateStoredAccountPoints({ accountId: targetAccountId, points })
        );

        // Convert Square activities to our event format
        const loyaltyEvents: LoyaltyEvent[] = activities.map(
          (activity: any) => ({
            id: activity.id,
            type:
              activity.type === "ACCUMULATE_POINTS"
                ? "EARN"
                : activity.type === "REDEEM_POINTS"
                ? "REDEEM"
                : "ADJUST",
            created_at: activity.created_at,
            points:
              activity.accumulate_points?.points ||
              activity.redeem_points?.points ||
              0,
            loyalty_account_id: activity.loyalty_account_id,
            source: "SQUARE",
            order_id:
              activity.accumulate_points?.order_id ||
              activity.redeem_points?.order_id,
            location_id: activity.location_id,
            description:
              activity.type === "ACCUMULATE_POINTS"
                ? `Earned ${activity.accumulate_points?.points} points`
                : `Redeemed ${activity.redeem_points?.points} points`,
          })
        );

        dispatch(
          fetchLoyaltySuccess({
            points: points,
            history: loyaltyEvents,
            selectedAccountId: targetAccountId,
          })
        );
      } catch (error: any) {
        console.error("Failed to load loyalty data:", error);
        dispatch(
          fetchLoyaltyFailure(error.message || "Failed to load loyalty data")
        );
      }
    },
    [
      user,
      isSquareConnected,
      dispatch,
      loyalty.selectedAccountId,
      getSquareTokenData,
      loadStoredAccounts,
      saveStoredAccounts,
    ]
  );

  // Load or create user's loyalty account
  const loadOrCreateUserAccount = useCallback(async (): Promise<void> => {
    if (!user?.email || !isSquareConnected) {
      return;
    }

    dispatch(fetchLoyaltyStart());

    try {
      const tokenData = getSquareTokenData();
      if (!tokenData?.merchantId || !tokenData?.accessToken) {
        throw new Error("Square authentication required");
      }

      const phoneNumber = generatePhoneNumberFromEmail(user.email);
      console.log("Generated phone number for user:", phoneNumber);

      // Search for existing loyalty account
      const existingAccounts = await squareService.searchLoyaltyAccounts(
        tokenData.merchantId,
        phoneNumber,
        tokenData.accessToken
      );

      console.log("Existing accounts found:", existingAccounts.length);

      let account: LoyaltyAccount;

      if (existingAccounts.length > 0) {
        // Use existing account
        account = existingAccounts[0];
        console.log("Using existing account:", account.id);
      } else {
        // Create new loyalty account
        console.log("Creating new loyalty account for user...");
        account = await squareService.createLoyaltyAccount(
          tokenData.merchantId,
          phoneNumber,
          user.email,
          tokenData.accessToken
        );
        console.log("New account created:", account.id);
      }

      setLoyaltyAccount(account);
      dispatch(setSelectedAccount(account.id));

      // Store in localStorage
      const storedAccount: StoredLoyaltyAccount = {
        id: account.id,
        phone_number: phoneNumber,
        created_at: new Date().toISOString(),
        merchant_id: tokenData.merchantId,
        points: account.balance || 0,
        email: user.email,
      };

      const existingStoredAccounts = loadStoredAccounts();
      const accountExists = existingStoredAccounts.some(
        (acc) => acc.id === account.id
      );
      if (!accountExists) {
        saveStoredAccounts([...existingStoredAccounts, storedAccount]);
        dispatch(addStoredAccount(storedAccount));
      }

      // Fetch balance and activities
      const [accountResponse, activitiesResponse] = await Promise.all([
        squareService.getLoyaltyAccount(
          tokenData.merchantId,
          account.id,
          tokenData.accessToken
        ),
        squareService.getLoyaltyActivities(
          tokenData.merchantId,
          account.id,
          tokenData.accessToken
        ),
      ]);

      const points = accountResponse.balance || 0;
      const activities = activitiesResponse.activities || [];

      console.log("User loyalty data loaded:", {
        points,
        activitiesCount: activities.length,
      });

      // Convert Square activities to our event format
      const loyaltyEvents: LoyaltyEvent[] = activities.map((activity: any) => ({
        id: activity.id,
        type:
          activity.type === "ACCUMULATE_POINTS"
            ? "EARN"
            : activity.type === "REDEEM_POINTS"
            ? "REDEEM"
            : "ADJUST",
        created_at: activity.created_at,
        points:
          activity.accumulate_points?.points ||
          activity.redeem_points?.points ||
          0,
        loyalty_account_id: activity.loyalty_account_id,
        source: "SQUARE",
        order_id:
          activity.accumulate_points?.order_id ||
          activity.redeem_points?.order_id,
        location_id: activity.location_id,
        description:
          activity.type === "ACCUMULATE_POINTS"
            ? `Earned ${activity.accumulate_points?.points} points`
            : `Redeemed ${activity.redeem_points?.points} points`,
      }));

      dispatch(
        fetchLoyaltySuccess({
          points: points,
          history: loyaltyEvents,
          selectedAccountId: account.id,
        })
      );
    } catch (error: any) {
      console.error("Failed to load user loyalty data:", error);
      dispatch(
        fetchLoyaltyFailure(error.message || "Failed to load loyalty data")
      );
    }
  }, [
    user,
    isSquareConnected,
    dispatch,
    generatePhoneNumberFromEmail,
    getSquareTokenData,
    loadStoredAccounts,
    saveStoredAccounts,
  ]);

  // Load loyalty data when user or Square connection changes
  useEffect(() => {
    console.log("useEffect triggered:", {
      userId: user?.id,
      isSquareConnected,
    });

    if (user?.id && isSquareConnected) {
      loadLoyaltyData();
    } else {
      console.log("Conditions not met for loading loyalty data");
    }
  }, [user?.id, isSquareConnected, loadLoyaltyData]);

  // Earn points for the current account
  const earnPoints = useCallback(
    async (
      orderId: string,
      points: number = 10,
      locationId?: string
    ): Promise<number> => {
      const accountId = loyalty.selectedAccountId || loyaltyAccount?.id;

      console.log("Earning points:", { orderId, points, accountId });

      if (!accountId || !isSquareConnected) {
        throw new Error(
          "Square connection and selected account required to earn points"
        );
      }

      const tokenData = getSquareTokenData();
      if (!tokenData?.merchantId || !tokenData?.accessToken) {
        throw new Error("Square authentication required");
      }

      dispatch(setLoyaltyLoading(true));

      try {
        await squareService.accumulatePoints(
          tokenData.merchantId,
          accountId,
          orderId,
          points,
          tokenData.accessToken
        );

        // Refresh balance
        const updatedAccount = await squareService.getLoyaltyAccount(
          tokenData.merchantId,
          accountId,
          tokenData.accessToken
        );

        const newPoints = updatedAccount.balance || loyalty.points + points;
        dispatch(updatePoints(newPoints));

        // Update stored account
        const accounts = loadStoredAccounts();
        const updatedAccounts = accounts.map((acc) =>
          acc.id === accountId
            ? {
                ...acc,
                points: newPoints,
                last_activity: new Date().toISOString(),
              }
            : acc
        );
        saveStoredAccounts(updatedAccounts);
        dispatch(updateStoredAccountPoints({ accountId, points: newPoints }));

        // Add to activity history
        const newEvent: LoyaltyEvent = {
          id: `earn-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          type: "EARN" as const,
          points: points,
          created_at: new Date().toISOString(),
          description: `Earned ${points} points for order ${orderId}`,
          order_id: orderId,
          location_id: locationId,
          loyalty_account_id: accountId,
          source: "DASHBOARD",
        };

        dispatch(addLoyaltyEvent(newEvent));

        console.log("Points earned successfully. New points:", newPoints);
        return newPoints;
      } catch (error: any) {
        console.error("Failed to earn points:", error);
        dispatch(fetchLoyaltyFailure(error.message || "Failed to earn points"));
        throw error;
      } finally {
        dispatch(setLoyaltyLoading(false));
      }
    },
    [
      loyalty.selectedAccountId,
      loyaltyAccount,
      isSquareConnected,
      loyalty.points,
      getSquareTokenData,
      dispatch,
      loadStoredAccounts,
      saveStoredAccounts,
    ]
  );

  // Redeem points for the current account
  const redeemPoints = useCallback(
    async (
      points: number,
      rewardId: string = "default-reward"
    ): Promise<number> => {
      const accountId = loyalty.selectedAccountId || loyaltyAccount?.id;

      console.log("Redeeming points:", {
        points,
        rewardId,
        accountId,
        currentPoints: loyalty.points,
      });

      if (!accountId || !isSquareConnected) {
        throw new Error(
          "Square connection and selected account required to redeem points"
        );
      }

      if (points > loyalty.points) {
        throw new Error("Insufficient points for redemption");
      }

      if (points <= 0) {
        throw new Error("Points must be greater than zero");
      }

      const tokenData = getSquareTokenData();
      if (!tokenData?.merchantId || !tokenData?.accessToken) {
        throw new Error("Square authentication required");
      }

      dispatch(setLoyaltyLoading(true));

      try {
        await squareService.redeemPoints(
          tokenData.merchantId,
          accountId,
          rewardId,
          points,
          tokenData.accessToken
        );

        // Refresh balance
        const updatedAccount = await squareService.getLoyaltyAccount(
          tokenData.merchantId,
          accountId,
          tokenData.accessToken
        );

        const newPoints = updatedAccount.balance || loyalty.points - points;
        dispatch(updatePoints(newPoints));

        // Update stored account
        const accounts = loadStoredAccounts();
        const updatedAccounts = accounts.map((acc) =>
          acc.id === accountId
            ? {
                ...acc,
                points: newPoints,
                last_activity: new Date().toISOString(),
              }
            : acc
        );
        saveStoredAccounts(updatedAccounts);
        dispatch(updateStoredAccountPoints({ accountId, points: newPoints }));

        // Add to activity history
        const newEvent: LoyaltyEvent = {
          id: `redeem-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          type: "REDEEM" as const,
          points: points,
          created_at: new Date().toISOString(),
          description: `Redeemed ${points} points for reward`,
          order_id: rewardId,
          loyalty_account_id: accountId,
          source: "DASHBOARD",
        };

        dispatch(addLoyaltyEvent(newEvent));

        console.log("Points redeemed successfully. New points:", newPoints);
        return newPoints;
      } catch (error: any) {
        console.error("Failed to redeem points:", error);
        dispatch(
          fetchLoyaltyFailure(error.message || "Failed to redeem points")
        );
        throw error;
      } finally {
        dispatch(setLoyaltyLoading(false));
      }
    },
    [
      loyalty.selectedAccountId,
      loyaltyAccount,
      isSquareConnected,
      loyalty.points,
      getSquareTokenData,
      dispatch,
      loadStoredAccounts,
      saveStoredAccounts,
    ]
  );

  // Refresh loyalty data for current account
  const refreshLoyaltyData = useCallback(async (): Promise<void> => {
    const accountId = loyalty.selectedAccountId || loyaltyAccount?.id;

    console.log("Refreshing loyalty data for account:", accountId);

    if (!accountId || !isSquareConnected) {
      console.log("No account or Square connection - loading fresh data");
      await loadLoyaltyData();
      return;
    }

    const tokenData = getSquareTokenData();
    if (!tokenData?.merchantId || !tokenData?.accessToken) {
      throw new Error("Square authentication required");
    }

    dispatch(setLoyaltyLoading(true));

    try {
      const [accountResponse, activitiesResponse] = await Promise.all([
        squareService.getLoyaltyAccount(
          tokenData.merchantId,
          accountId,
          tokenData.accessToken
        ),
        squareService.getLoyaltyActivities(
          tokenData.merchantId,
          accountId,
          tokenData.accessToken
        ),
      ]);

      const points = accountResponse.balance || 0;
      const activities = activitiesResponse.activities || [];

      // Update stored account
      const accounts = loadStoredAccounts();
      const updatedAccounts = accounts.map((acc) =>
        acc.id === accountId
          ? { ...acc, points: points, last_activity: new Date().toISOString() }
          : acc
      );
      saveStoredAccounts(updatedAccounts);
      dispatch(updateStoredAccountPoints({ accountId, points }));

      // Convert Square activities to our event format
      const loyaltyEvents: LoyaltyEvent[] = activities.map((activity: any) => ({
        id: activity.id,
        type:
          activity.type === "ACCUMULATE_POINTS"
            ? "EARN"
            : activity.type === "REDEEM_POINTS"
            ? "REDEEM"
            : "ADJUST",
        created_at: activity.created_at,
        points:
          activity.accumulate_points?.points ||
          activity.redeem_points?.points ||
          0,
        loyalty_account_id: activity.loyalty_account_id,
        source: "SQUARE",
        order_id:
          activity.accumulate_points?.order_id ||
          activity.redeem_points?.order_id,
        location_id: activity.location_id,
        description:
          activity.type === "ACCUMULATE_POINTS"
            ? `Earned ${activity.accumulate_points?.points} points`
            : `Redeemed ${activity.redeem_points?.points} points`,
      }));

      dispatch(
        fetchLoyaltySuccess({
          points: points,
          history: loyaltyEvents,
          selectedAccountId: accountId,
        })
      );

      console.log("Loyalty data refreshed successfully");
    } catch (error: any) {
      console.error("Failed to refresh loyalty data:", error);
      dispatch(
        fetchLoyaltyFailure(error.message || "Failed to refresh loyalty data")
      );
    } finally {
      dispatch(setLoyaltyLoading(false));
    }
  }, [
    loyalty.selectedAccountId,
    loyaltyAccount,
    isSquareConnected,
    dispatch,
    loadLoyaltyData,
    getSquareTokenData,
    loadStoredAccounts,
    saveStoredAccounts,
  ]);

  // Select a specific loyalty account
  const selectLoyaltyAccount = useCallback(
    async (accountId: string): Promise<void> => {
      console.log("Selecting loyalty account:", accountId);
      dispatch(setSelectedAccount(accountId));
      localStorage.setItem("selectedLoyaltyAccountId", accountId);
      await loadLoyaltyData(accountId);
    },
    [dispatch, loadLoyaltyData]
  );

  // Delete a loyalty account from localStorage
  const deleteStoredAccount = useCallback(
    (accountId: string): void => {
      const accounts = loadStoredAccounts();
      const updatedAccounts = accounts.filter((acc) => acc.id !== accountId);
      saveStoredAccounts(updatedAccounts);
      dispatch(deleteStoredAccount(accountId));

      // If deleted account was selected, clear selection
      if (loyalty.selectedAccountId === accountId) {
        dispatch(setSelectedAccount(null));
        localStorage.removeItem("selectedLoyaltyAccountId");
        dispatch(
          fetchLoyaltySuccess({
            points: 0,
            history: [],
            selectedAccountId: null,
          })
        );
      }
    },
    [
      loyalty.selectedAccountId,
      dispatch,
      loadStoredAccounts,
      saveStoredAccounts,
    ]
  );

  // Get account by ID
  const getAccountById = useCallback(
    (accountId: string): StoredLoyaltyAccount | undefined => {
      return storedAccounts.find((acc) => acc.id === accountId);
    },
    [storedAccounts]
  );

  // Check if user can perform loyalty operations
  const canPerformLoyaltyOperations = useCallback((): boolean => {
    const accountId = loyalty.selectedAccountId || loyaltyAccount?.id;
    const tokenData = getSquareTokenData();
    const canOperate =
      isSquareConnected &&
      !!accountId &&
      !!tokenData?.merchantId &&
      !!tokenData?.accessToken;
    console.log("Can perform loyalty operations:", canOperate);
    return canOperate;
  }, [
    isSquareConnected,
    loyalty.selectedAccountId,
    loyaltyAccount,
    getSquareTokenData,
  ]);

  // Clear errors
  const clearError = useCallback((): void => {
    dispatch(clearLoyaltyError());
  }, [dispatch]);

  return {
    // Loyalty state
    balance: loyalty.points,
    points: loyalty.points,
    history: loyalty.history,
    isLoading: loyalty.isLoading,
    error: loyalty.error,
    selectedAccountId: loyalty.selectedAccountId,

    // Account information
    loyaltyAccount,
    storedAccounts,

    // Capability checks
    canUseLoyalty: canPerformLoyaltyOperations(),
    isSquareConnected,

    // Core operations
    createLoyaltyAccount,
    searchLoyaltyAccounts,
    earnPoints,
    redeemPoints,
    loadLoyaltyData: useCallback(() => loadLoyaltyData(), [loadLoyaltyData]),
    refreshLoyaltyData,
    selectLoyaltyAccount,
    deleteStoredAccount,
    getAccountById,

    // Utility methods
    clearError,

    // Statistics
    getStats: useCallback(() => {
      const totalEarned = loyalty.history
        .filter((activity) => activity.type === "EARN")
        .reduce((sum, activity) => sum + (activity.points || 0), 0);

      const totalRedeemed = loyalty.history
        .filter((activity) => activity.type === "REDEEM")
        .reduce((sum, activity) => sum + (activity.points || 0), 0);

      const recentActivities = loyalty.history.slice(0, 10);

      return {
        totalEarned,
        totalRedeemed,
        netPoints: totalEarned - totalRedeemed,
        activityCount: loyalty.history.length,
        recentActivities,
      };
    }, [loyalty.history]),
  };
};

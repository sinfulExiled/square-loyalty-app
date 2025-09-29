"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSelector } from "react-redux";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { RootState } from "@/store";
import AppLayout from "@/components/Layout/AppLayout";
import GoogleLoginForm from "@/components/Auth/GoogleLoginForm";
import LoyaltyDashboard from "@/components/Dashboard/LoyaltyDashboard";
import SquareConnectionModal from "@/components/Auth/SquareConnectionModal";
import { useAuth } from "@/hooks/useAuth";
import { Typography, CircularProgress, Box } from "@mui/material";

// Separate component that uses useSearchParams
// app/page.tsx - HomeContent component
export default function HomeContent() {
  const isAuthenticated = useSelector(
    (state: RootState) => state.auth.isAuthenticated
  );
  const { data: session, status } = useSession();
  const searchParams = useSearchParams();
  const { getSquareTokenData, checkSquareConnection } = useAuth();

  const [showSquareModal, setShowSquareModal] = useState(false);
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);
  const [squareConnected, setSquareConnected] = useState(false);
  const [hasCheckedSquare, setHasCheckedSquare] = useState(false);

  // Check Square connection on component mount
  useEffect(() => {
    const checkSquare = async () => {
      // Get token data directly from storage
      const tokenData = getSquareTokenData();

      if (tokenData) {
        const isConnected = await checkSquareConnection();
        setSquareConnected(isConnected);
      } else {
        setSquareConnected(false);
      }

      setHasCheckedSquare(true);
    };

    if (isAuthenticated) {
      checkSquare();
    } else {
      setHasCheckedSquare(true);
    }
  }, [isAuthenticated, getSquareTokenData, checkSquareConnection]);

  // Handle Square OAuth callback
  useEffect(() => {
    const squareCallback = searchParams.get("square_callback");

    if (squareCallback === "success") {
      setShowSquareModal(true);
      setIsCheckingConnection(true);

      // Check connection after OAuth
      setTimeout(async () => {
        const isConnected = await checkSquareConnection();
        setSquareConnected(isConnected);
        setIsCheckingConnection(false);
      }, 2000);
    }
  }, [searchParams, checkSquareConnection]);

  const handleConnectSquare = async () => {
    try {
      setShowSquareModal(true);
      // await connectSquare();
    } catch (error) {
      console.error("❌ Failed to initiate Square connection:", error);
    }
  };

  const handleModalClose = () => {
    setShowSquareModal(false);
    setIsCheckingConnection(false);
  };

  // Show loading state
  if (status === "loading" || !hasCheckedSquare) {
    return (
      <AppLayout>
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          minHeight="400px"
          flexDirection="column"
        >
          <CircularProgress size={40} />
          <Typography variant="body1" sx={{ mt: 2 }}>
            Checking connections...
          </Typography>
        </Box>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      {isAuthenticated ? (
        <LoyaltyDashboard
          onConnectSquare={handleConnectSquare}
          squareConnected={squareConnected}
        />
      ) : (
        <GoogleLoginForm
          onConnectSquare={handleConnectSquare}
          squareConnected={squareConnected}
        />
      )}

      <SquareConnectionModal
        open={showSquareModal}
        onClose={handleModalClose}
        onSuccess={() => setSquareConnected(true)}
        userEmail={session?.user?.email || ""}
        isCheckingConnection={isCheckingConnection}
      />
    </AppLayout>
  );
}

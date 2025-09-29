import React, { useEffect, useState } from "react";
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  CircularProgress,
  Alert,
  Button,
  Container,
  Tabs,
  Tab,
  Stepper,
  Step,
  StepLabel,
  StepContent,
} from "@mui/material";
import {
  Star,
  TrendingUp,
  Gift,
  History,
  Zap,
  Award,
  Coins,
  Square,
  RefreshCw,
  Users,
  UserPlus,
  ArrowRight,
  CheckCircle,
} from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import PointsEarnForm from "./PointsEarnForm";
import PointsRedeemForm from "./PointsRedeemForm";
import ActivityHistory from "./ActivityHistory";
import { useLoyalty } from "@/hooks/useLoyalty";
import LoyaltyAccountCreate from "./LoyaltyAccountCreate";
import LoyaltyAccountList from "./LoyaltyAccountList";
import { StoredLoyaltyAccount } from "@/types";

// Client-only motion component
const ClientMotionDiv = ({ children, ...props }: any) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <div>{children}</div>;
  }

  return <motion.div {...props}>{children}</motion.div>;
};

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
    },
  },
};

interface LoyaltyDashboardProps {
  onConnectSquare: () => void;
  squareConnected: boolean;
}

const LoyaltyDashboard: React.FC<LoyaltyDashboardProps> = ({
  onConnectSquare,
  squareConnected,
}) => {
  const { user } = useAuth();
  const {
    points,
    history,
    isLoading,
    error,
    loadLoyaltyData,
    refreshLoyaltyData,
    selectLoyaltyAccount,
    selectedAccountId,
    getAccountById,
    storedAccounts,
    loyaltyAccount,
  } = useLoyalty();

  const [isMounted, setIsMounted] = useState(false);
  const [localError, setLocalError] = useState<string>("");
  const [refreshing, setRefreshing] = useState(false);
  const [selectedAccount, setSelectedAccount] =
    useState<StoredLoyaltyAccount | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [activeStep, setActiveStep] = useState(0);

  // Determine the current step in the setup process
  useEffect(() => {
    if (!squareConnected) {
      setActiveStep(0); // Connect Square
    } else if (storedAccounts.length === 0 && !loyaltyAccount) {
      setActiveStep(1); // Create first account
    } else {
      setActiveStep(2); // Ready to use
    }
  }, [squareConnected, storedAccounts.length, loyaltyAccount]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted && user?.id && squareConnected) {
      loadLoyaltyData();
    }
  }, [isMounted, user, squareConnected, loadLoyaltyData]);

  // Update selected account when selectedAccountId changes
  useEffect(() => {
    if (selectedAccountId && storedAccounts.length > 0) {
      const account = getAccountById(selectedAccountId);
      setSelectedAccount(account || null);
    } else {
      setSelectedAccount(null);
    }
  }, [selectedAccountId, storedAccounts, getAccountById]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setLocalError("");
    try {
      await refreshLoyaltyData();
    } catch (err: any) {
      setLocalError(err.message || "Failed to refresh data");
    } finally {
      setRefreshing(false);
    }
  };

  const handleAccountCreated = () => {
    setRefreshTrigger((prev) => prev + 1);
    setActiveTab(0); // Switch to dashboard
    loadLoyaltyData(); // Refresh data
  };

  const handleAccountSelect = async (account: StoredLoyaltyAccount) => {
    setSelectedAccount(account);
    await selectLoyaltyAccount(account.id);
    setActiveTab(0); // Switch back to dashboard
  };

  const handleClearSelectedAccount = () => {
    setSelectedAccount(null);
    selectLoyaltyAccount(null as any);
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  // Calculate stats
  const totalEarned = history
    .filter((activity) => activity.type === "EARN")
    .reduce((sum, activity) => sum + (activity.points || 0), 0);

  const totalRedeemed = history
    .filter((activity) => activity.type === "REDEEM")
    .reduce((sum, activity) => sum + (activity.points || 0), 0);

  const recentActivities = history.slice(0, 5);

  if (!isMounted) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="400px"
      >
        <CircularProgress size={60} />
      </Box>
    );
  }

  if (isLoading && !refreshing && selectedAccountId) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="400px"
        flexDirection="column"
      >
        <CircularProgress size={60} sx={{ mb: 2 }} />
        <Typography variant="h6" color="text.secondary">
          Loading your rewards...
        </Typography>
      </Box>
    );
  }

  // Show setup guide if not fully set up
  if (activeStep < 2) {
    return (
      <Container maxWidth="md">
        <ClientMotionDiv
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Card
            sx={{
              p: 4,
              mt: 4,
              background:
                "linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, rgba(139, 92, 246, 0.05) 100%)",
              border: "1px solid rgba(59, 130, 246, 0.1)",
            }}
          >
            <CardContent>
              <Typography
                variant="h4"
                component="h1"
                gutterBottom
                fontWeight="bold"
                textAlign="center"
                color="primary.main"
              >
                Set Up Loyalty Program
              </Typography>
              <Typography
                variant="body1"
                color="text.secondary"
                textAlign="center"
                sx={{ mb: 4, maxWidth: 600, mx: "auto" }}
              >
                Follow these steps to set up your loyalty program and start
                rewarding customers
              </Typography>

              <Stepper
                activeStep={activeStep}
                orientation="vertical"
                sx={{ mb: 4 }}
              >
                {/* Step 1: Connect Square */}
                <Step>
                  <StepLabel
                    StepIconComponent={() => (
                      <Box
                        sx={{
                          width: 32,
                          height: 32,
                          borderRadius: "50%",
                          bgcolor:
                            activeStep >= 0 ? "primary.main" : "grey.300",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "white",
                        }}
                      >
                        {activeStep > 0 ? <CheckCircle size={20} /> : 1}
                      </Box>
                    )}
                  >
                    <Typography variant="h6" fontWeight="bold">
                      Connect Square Account
                    </Typography>
                  </StepLabel>
                  <StepContent>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mb: 2 }}
                    >
                      Connect your Square account to enable loyalty rewards and
                      manage customer points.
                    </Typography>
                    {!squareConnected ? (
                      <Button
                        variant="contained"
                        onClick={onConnectSquare}
                        startIcon={<Square size={20} />}
                        sx={{ mt: 1 }}
                      >
                        Connect Square
                      </Button>
                    ) : (
                      <Box display="flex" alignItems="center" sx={{ mt: 1 }}>
                        <CheckCircle size={20} color="#10b981" />
                        <Typography
                          variant="body2"
                          color="success.main"
                          sx={{ ml: 1 }}
                        >
                          Square account connected successfully
                        </Typography>
                      </Box>
                    )}
                  </StepContent>
                </Step>

                <Step>
                  <StepLabel
                    StepIconComponent={() => (
                      <Box
                        sx={{
                          width: 32,
                          height: 32,
                          borderRadius: "50%",
                          bgcolor:
                            activeStep >= 1 ? "primary.main" : "grey.300",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "white",
                        }}
                      >
                        {activeStep > 1 ? <CheckCircle size={20} /> : 2}
                      </Box>
                    )}
                  >
                    <Typography variant="h6" fontWeight="bold">
                      Create Your First Loyalty Account
                    </Typography>
                  </StepLabel>
                  <StepContent>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mb: 2 }}
                    >
                      Create a loyalty account to start tracking points and
                      rewards for your customers.
                    </Typography>
                    {squareConnected && (
                      <Box sx={{ mt: 2 }}>
                        <LoyaltyAccountCreate
                          onAccountCreated={handleAccountCreated}
                        />
                      </Box>
                    )}
                  </StepContent>
                </Step>

                {/* Step 3: Ready to Use */}
                <Step>
                  <StepLabel
                    StepIconComponent={() => (
                      <Box
                        sx={{
                          width: 32,
                          height: 32,
                          borderRadius: "50%",
                          bgcolor:
                            activeStep >= 2 ? "primary.main" : "grey.300",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "white",
                        }}
                      >
                        3
                      </Box>
                    )}
                  >
                    <Typography variant="h6" fontWeight="bold">
                      Start Managing Loyalty
                    </Typography>
                  </StepLabel>
                  <StepContent>
                    <Typography variant="body2" color="text.secondary">
                      You're all set! Start earning and redeeming points, and
                      manage your loyalty accounts.
                    </Typography>
                  </StepContent>
                </Step>
              </Stepper>

              {/* Quick Stats Preview */}
              {squareConnected && (
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
                    gap: 2,
                    mt: 4,
                    p: 3,
                    bgcolor: "background.paper",
                    borderRadius: 2,
                    border: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Box textAlign="center">
                    <Zap size={32} color="#10b981" />
                    <Typography variant="h6" sx={{ mt: 1 }}>
                      Earn Points
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Customers earn points for purchases
                    </Typography>
                  </Box>

                  <Box textAlign="center">
                    <Gift size={32} color="#f59e0b" />
                    <Typography variant="h6" sx={{ mt: 1 }}>
                      Redeem Rewards
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Points can be redeemed for rewards
                    </Typography>
                  </Box>

                  <Box textAlign="center">
                    <TrendingUp size={32} color="#3b82f6" />
                    <Typography variant="h6" sx={{ mt: 1 }}>
                      Track Activity
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Full transaction history
                    </Typography>
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        </ClientMotionDiv>
      </Container>
    );
  }

  if (error || localError) {
    return (
      <Container maxWidth="md">
        <Alert
          severity="error"
          sx={{
            mb: 3,
            borderRadius: 3,
          }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              Retry
            </Button>
          }
        >
          <Typography variant="h6" gutterBottom>
            Unable to load loyalty data
          </Typography>
          <Typography variant="body2">{error || localError}</Typography>
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      {/* Success alert when Square is connected */}
      {squareConnected && activeStep === 2 && (
        <ClientMotionDiv
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Alert
            severity="success"
            sx={{ mb: 3, borderRadius: 3 }}
            action={
              <Button color="inherit" size="small" onClick={handleRefresh}>
                Refresh Data
              </Button>
            }
          >
            <Typography variant="h6">Loyalty Program Ready!</Typography>
            <Typography variant="body2">
              Your loyalty program is set up and ready to use. You can now
              manage loyalty accounts and points.
            </Typography>
          </Alert>
        </ClientMotionDiv>
      )}

      {/* Navigation Tabs */}
      <Card sx={{ mb: 3, borderRadius: 3 }}>
        <Tabs value={activeTab} onChange={handleTabChange} sx={{ px: 2 }}>
          <Tab
            icon={<Star size={20} />}
            label="Dashboard"
            iconPosition="start"
          />
          <Tab
            icon={<Users size={20} />}
            label={`Loyalty Accounts (${storedAccounts.length})`}
            iconPosition="start"
          />
        </Tabs>
      </Card>

      {/* Dashboard Tab */}
      {activeTab === 0 && (
        <ClientMotionDiv
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Header with Account Management */}
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            mb={3}
            flexWrap="wrap"
            gap={2}
          >
            <Box display="flex" alignItems="center" flexWrap="wrap" gap={2}>
              <Typography variant="h4" component="h1" fontWeight="bold">
                Loyalty Dashboard
              </Typography>
              {selectedAccount && (
                <Chip
                  label={`Managing: ${selectedAccount.phone_number}`}
                  size="small"
                  color="primary"
                  onDelete={handleClearSelectedAccount}
                />
              )}
            </Box>
            <Box display="flex" gap={2} flexWrap="wrap">
              <LoyaltyAccountCreate onAccountCreated={handleAccountCreated} />
              <Button
                startIcon={
                  <RefreshCw
                    size={16}
                    className={refreshing ? "animate-spin" : ""}
                  />
                }
                onClick={handleRefresh}
                disabled={refreshing}
                variant="outlined"
                size="small"
              >
                {refreshing ? "Refreshing..." : "Refresh"}
              </Button>
            </Box>
          </Box>

          {/* Main Points Card */}
          <ClientMotionDiv variants={itemVariants}>
            <Card
              sx={{
                mb: 4,
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                borderRadius: 4,
                boxShadow: "0 20px 40px rgba(102, 126, 234, 0.3)",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <CardContent
                sx={{ p: 4, textAlign: "center", position: "relative" }}
              >
                <ClientMotionDiv
                  animate={{
                    rotate: [0, 5, -5, 0],
                    scale: [1, 1.05, 1],
                  }}
                  transition={{ duration: 3, repeat: Infinity }}
                >
                  <Star size={64} color="#FFD700" />
                </ClientMotionDiv>

                <Typography
                  variant="h2"
                  component="div"
                  gutterBottom
                  fontWeight="bold"
                  sx={{ fontSize: { xs: "2.5rem", md: "3.5rem" } }}
                >
                  {points.toLocaleString()} Points
                </Typography>

                <Typography variant="h6" sx={{ opacity: 0.9, mb: 2 }}>
                  Current Loyalty Balance
                </Typography>

                <Box
                  display="flex"
                  justifyContent="center"
                  gap={2}
                  flexWrap="wrap"
                >
                  <Chip
                    icon={<Square size={16} />}
                    label="Square Connected"
                    sx={{
                      background: "rgba(255, 255, 255, 0.2)",
                      color: "white",
                      fontWeight: "bold",
                    }}
                  />
                  <Chip
                    icon={<Zap size={16} />}
                    label={`${totalEarned.toLocaleString()} Earned`}
                    sx={{
                      background: "rgba(34, 197, 94, 0.3)",
                      color: "white",
                      fontWeight: "bold",
                    }}
                  />
                  {selectedAccount && (
                    <Chip
                      icon={<UserPlus size={16} />}
                      label={selectedAccount.phone_number}
                      sx={{
                        background: "rgba(59, 130, 246, 0.3)",
                        color: "white",
                        fontWeight: "bold",
                      }}
                    />
                  )}
                </Box>
              </CardContent>
            </Card>
          </ClientMotionDiv>

          {/* Quick Stats */}
          <ClientMotionDiv variants={itemVariants}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
                gap: 3,
                mb: 4,
              }}
            >
              {/* Earned Points Card */}
              <Card sx={{ borderRadius: 3, height: "100%" }}>
                <CardContent sx={{ p: 3, textAlign: "center" }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      mb: 2,
                    }}
                  >
                    <TrendingUp size={32} color="#10b981" />
                  </Box>
                  <Typography
                    variant="h4"
                    component="div"
                    fontWeight="bold"
                    color="#10b981"
                  >
                    {totalEarned.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Points Earned
                  </Typography>
                </CardContent>
              </Card>

              {/* Redeemed Points Card */}
              <Card sx={{ borderRadius: 3, height: "100%" }}>
                <CardContent sx={{ p: 3, textAlign: "center" }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      mb: 2,
                    }}
                  >
                    <Gift size={32} color="#f59e0b" />
                  </Box>
                  <Typography
                    variant="h4"
                    component="div"
                    fontWeight="bold"
                    color="#f59e0b"
                  >
                    {totalRedeemed.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Points Redeemed
                  </Typography>
                </CardContent>
              </Card>

              {/* Activities Card */}
              <Card sx={{ borderRadius: 3, height: "100%" }}>
                <CardContent sx={{ p: 3, textAlign: "center" }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      mb: 2,
                    }}
                  >
                    <History size={32} color="#3b82f6" />
                  </Box>
                  <Typography
                    variant="h4"
                    component="div"
                    fontWeight="bold"
                    color="#3b82f6"
                  >
                    {history.length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Activities
                  </Typography>
                </CardContent>
              </Card>
            </Box>
          </ClientMotionDiv>

          {/* Actions Grid */}
          <ClientMotionDiv variants={itemVariants}>
            <Typography
              variant="h5"
              component="h2"
              gutterBottom
              fontWeight="bold"
              sx={{ mb: 3 }}
            >
              Quick Actions
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" },
                gap: 4,
                mb: 4,
              }}
            >
              <PointsEarnForm />
              <PointsRedeemForm currentBalance={points} />
            </Box>
          </ClientMotionDiv>

          {/* Activity History */}
          <ClientMotionDiv variants={itemVariants}>
            <ActivityHistory activities={history} />
          </ClientMotionDiv>
        </ClientMotionDiv>
      )}

      {/* Loyalty Accounts Tab */}
      {activeTab === 1 && (
        <ClientMotionDiv
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            mb={3}
            flexWrap="wrap"
            gap={2}
          >
            <Typography variant="h4" component="h1" fontWeight="bold">
              Loyalty Accounts ({storedAccounts.length})
            </Typography>
            <LoyaltyAccountCreate onAccountCreated={handleAccountCreated} />
          </Box>

          <LoyaltyAccountList
            onAccountSelect={handleAccountSelect}
            refreshTrigger={refreshTrigger}
            selectedAccountId={selectedAccountId}
          />
        </ClientMotionDiv>
      )}
    </Container>
  );
};

export default LoyaltyDashboard;

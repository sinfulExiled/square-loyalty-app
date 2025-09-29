// components/LoyaltyAccountCreate.tsx
"use client";

import React, { useState } from "react";
import {
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  CircularProgress,
} from "@mui/material";
import { Plus, UserPlus, Phone, X } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useLoyalty } from "@/hooks/useLoyalty"; // Fixed import path

interface LoyaltyAccountCreateProps {
  onAccountCreated: () => void;
}

interface CreateAccountFormData {
  phoneNumber: string;
  customerName?: string;
  email?: string;
}

export const LoyaltyAccountCreate: React.FC<LoyaltyAccountCreateProps> = ({
  onAccountCreated,
}) => {
  const { user, getSquareTokenData, isSquareConnected } = useAuth();
  const [open, setOpen] = useState(false);
  const { createLoyaltyAccount } = useLoyalty(); 
  const [formData, setFormData] = useState<CreateAccountFormData>({
    phoneNumber: "",
    customerName: "",
    email: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

  const handleInputChange =
    (field: keyof CreateAccountFormData) =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setFormData((prev) => ({
        ...prev,
        [field]: event.target.value,
      }));
      // Clear errors when user starts typing
      if (error) setError("");
    };

  const validateForm = (): boolean => {
    if (!formData.phoneNumber.trim()) {
      setError("Phone number is required");
      return false;
    }

    // Basic E.164 format validation
    const e164Regex = /^\+[1-9]\d{1,14}$/;
    if (!e164Regex.test(formData.phoneNumber)) {
      setError("Phone number must be in E.164 format (e.g., +14155551234)");
      return false;
    }

    return true;
  };

  const handleCreateAccount = async () => {
    if (!validateForm()) return;

    if (!isSquareConnected) {
      setError('Square connection required');
      return;
    }

    const tokenData = getSquareTokenData();
    if (!tokenData?.merchantId || !tokenData?.accessToken) {
      setError('Square authentication data not found. Please reconnect your Square account.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const account = await createLoyaltyAccount(
        formData.phoneNumber,
        formData.customerName,
        formData.email
      );

      setSuccess(`Loyalty account created successfully! Account ID: ${account.id}`);
      
      // Reset form and close dialog after success
      setTimeout(() => {
        setOpen(false);
        setFormData({ phoneNumber: '', customerName: '', email: '' });
        setSuccess('');
        onAccountCreated();
      }, 1500);

    } catch (err: any) {
      console.error('Failed to create loyalty account:', err);
      
      // Handle specific error cases
      if (err.message.includes('already exists')) {
        setError('A loyalty account already exists for this phone number.');
      } else if (err.message.includes('INVALID_PHONE_NUMBER')) {
        setError('Invalid phone number format. Please use E.164 format (e.g., +14155551234) and ensure the country is supported.');
      } else if (err.message.includes('unauthorized') || err.message.includes('401')) {
        setError('Square authentication failed. The access token may have expired. Please reconnect your account.');
      } else {
        setError(err.message || 'Failed to create loyalty account. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setOpen(false);
      setFormData({ phoneNumber: "", customerName: "", email: "" });
      setError("");
      setSuccess("");
    }
  };

  return (
    <>
      <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
        <Button
          variant="contained"
          startIcon={<Plus size={20} />}
          onClick={() => setOpen(true)}
          sx={{
            background: "linear-gradient(45deg, #3b82f6, #1d4ed8)",
            borderRadius: 3,
            px: 3,
            py: 1,
            fontWeight: "bold",
          }}
        >
          Create Loyalty Account
        </Button>
      </motion.div>

      <Dialog
        open={open}
        onClose={handleClose}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 4 },
        }}
      >
        <DialogTitle>
          <Box
            display="flex"
            alignItems="center"
            justifyContent="space-between"
          >
            <Box display="flex" alignItems="center">
              <UserPlus size={24} style={{ marginRight: 12 }} />
              <Typography variant="h6" fontWeight="bold">
                Create Loyalty Account
              </Typography>
            </Box>
            <IconButton onClick={handleClose} disabled={loading} size="small">
              <X size={20} />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Create a new loyalty account for a customer. The customer will be
            able to earn and redeem points in your Square loyalty program.
          </Typography>

          <Box mb={3}>
            <TextField
              fullWidth
              label="Phone Number"
              value={formData.phoneNumber}
              onChange={handleInputChange("phoneNumber")}
              placeholder="+14155551234"
              helperText="Enter phone number in E.164 format (e.g., +14155551234)"
              disabled={loading}
              InputProps={{
                startAdornment: (
                  <Phone size={20} style={{ marginRight: 8, color: "#666" }} />
                ),
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                },
              }}
            />
          </Box>

          <Box mb={3}>
            <TextField
              fullWidth
              label="Customer Name (Optional)"
              value={formData.customerName}
              onChange={handleInputChange("customerName")}
              placeholder="John Doe"
              disabled={loading}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                },
              }}
            />
          </Box>

          <Box mb={3}>
            <TextField
              fullWidth
              label="Email Address (Optional)"
              type="email"
              value={formData.email}
              onChange={handleInputChange("email")}
              placeholder="customer@example.com"
              disabled={loading}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                },
              }}
            />
          </Box>

          {error && (
            <Alert
              severity="error"
              sx={{
                mb: 2,
                borderRadius: 2,
                "& .MuiAlert-message": { width: "100%" },
              }}
            >
              <Typography variant="body2">{error}</Typography>
            </Alert>
          )}

          {success && (
            <Alert
              severity="success"
              sx={{
                mb: 2,
                borderRadius: 2,
              }}
            >
              <Typography variant="body2">{success}</Typography>
            </Alert>
          )}

          {!isSquareConnected && (
            <Alert
              severity="warning"
              sx={{
                mb: 2,
                borderRadius: 2,
              }}
            >
              <Typography variant="body2">
                Square account is not connected. Please connect your Square
                account first.
              </Typography>
            </Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            onClick={handleClose}
            disabled={loading}
            variant="outlined"
            sx={{ borderRadius: 2 }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreateAccount}
            variant="contained"
            disabled={loading || !isSquareConnected}
            startIcon={
              loading ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <UserPlus size={20} />
              )
            }
            sx={{
              borderRadius: 2,
              px: 3,
              background: "linear-gradient(45deg, #10b981, #059669)",
              "&:hover": {
                background: "linear-gradient(45deg, #059669, #047857)",
              },
            }}
          >
            {loading ? "Creating..." : "Create Account"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default LoyaltyAccountCreate;
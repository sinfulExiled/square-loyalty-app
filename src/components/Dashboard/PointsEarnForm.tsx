"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import {
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
} from "@mui/material";
import { TrendingUp, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useLoyalty } from "@/hooks/useLoyalty";

interface EarnFormData {
  orderId: string;
  points: number;
}

const PointsEarnForm: React.FC = () => {
  const { user } = useAuth();
  const { earnPoints, isLoading, error } = useLoyalty();
  const [formError, setFormError] = useState<string>("");

  const { register, handleSubmit, reset } = useForm<EarnFormData>({
    defaultValues: { points: 10 },
  });

  const onSubmit = async (data: EarnFormData) => {
    if (!user?.id) return;

    setFormError("");

    if (!data.orderId) {
      setFormError("Order ID is required");
      return;
    }

    if (data.points < 1) {
      setFormError("Points must be at least 1");
      return;
    }

    try {
      await earnPoints(user.id, data.orderId, data.points);
      reset();
    } catch (error: any) {
      setFormError(error.message);
    }
  };

  return (
    <Card sx={{ borderRadius: 4, boxShadow: "0 8px 32px rgba(0,0,0,0.1)" }}>
      <CardContent sx={{ p: 4 }}>
        <Box display="flex" alignItems="center" mb={3}>
          <motion.div whileHover={{ scale: 1.1 }}>
            <TrendingUp size={32} color="#10b981" />
          </motion.div>
          <Typography
            variant="h5"
            component="h2"
            sx={{ ml: 2, fontWeight: "bold" }}
          >
            Earn Points
          </Typography>
        </Box>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Box mb={3}>
            <TextField
              fullWidth
              label="Order ID"
              variant="outlined"
              {...register("orderId")}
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
              label="Points to Earn"
              type="number"
              variant="outlined"
              {...register("points", { valueAsNumber: true })}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                },
              }}
            />
          </Box>

          {(error || formError) && (
            <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
              {error || formError}
            </Alert>
          )}

          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button
              fullWidth
              type="submit"
              variant="contained"
              size="large"
              disabled={isLoading}
              startIcon={<Sparkles size={20} />}
              sx={{
                py: 1.5,
                borderRadius: 2,
                fontSize: "1rem",
                fontWeight: "bold",
                background: "linear-gradient(45deg, #10b981, #059669)",
                boxShadow: "0 4px 15px rgba(16, 185, 129, 0.4)",
              }}
            >
              {isLoading ? "Processing..." : "Earn Points"}
            </Button>
          </motion.div>
        </form>
      </CardContent>
    </Card>
  );
};

export default PointsEarnForm;

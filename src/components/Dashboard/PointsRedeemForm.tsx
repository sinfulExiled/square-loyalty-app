import React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  Slider,
} from "@mui/material";
import { Gift, Coins } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { zodResolver } from "@hookform/resolvers/zod/dist/zod.js";
import { useLoyalty } from "@/hooks/useLoyalty";

interface PointsRedeemFormProps {
  currentBalance: number;
}

const redeemSchema = z.object({
  points: z
    .number()
    .min(1, "Points must be at least 1")
    .max(1000, "Cannot redeem more than 1000 points at once"),
});

type RedeemFormData = z.infer<typeof redeemSchema>;

const PointsRedeemForm: React.FC<PointsRedeemFormProps> = ({
  currentBalance,
}) => {
  const { user } = useAuth();
  const { redeemPoints, isLoading, error } = useLoyalty();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<RedeemFormData>({
    resolver: zodResolver(redeemSchema),
    defaultValues: { points: 10 },
  });

  const pointsValue = watch("points");

  const onSubmit = async (data: RedeemFormData) => {
    if (!user) return;

    if (data.points > currentBalance) {
      alert("Cannot redeem more points than your current balance");
      return;
    }

    try {
      await redeemPoints(user.loyaltyAccountId, data.points);
    } catch (error) {
      // Error handled by loyalty hook
    }
  };

  const handleSliderChange = (event: Event, newValue: number | number[]) => {
    setValue("points", newValue as number);
  };

  return (
    <Card sx={{ borderRadius: 4, boxShadow: "0 8px 32px rgba(0,0,0,0.1)" }}>
      <CardContent sx={{ p: 4 }}>
        <Box display="flex" alignItems="center" mb={3}>
          <motion.div whileHover={{ scale: 1.1 }}>
            <Gift size={32} color="#f59e0b" />
          </motion.div>
          <Typography
            variant="h5"
            component="h2"
            sx={{ ml: 2, fontWeight: "bold" }}
          >
            Redeem Points
          </Typography>
        </Box>

        <Box mb={3} p={2} sx={{ background: "#fffbeb", borderRadius: 2 }}>
          <Typography variant="body2" color="warning.main" fontWeight="bold">
            Available Balance: {currentBalance} points
          </Typography>
        </Box>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Box mb={3}>
            <Typography gutterBottom>
              Points to Redeem: {pointsValue}
            </Typography>
            <Slider
              value={pointsValue}
              onChange={handleSliderChange}
              min={1}
              max={Math.min(currentBalance, 1000)}
              valueLabelDisplay="auto"
              sx={{ color: "#f59e0b" }}
            />
            <TextField
              fullWidth
              type="number"
              variant="outlined"
              error={!!errors.points}
              helperText={errors.points?.message}
              {...register("points", { valueAsNumber: true })}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  mt: 1,
                },
              }}
            />
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
              {error}
            </Alert>
          )}

          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button
              fullWidth
              type="submit"
              variant="contained"
              size="large"
              disabled={isLoading || currentBalance === 0}
              startIcon={<Coins size={20} />}
              sx={{
                py: 1.5,
                borderRadius: 2,
                fontSize: "1rem",
                fontWeight: "bold",
                background: "linear-gradient(45deg, #f59e0b, #d97706)",
                boxShadow: "0 4px 15px rgba(245, 158, 11, 0.4)",
              }}
            >
              {isLoading
                ? "Processing..."
                : currentBalance === 0
                ? "No Points Available"
                : "Redeem Points"}
            </Button>
          </motion.div>
        </form>
      </CardContent>
    </Card>
  );
};

export default PointsRedeemForm;

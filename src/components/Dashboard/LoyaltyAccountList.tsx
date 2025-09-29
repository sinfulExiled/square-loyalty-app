// components/LoyaltyAccountList.tsx
'use client';

import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Grid,
  Chip,
  Avatar,
  IconButton,
  Alert,
} from '@mui/material';
import { User, Phone, Coins, ArrowRight, RefreshCw, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';

interface LoyaltyAccount {
  id: string;
  phone_number: string;
  created_at: string;
  merchant_id: string;
  points: number;
  last_activity?: string;
}

interface LoyaltyAccountListProps {
  onAccountSelect: (account: LoyaltyAccount) => void;
  refreshTrigger: number;
}

const LoyaltyAccountList: React.FC<LoyaltyAccountListProps> = ({ onAccountSelect, refreshTrigger }) => {
  const [accounts, setAccounts] = useState<LoyaltyAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const loadAccounts = () => {
    try {
      const storedAccounts = localStorage.getItem('loyaltyAccounts');
      if (storedAccounts) {
        setAccounts(JSON.parse(storedAccounts));
      }
    } catch (err) {
      setError('Failed to load loyalty accounts');
    }
  };

  useEffect(() => {
    loadAccounts();
  }, [refreshTrigger]);

  const handleDeleteAccount = (accountId: string) => {
    const updatedAccounts = accounts.filter(acc => acc.id !== accountId);
    setAccounts(updatedAccounts);
    localStorage.setItem('loyaltyAccounts', JSON.stringify(updatedAccounts));
  };

  const handleRefresh = () => {
    setLoading(true);
    loadAccounts();
    setTimeout(() => setLoading(false), 500);
  };

  if (accounts.length === 0) {
    return (
      <Card sx={{ borderRadius: 4, textAlign: 'center', p: 4 }}>
        <CardContent>
          <User size={64} color="#ccc" style={{ margin: '0 auto 20px' }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No Loyalty Accounts
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Create your first loyalty account to start managing customer rewards
          </Typography>
        </CardContent>
      </Card>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h5" fontWeight="bold">
          Loyalty Accounts ({accounts.length})
        </Typography>
        <Button
          startIcon={<RefreshCw size={16} className={loading ? 'animate-spin' : ''} />}
          onClick={handleRefresh}
          disabled={loading}
          variant="outlined"
          size="small"
        >
          Refresh
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {accounts.map((account, index) => (
          <Grid item xs={12} md={6} key={account.id}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card 
                sx={{ 
                  borderRadius: 3,
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 8px 25px rgba(0,0,0,0.15)',
                  }
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                    <Box display="flex" alignItems="center">
                      <Avatar sx={{ bgcolor: '#3b82f6', mr: 2 }}>
                        <User size={20} />
                      </Avatar>
                      <Box>
                        <Typography variant="h6" fontWeight="bold">
                          {account.phone_number}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          ID: {account.id.slice(-8)}
                        </Typography>
                      </Box>
                    </Box>
                    <IconButton 
                      size="small" 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteAccount(account.id);
                      }}
                      color="error"
                    >
                      <Trash2 size={16} />
                    </IconButton>
                  </Box>

                  <Box display="flex" alignItems="center" mb={2}>
                    <Phone size={16} style={{ marginRight: 8, color: '#666' }} />
                    <Typography variant="body2">
                      {account.phone_number}
                    </Typography>
                  </Box>

                  <Box display="flex" alignItems="center" mb={3}>
                    <Coins size={16} style={{ marginRight: 8, color: '#f59e0b' }} />
                    <Typography variant="h6" color="#f59e0b" fontWeight="bold">
                      {account.points} points
                    </Typography>
                  </Box>

                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Chip 
                      label="Active" 
                      size="small" 
                      color="success" 
                      variant="outlined" 
                    />
                    <Button
                      endIcon={<ArrowRight size={16} />}
                      onClick={() => onAccountSelect(account)}
                      variant="contained"
                      size="small"
                    >
                      Manage
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default LoyaltyAccountList;
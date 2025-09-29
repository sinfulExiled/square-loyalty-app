'use client';

import React, { useEffect, useState } from 'react';
import { 
  Box, 
  Button, 
  Paper, 
  Typography, 
  Alert,
  CircularProgress,
  Avatar,
  Card,
  CardContent,
  Chip
} from '@mui/material';
import { LogIn, Star, LogOut, Square, CheckCircle, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { useSession } from 'next-auth/react';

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

interface GoogleLoginFormProps {
  onConnectSquare: () => void;
  squareConnected: boolean;
}

const GoogleLoginForm: React.FC<GoogleLoginFormProps> = ({ 
  onConnectSquare, 
  squareConnected 
}) => {
  const { loginWithGoogle, logout, isLoading, error, user } = useAuth();
  const { data: session, status } = useSession();
  const [isMounted, setIsMounted] = useState(false);
  const [localError, setLocalError] = useState<string>('');

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted && session?.user && !user) {
      
    }
  }, [isMounted, session, user]);

  const handleGoogleLogin = async () => {
    setLocalError('');
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setLocalError(err.message || 'Failed to sign in with Google');
    }
  };

  const handleLogout = async () => {
    setLocalError('');
    try {
      await logout();
    } catch (err: any) {
      setLocalError(err.message || 'Failed to sign out');
    }
  };

  if (!isMounted || status === 'loading') {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress size={60} />
      </Box>
    );
  }

  if (session || user) {
    const displayUser = session?.user || user;
    
    return (
      <ClientMotionDiv
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <Paper 
          elevation={24}
          sx={{ 
            p: 6, 
            maxWidth: 500, 
            mx: 'auto', 
            mt: 8,
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(10px)',
            borderRadius: 4,
            border: '1px solid rgba(255, 255, 255, 0.2)'
          }}
        >
          <Box textAlign="center" mb={4}>
            <ClientMotionDiv
              animate={{ 
                rotate: [0, 10, -10, 0],
                scale: [1, 1.1, 1]
              }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Star size={64} color="#3b82f6" />
            </ClientMotionDiv>
            
            <Avatar 
              src={displayUser?.image || ''} 
              sx={{ 
                width: 80, 
                height: 80, 
                mx: 'auto', 
                mb: 2,
                border: '3px solid #3b82f6',
                bgcolor: displayUser?.image ? 'transparent' : '#3b82f6'
              }}
            >
              {!displayUser?.image && (
                <Typography variant="h4" sx={{ color: 'white' }}>
                  {displayUser?.name?.charAt(0) || 'U'}
                </Typography>
              )}
            </Avatar>
            
            <Typography variant="h5" component="h1" gutterBottom fontWeight="bold" color="primary.main">
              Welcome back!
            </Typography>
            <Typography variant="body1" color="text.secondary" gutterBottom>
              {displayUser?.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {displayUser?.email}
            </Typography>

            {squareConnected && (
              <Chip 
                icon={<CheckCircle size={16} />}
                label="Square Connected"
                color="success"
                variant="outlined"
                sx={{ mt: 2 }}
              />
            )}
          </Box>

          {/* Square Connection Card */}
          {!squareConnected && (
            <Card 
              sx={{ 
                mb: 3, 
                border: '2px dashed #3b82f6',
                background: 'rgba(59, 130, 246, 0.05)',
                transition: 'all 0.3s ease',
                '&:hover': {
                  borderColor: '#2563eb',
                  background: 'rgba(59, 130, 246, 0.1)',
                  transform: 'translateY(-2px)'
                }
              }}
            >
              <CardContent sx={{ textAlign: 'center', p: 3 }}>
                <Square size={48} color="#3b82f6" />
                <Typography variant="h6" gutterBottom sx={{ mt: 1 }}>
                  Connect Square Account
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Connect your Square account to enable loyalty rewards and start earning points.
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<Zap size={20} />}
                  onClick={onConnectSquare}
                  sx={{
                    background: 'linear-gradient(45deg, #3b82f6, #1d4ed8)',
                    '&:hover': {
                      background: 'linear-gradient(45deg, #2563eb, #1e40af)',
                    }
                  }}
                >
                  Connect Square
                </Button>
              </CardContent>
            </Card>
          )}

          {(error || localError) && (
            <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
              {error || localError}
            </Alert>
          )}

          <ClientMotionDiv whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button
              fullWidth
              onClick={handleLogout}
              variant="outlined"
              size="large"
              disabled={isLoading}
              startIcon={<LogOut size={20} />}
              sx={{
                py: 1.5,
                borderRadius: 2,
                fontSize: '1rem',
                fontWeight: 'bold',
                borderColor: '#ef4444',
                color: '#ef4444',
                '&:hover': {
                  borderColor: '#dc2626',
                  backgroundColor: 'rgba(239, 68, 68, 0.04)'
                },
                '&:disabled': {
                  opacity: 0.6
                }
              }}
            >
              {isLoading ? 'Signing Out...' : 'Sign Out'}
            </Button>
          </ClientMotionDiv>
        </Paper>
      </ClientMotionDiv>
    );
  }

  return (
    <ClientMotionDiv
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
    >
      <Paper 
        elevation={24}
        sx={{ 
          p: 6, 
          maxWidth: 400, 
          mx: 'auto', 
          mt: 8,
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          borderRadius: 4,
          border: '1px solid rgba(255, 255, 255, 0.2)'
        }}
      >
        <Box textAlign="center" mb={4}>
          <ClientMotionDiv
            animate={{ 
              rotate: [0, 10, -10, 0],
              scale: [1, 1.1, 1]
            }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Star size={64} color="#3b82f6" />
          </ClientMotionDiv>
          
          <Typography variant="h4" component="h1" gutterBottom fontWeight="bold" color="primary.main">
            Welcome to QLub
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Sign in to access your loyalty rewards
          </Typography>
        </Box>

        {(error || localError) && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
            {error || localError}
          </Alert>
        )}

        <ClientMotionDiv whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <Button
            fullWidth
            onClick={handleGoogleLogin}
            variant="contained"
            size="large"
            disabled={isLoading}
            startIcon={isLoading ? <CircularProgress size={20} /> : <LogIn size={20} />}
            sx={{
              py: 1.5,
              borderRadius: 2,
              fontSize: '1.1rem',
              fontWeight: 'bold',
              background: 'linear-gradient(45deg, #4285f4, #34a853)',
              boxShadow: '0 4px 15px rgba(66, 133, 244, 0.4)',
              '&:hover': {
                background: 'linear-gradient(45deg, #3367d6, #2e8b57)',
              },
              '&:disabled': {
                opacity: 0.7
              }
            }}
          >
            {isLoading ? 'Signing In...' : 'Continue with Google'}
          </Button>
        </ClientMotionDiv>

        <Box mt={3} textAlign="center">
          <Typography variant="body2" color="text.secondary">
            Secure authentication powered by Google
          </Typography>
        </Box>
      </Paper>
    </ClientMotionDiv>
  );
};

export default GoogleLoginForm;
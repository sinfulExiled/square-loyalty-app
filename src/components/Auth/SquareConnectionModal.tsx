'use client';

import React, { useState, useEffect } from 'react';
import {
  Modal,
  Box,
  Typography,
  Button,
  CircularProgress,
  Alert,
  IconButton,
  Chip,
  Divider,
  Stack,
} from '@mui/material';
import {
  Close as CloseIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Square as SquareIcon,
  Refresh as RefreshIcon,
  Store as StoreIcon,
  LocationOn as LocationIcon,
} from '@mui/icons-material';
import { useAuth } from '@/hooks/useAuth';

interface SquareConnectionModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (accountId: string) => void;
  userEmail: string;
  isCheckingConnection?: boolean;
  connectionStatus?: any;
}

const SquareConnectionModal: React.FC<SquareConnectionModalProps> = ({
  open,
  onClose,
  onSuccess,
  userEmail,
  isCheckingConnection = false,
  connectionStatus,
}) => {
  const { connectSquare, disconnectSquare, squareStatus, refreshSquareStatus, isSquareConnected } = useAuth();
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string>('');
  const [connectionStep, setConnectionStep] = useState<'initial' | 'connecting' | 'success' | 'error'>('initial');

  // Reset state when modal opens/closes
  useEffect(() => {
    if (open) {
      setError('');
      setIsConnecting(false);
      
      // If Square is already connected, show success state
      if (isSquareConnected) {
        setConnectionStep('success');
      } else {
        setConnectionStep('initial');
      }
    }
  }, [open, isSquareConnected]);

  // Handle external connection status updates
  useEffect(() => {
    if (isCheckingConnection && connectionStatus) {
      if (connectionStatus.isConnected) {
        setConnectionStep('success');
        setIsConnecting(false);
      }
    }
  }, [isCheckingConnection, connectionStatus]);

  const handleConnectSquare = async () => {
    try {
      setError('');
      setIsConnecting(true);
      setConnectionStep('connecting');
      
      await connectSquare();
      // The OAuth flow will handle the redirect
      // We don't need to do anything else here as the redirect will happen
      
    } catch (err: any) {
      console.error('Square connection failed:', err);
      setError(err.message || 'Failed to connect Square account');
      setConnectionStep('error');
      setIsConnecting(false);
    }
  };

  const handleDisconnectSquare = async () => {
    try {
      await disconnectSquare();
      setConnectionStep('initial');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to disconnect Square account');
    }
  };

  const handleRetry = () => {
    setError('');
    setConnectionStep('initial');
  };

  const handleRefreshStatus = async () => {
    try {
      await refreshSquareStatus?.();
    } catch (err: any) {
      setError('Failed to refresh connection status');
    }
  };

  const handleSuccessContinue = () => {
    if (squareStatus.isConnected && squareStatus.merchantId) {
      onSuccess(squareStatus.merchantId);
    }
    onClose();
  };

  const modalStyle = {
    position: 'absolute' as const,
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: 400,
    maxWidth: '90vw',
    bgcolor: 'background.paper',
    borderRadius: 2,
    boxShadow: 24,
    p: 4,
    outline: 'none',
  };

  const renderInitialState = () => (
    <>
      <Typography variant="h6" component="h2" gutterBottom>
        Connect Square Account
      </Typography>
      
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Connect your Square account to enable loyalty rewards, track customer points, 
        and manage your loyalty program seamlessly.
      </Typography>

      <Box sx={{ mb: 3, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
        <Typography variant="subtitle2" gutterBottom>
          What you'll get:
        </Typography>
        <Stack spacing={1} sx={{ mt: 1 }}>
          <Typography variant="body2">• Loyalty point tracking</Typography>
          <Typography variant="body2">• Customer reward management</Typography>
          <Typography variant="body2">• Transaction history</Typography>
          <Typography variant="body2">• Real-time point balances</Typography>
        </Stack>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Button
        fullWidth
        variant="contained"
        size="large"
        onClick={handleConnectSquare}
        disabled={isConnecting}
        startIcon={isConnecting ? <CircularProgress size={20} /> : <SquareIcon />}
        sx={{ mb: 2 }}
      >
        {isConnecting ? 'Connecting...' : 'Connect Square Account'}
      </Button>

      <Typography variant="caption" color="text.secondary" textAlign="center" display="block">
        You'll be redirected to Square to authorize the connection
      </Typography>
    </>
  );

  const renderConnectingState = () => (
    <>
      <Typography variant="h6" component="h2" gutterBottom textAlign="center">
        Connecting to Square...
      </Typography>
      
      <Box sx={{ textAlign: 'center', py: 3 }}>
        <CircularProgress size={60} thickness={4} />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Please wait while we connect your Square account...
        </Typography>
      </Box>

      <Typography variant="caption" color="text.secondary" textAlign="center" display="block">
        This may take a few moments
      </Typography>
    </>
  );

  const renderSuccessState = () => (
    <>
      <Typography variant="h6" component="h2" gutterBottom textAlign="center">
        Square Connected Successfully!
      </Typography>
      
      <Box sx={{ textAlign: 'center', py: 2 }}>
        <CheckCircleIcon sx={{ fontSize: 60, color: 'success.main', mb: 2 }} />
        
        {squareStatus.merchantName && (
          <Chip 
            icon={<StoreIcon />}
            label={squareStatus.merchantName}
            color="success"
            variant="outlined"
            sx={{ mb: 2 }}
          />
        )}
        
        <Typography variant="body2" color="text.secondary">
          Your Square account is now connected and ready to use.
        </Typography>

        {squareStatus.locations && squareStatus.locations.length > 0 && (
          <Box sx={{ mt: 2, textAlign: 'left' }}>
            <Typography variant="subtitle2" gutterBottom>
              Connected Locations:
            </Typography>
            <Stack spacing={1}>
              {squareStatus.locations.slice(0, 3).map((location: any) => (
                <Chip
                  key={location.id}
                  icon={<LocationIcon />}
                  label={location.name}
                  size="small"
                  variant="outlined"
                />
              ))}
              {squareStatus.locations.length > 3 && (
                <Typography variant="caption" color="text.secondary">
                  +{squareStatus.locations.length - 3} more locations
                </Typography>
              )}
            </Stack>
          </Box>
        )}
      </Box>

      <Divider sx={{ my: 2 }} />

      <Stack spacing={1}>
        <Button 
          fullWidth
          variant="contained"
          onClick={handleSuccessContinue}
          startIcon={<CheckCircleIcon />}
        >
          Continue to Dashboard
        </Button>
        
        <Button 
          fullWidth
          variant="outlined"
          onClick={handleRefreshStatus}
          startIcon={<RefreshIcon />}
          size="small"
        >
          Refresh Status
        </Button>
        
        <Button 
          fullWidth
          variant="text"
          color="error"
          onClick={handleDisconnectSquare}
          size="small"
        >
          Disconnect Square
        </Button>
      </Stack>
    </>
  );

  const renderErrorState = () => (
    <>
      <Typography variant="h6" component="h2" gutterBottom textAlign="center">
        Connection Failed
      </Typography>
      
      <Box sx={{ textAlign: 'center', py: 2 }}>
        <ErrorIcon sx={{ fontSize: 60, color: 'error.main', mb: 2 }} />
        
        <Alert severity="error" sx={{ mb: 2 }}>
          {error || 'Failed to connect Square account. Please try again.'}
        </Alert>

        <Typography variant="body2" color="text.secondary">
          There was an issue connecting your Square account.
        </Typography>
      </Box>

      <Stack spacing={1}>
        <Button 
          fullWidth
          variant="contained"
          onClick={handleRetry}
          startIcon={<SquareIcon />}
        >
          Try Again
        </Button>
        
        <Button 
          fullWidth
          variant="outlined"
          onClick={onClose}
        >
          Cancel
        </Button>
      </Stack>
    </>
  );

  const renderContent = () => {
    switch (connectionStep) {
      case 'connecting':
        return renderConnectingState();
      case 'success':
        return renderSuccessState();
      case 'error':
        return renderErrorState();
      case 'initial':
      default:
        return renderInitialState();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      aria-labelledby="square-connection-modal"
      aria-describedby="connect-your-square-account"
      disableEscapeKeyDown={isConnecting || connectionStep === 'connecting'}
    >
      <Box sx={modalStyle}>
        <IconButton
          aria-label="close"
          onClick={onClose}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
            color: 'text.secondary',
          }}
          disabled={isConnecting || connectionStep === 'connecting'}
        >
          <CloseIcon />
        </IconButton>

        {renderContent()}
      </Box>
    </Modal>
  );
};

export default SquareConnectionModal;
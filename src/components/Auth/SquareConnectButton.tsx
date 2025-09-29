'use client';

import { useState } from 'react';
import { Button, Box, Typography, CircularProgress } from '@mui/material';
import { Square, ExternalLink } from 'lucide-react';

export default function SquareConnectButton() {
  const [isLoading, setIsLoading] = useState(false);

  const handleConnectSquare = async () => {
    setIsLoading(true);
    
    // Generate Square OAuth URL
    const squareAuthUrl = new URL('https://connect.squareup.com/oauth2/authorize');
    squareAuthUrl.searchParams.append('client_id', process.env.NEXT_PUBLIC_SQUARE_APP_ID!);
    squareAuthUrl.searchParams.append('scope', 
      'LOYALTY_READ LOYALTY_WRITE CUSTOMERS_READ MERCHANT_PROFILE_READ');
    squareAuthUrl.searchParams.append('redirect_uri', 
      `${window.location.origin}/api/auth/square/callback`);
    squareAuthUrl.searchParams.append('state', 'your-csrf-token'); // Add CSRF protection
    
    window.location.href = squareAuthUrl.toString();
  };

  return (
    <Box sx={{ textAlign: 'center', p: 3 }}>
      <Button
        variant="contained"
        size="large"
        onClick={handleConnectSquare}
        disabled={isLoading}
        startIcon={isLoading ? <CircularProgress size={20} /> : <Square size={20} />}
        endIcon={<ExternalLink size={16} />}
        sx={{
          background: 'linear-gradient(45deg, #3b82f6, #1d4ed8)',
          '&:hover': { background: 'linear-gradient(45deg, #2563eb, #1e40af)' }
        }}
      >
        {isLoading ? 'Connecting...' : 'Connect Square Account'}
      </Button>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        Connect your Square account to enable loyalty rewards
      </Typography>
    </Box>
  );
}
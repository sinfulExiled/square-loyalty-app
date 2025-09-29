// app/handle-square-tokens/page.tsx
'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Box, CircularProgress, Typography, Alert } from '@mui/material';

export default function HandleSquareTokens() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const handleTokens = () => {
      
      const cookies = document.cookie.split(';');
      let tokenData = null;
      let merchantId = null;

      for (const cookie of cookies) {
        const [name, value] = cookie.trim().split('=');
        if (name === 'square_token_data') {
          tokenData = JSON.parse(decodeURIComponent(value));
        }
        if (name === 'square_merchant_id') {
          merchantId = decodeURIComponent(value);
        }
      }

      

      if (tokenData) {
        // Store in localStorage for persistence
        try {
          localStorage.setItem('squareTokenData', JSON.stringify(tokenData));
          localStorage.setItem('squareConnected', 'true');
          localStorage.setItem('squareConnectionStatus', JSON.stringify({
            isConnected: true,
            merchantId: tokenData.merchantId,
            lastSynced: new Date().toISOString()
          }));
          
          
          
          // Clean up cookies
          document.cookie = 'square_token_data=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
          document.cookie = 'square_merchant_id=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
          
          // Redirect to home
          setTimeout(() => {
            router.push('/');
          }, 1000);
          
        } catch (error) {
          console.error('❌ Failed to save tokens to localStorage:', error);
        }
      } else {
        console.error('❌ No token data found in cookies');
        router.push('/?error=no_tokens_received');
      }
    };

    handleTokens();
  }, [router]);

  return (
    <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" minHeight="100vh">
      <Alert severity="info" sx={{ mb: 2 }}>
        Processing Square connection...
      </Alert>
      <Typography variant="body1" sx={{ mb: 2 }}>
        Storing your Square tokens securely...
      </Typography>
      <CircularProgress />
    </Box>
  );
}
// app/auth/square/success/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Box, CircularProgress, Typography, Alert } from '@mui/material';

export default function SquareAuthSuccess() {
  const router = useRouter();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const handleTokenStorage = () => {
      try {
        const cookies = document.cookie.split(';');
        let tokenData = null;

        for (const cookie of cookies) {
          const [name, value] = cookie.trim().split('=');
          if (name === 'square_temp_token') {
            tokenData = JSON.parse(decodeURIComponent(value));
            break;
          }
        }

        if (tokenData) {
          localStorage.setItem('squareTokenData', JSON.stringify(tokenData));
          localStorage.setItem('squareConnected', 'true');
          localStorage.setItem('squareConnectionStatus', JSON.stringify({
            isConnected: true,
            merchantId: tokenData.merchantId,
            lastSynced: new Date().toISOString()
          }));
          
          setStatus('success');
          setMessage('Square account connected successfully!');
          
          // Redirect to home after a delay
          setTimeout(() => {
            router.push('/');
          }, 2000);
        } else {
          throw new Error('No token data found');
        }
      } catch (error) {
        console.error('❌ Failed to process tokens:', error);
        setStatus('error');
        setMessage('Failed to connect Square account. Please try again.');
        
        setTimeout(() => {
          router.push('/');
        }, 3000);
      }
    };

    handleTokenStorage();
  }, [router]);

  return (
    <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" minHeight="100vh">
      {status === 'loading' && (
        <>
          <CircularProgress size={40} />
          <Typography variant="body1" sx={{ mt: 2 }}>
            Connecting your Square account...
          </Typography>
        </>
      )}
      
      {status === 'success' && (
        <>
          <Alert severity="success" sx={{ mb: 2 }}>
            {message}
          </Alert>
          <Typography variant="body1">
            Redirecting to dashboard...
          </Typography>
        </>
      )}
      
      {status === 'error' && (
        <>
          <Alert severity="error" sx={{ mb: 2 }}>
            {message}
          </Alert>
          <Typography variant="body1">
            Redirecting to home...
          </Typography>
        </>
      )}
    </Box>
  );
}
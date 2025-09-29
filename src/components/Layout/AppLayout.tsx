'use client';

import React, { useState, useEffect } from 'react';
import { Box, AppBar, Toolbar, Typography, Button, Container, Avatar } from '@mui/material';
import { LogOut, Star } from 'lucide-react';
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

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const { data: session } = useSession();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const displayUser = user || session?.user;

  if (!isMounted) {
    return (
      <Box sx={{ flexGrow: 1, minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
        <AppBar position="static">
          <Toolbar>
            <Star size={32} color="#FFD700" />
            <Typography variant="h4" sx={{ ml: 2, flexGrow: 1 }}>
              QLub Loyalty
            </Typography>
          </Toolbar>
        </AppBar>
        <Container maxWidth="lg" sx={{ py: 4 }}>
          {children}
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ flexGrow: 1, minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      <AppBar 
        position="static" 
        sx={{ 
          background: 'rgba(255, 255, 255, 0.1)', 
          backdropFilter: 'blur(10px)',
          boxShadow: 'none'
        }}
      >
        <Toolbar>
          <ClientMotionDiv
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <Star size={32} color="#FFD700" />
          </ClientMotionDiv>
          
          <Typography variant="h4" sx={{ 
            flexGrow: 1, 
            ml: 2,
            background: 'linear-gradient(45deg, #FFD700, #FFED4E)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            color: 'transparent',
            fontWeight: 'bold'
          }}>
            QLub Loyalty
          </Typography>
          
          {displayUser && (
            <Box display="flex" alignItems="center" gap={2}>
              <Avatar 
                src={displayUser.image || ''} 
                alt={displayUser.name || 'User'} 
                sx={{ width: 40, height: 40 }}
              />
              <Typography variant="body2" sx={{ color: 'white' }}>
                {displayUser.name}
              </Typography>
              <ClientMotionDiv whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  color="inherit"
                  onClick={logout}
                  startIcon={<LogOut size={20} />}
                  sx={{
                    color: 'white',
                    border: '1px solid rgba(255, 255, 255, 0.3)',
                    borderRadius: 2,
                    px: 3,
                    py: 1
                  }}
                >
                  Logout
                </Button>
              </ClientMotionDiv>
            </Box>
          )}
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <ClientMotionDiv
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {children}
        </ClientMotionDiv>
      </Container>
    </Box>
  );
};

export default AppLayout;
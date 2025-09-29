// src/components/Auth/GoogleLoginButton.tsx
'use client';

import { signIn, signOut, useSession } from 'next-auth/react';
import { Button } from '@mui/material';
import { LogIn } from 'lucide-react';

export default function GoogleLoginButton() {
  const { data: session } = useSession();

  if (session) {
    return (
      <Button variant="outlined" onClick={() => signOut()}>
        Sign Out
      </Button>
    );
  }

  return (
    <Button 
      variant="contained" 
      startIcon={<LogIn />}
      onClick={() => signIn('google')}
    >
      Sign in with Google
    </Button>
  );
}
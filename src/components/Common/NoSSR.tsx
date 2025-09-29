'use client';

import { useState, useEffect } from 'react';

export default function NoSSR({ children, fallback = null }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return isMounted ? <>{children}</> : <>{fallback}</>;
}
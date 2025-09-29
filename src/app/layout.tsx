import React from 'react';
import { Inter } from 'next/font/google';
import { Providers } from '@/components/Providers/Providers';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'QLub Loyalty App',
  description: 'Modern loyalty rewards application built with Next.js and Square API',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className} id="root">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
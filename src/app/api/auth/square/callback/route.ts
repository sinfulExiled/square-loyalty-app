// app/api/auth/square/callback/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { squareService } from '@/services/squareApi';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  if (error) {
    console.error('❌ Square OAuth error:', error);
    return NextResponse.redirect(new URL('/?error=square_oauth_failed', request.url));
  }

  if (!code) {
    return NextResponse.redirect(new URL('/?error=missing_auth_code', request.url));
  }

  try {
    const redirectUri = `${process.env.NEXTAUTH_URL}/api/auth/square/callback`;
    
    const tokenData = await squareService.exchangeCodeForToken(code, redirectUri);
    

    const response = NextResponse.redirect(new URL('/auth/square/success', request.url));

    response.cookies.set('square_temp_token', JSON.stringify(tokenData), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 5,
    });

    return response;

  } catch (error: any) {
    return NextResponse.redirect(new URL('/?error=square_connection_failed', request.url));
  }
}
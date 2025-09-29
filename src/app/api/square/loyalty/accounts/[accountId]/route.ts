// src/app/api/square/loyalty/accounts/[accountId]/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  request: NextRequest,
  { params }: { params: { accountId: string } }
) {
  try {
    const { merchantId, accessToken } = await request.json();
    const accountId = params.accountId;

    // Validate required fields
    if (!merchantId || !accessToken || !accountId) {
      return NextResponse.json(
        { error: 'Merchant ID, access token, and account ID are required' },
        { status: 400 }
      );
    }

    // Make request to Square API
    const squareResponse = await fetch(`https://connect.squareupsandbox.com/v2/loyalty/accounts/${accountId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Square-Version': '2024-09-19'
      }
    });

    if (!squareResponse.ok) {
      const errorData = await squareResponse.json();
      console.error('Square API error:', errorData);
      
      if (squareResponse.status === 404) {
        return NextResponse.json(
          { error: 'Loyalty account not found' },
          { status: 404 }
        );
      }

      throw new Error(errorData.errors?.[0]?.detail || `Square API error: ${squareResponse.status}`);
    }

    const data = await squareResponse.json();

    return NextResponse.json({
      success: true,
      account: data.loyalty_account
    });

  } catch (error: any) {
    console.error('Error fetching loyalty account:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch loyalty account' },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
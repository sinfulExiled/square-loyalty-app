// src/app/api/square/loyalty/activities/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { merchantId, accountId, accessToken, limit = 50 } = await request.json();

    // Validate required fields
    if (!merchantId || !accountId || !accessToken) {
      return NextResponse.json(
        { error: 'Merchant ID, account ID, and access token are required' },
        { status: 400 }
      );
    }

    // Make request to Square API
    const squareResponse = await fetch('https://connect.squareupsandbox.com/v2/loyalty/activities/search', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Square-Version': '2024-09-19'
      },
      body: JSON.stringify({
        query: {
          loyalty_account_id: accountId
        },
        limit: Math.min(limit, 100) // Cap at 100 for performance
      })
    });

    if (!squareResponse.ok) {
      const errorData = await squareResponse.json();
      console.error('Square API error:', errorData);
      throw new Error(errorData.errors?.[0]?.detail || `Square API error: ${squareResponse.status}`);
    }

    const data = await squareResponse.json();

    return NextResponse.json({
      success: true,
      activities: data.activities || []
    });

  } catch (error: any) {
    console.error('Error fetching loyalty activities:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch loyalty activities' },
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
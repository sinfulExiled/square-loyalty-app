// src/app/api/square/loyalty/points/redeem/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { merchantId, accountId, rewardId, points, accessToken } = await request.json();

    // Validate required fields
    if (!merchantId || !accountId || !rewardId || !points || !accessToken) {
      return NextResponse.json(
        { error: 'Merchant ID, account ID, reward ID, points, and access token are required' },
        { status: 400 }
      );
    }

    if (points <= 0) {
      return NextResponse.json(
        { error: 'Points must be greater than zero' },
        { status: 400 }
      );
    }

    // Make request to Square API
    const squareResponse = await fetch('https://connect.squareupsandbox.com/v2/loyalty/redeem-points', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Square-Version': '2024-09-19'
      },
      body: JSON.stringify({
        idempotency_key: `redeem-${Date.now()}-${accountId}`,
        redeem_points: {
          loyalty_account_id: accountId,
          reward_id: rewardId,
          points: points
        }
      })
    });

    if (!squareResponse.ok) {
      const errorData = await squareResponse.json();
      console.error('Square API error:', errorData);
      
      if (errorData.errors?.[0]?.code === 'INSUFFICIENT_POINTS') {
        return NextResponse.json(
          { error: 'Insufficient points for redemption' },
          { status: 400 }
        );
      }

      throw new Error(errorData.errors?.[0]?.detail || `Square API error: ${squareResponse.status}`);
    }

    return NextResponse.json({
      success: true,
      message: 'Points redeemed successfully'
    });

  } catch (error: any) {
    console.error('Error redeeming points:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to redeem points' },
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
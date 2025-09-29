// src/app/api/square/loyalty/points/earn/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { merchantId, accountId, orderId, points, accessToken } = await request.json();

    // Validate required fields
    if (!merchantId || !accountId || !orderId || !points || !accessToken) {
      return NextResponse.json(
        { error: 'Merchant ID, account ID, order ID, points, and access token are required' },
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
    const squareResponse = await fetch('https://connect.squareupsandbox.com/v2/loyalty/accumulate-points', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Square-Version': '2024-09-19'
      },
      body: JSON.stringify({
        idempotency_key: `accumulate-${Date.now()}-${orderId}`,
        accumulate_points: {
          loyalty_account_id: accountId,
          order_id: orderId,
          points: points
        }
      })
    });

    if (!squareResponse.ok) {
      const errorData = await squareResponse.json();
      console.error('Square API error:', errorData);
      
      if (errorData.errors?.[0]?.code === 'INSUFFICIENT_PERMISSIONS') {
        return NextResponse.json(
          { error: 'Insufficient permissions to accumulate points' },
          { status: 403 }
        );
      }

      throw new Error(errorData.errors?.[0]?.detail || `Square API error: ${squareResponse.status}`);
    }

    return NextResponse.json({
      success: true,
      message: 'Points accumulated successfully'
    });

  } catch (error: any) {
    console.error('Error accumulating points:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to accumulate points' },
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
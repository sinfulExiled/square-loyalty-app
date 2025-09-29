// src/app/api/square/loyalty/accounts/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { merchantId, phoneNumber, email, accessToken } = await request.json();

    // Validate required fields
    if (!merchantId || !phoneNumber || !accessToken) {
      return NextResponse.json(
        { error: 'Merchant ID, phone number, and access token are required' },
        { status: 400 }
      );
    }

    // Validate phone number format (E.164)
    const e164Regex = /^\+[1-9]\d{1,14}$/;
    if (!e164Regex.test(phoneNumber)) {
      return NextResponse.json(
        { error: 'Phone number must be in E.164 format (e.g., +14155551234)' },
        { status: 400 }
      );
    }

    // Make request to Square API
    const squareResponse = await fetch('https://connect.squareupsandbox.com/v2/loyalty/accounts', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Square-Version': '2024-09-19'
      },
      body: JSON.stringify({
        idempotency_key: `loyalty-acc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        loyalty_account: {
          mapping: {
            phone_number: phoneNumber,
            ...(email && { email })
          },
          program_id: "main"
        }
      })
    });

    if (!squareResponse.ok) {
      const errorData = await squareResponse.json();
      console.error('Square API error:', errorData);
      
      // Handle specific Square API errors
      if (errorData.errors?.[0]?.code === 'INVALID_PHONE_NUMBER') {
        return NextResponse.json(
          { error: 'Invalid phone number format or unsupported country' },
          { status: 400 }
        );
      }
      
      if (errorData.errors?.[0]?.code === 'MAPPING_ALREADY_EXISTS') {
        return NextResponse.json(
          { error: 'A loyalty account already exists for this phone number' },
          { status: 409 }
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
    console.error('Error creating loyalty account:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create loyalty account' },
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
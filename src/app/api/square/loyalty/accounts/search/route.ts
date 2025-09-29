// src/app/api/square/loyalty/accounts/search/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { merchantId, phoneNumber, accessToken } = await request.json();

    // Validate required fields
    if (!merchantId || !accessToken) {
      return NextResponse.json(
        { error: 'Merchant ID and access token are required' },
        { status: 400 }
      );
    }

    // Build search query
    const searchQuery: any = {};
    
    if (phoneNumber) {
      searchQuery.mappings = [{ phone_number: phoneNumber }];
    } else {
      // If no phone number provided, return empty array
      return NextResponse.json({
        success: true,
        accounts: []
      });
    }

    // Make request to Square API
    const squareResponse = await fetch('https://connect.squareupsandbox.com/v2/loyalty/accounts/search', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Square-Version': '2024-09-19'
      },
      body: JSON.stringify({
        query: searchQuery
      })
    });

    if (!squareResponse.ok) {
      const errorData = await squareResponse.json();
      console.error('Square API error:', errorData);
      
      // Return empty array for "not found" errors
      if (squareResponse.status === 404) {
        return NextResponse.json({
          success: true,
          accounts: []
        });
      }

      throw new Error(errorData.errors?.[0]?.detail || `Square API error: ${squareResponse.status}`);
    }

    const data = await squareResponse.json();

    return NextResponse.json({
      success: true,
      accounts: data.loyalty_accounts || []
    });

  } catch (error: any) {
    console.error('Error searching loyalty accounts:', error);
    
    // Return empty array for search errors (not critical)
    return NextResponse.json({
      success: true,
      accounts: []
    });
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
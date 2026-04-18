import { NextRequest, NextResponse } from 'next/server';
import { verifySteamAssertion } from '@/lib/openid';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL!;

  try {
    const params = new URLSearchParams(request.nextUrl.search);
    const steamId = await verifySteamAssertion(params);
    return NextResponse.redirect(`${baseUrl}/games?steamId=${steamId}`);
  } catch {
    return NextResponse.redirect(`${baseUrl}/?error=auth_failed`);
  }
}

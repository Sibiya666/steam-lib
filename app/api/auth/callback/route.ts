import { NextRequest, NextResponse } from 'next/server';
import { verifySteamAssertion } from '@/lib/openid';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  if (!baseUrl) {
    return NextResponse.json({ error: 'Server misconfiguration: NEXT_PUBLIC_BASE_URL not set' }, { status: 500 });
  }

  try {
    const params = new URLSearchParams(request.nextUrl.search);
    const steamId = await verifySteamAssertion(params);
    return NextResponse.redirect(`${baseUrl}/games?steamId=${steamId}`);
  } catch {
    return NextResponse.redirect(`${baseUrl}/?error=auth_failed`);
  }
}

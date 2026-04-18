import { NextResponse } from 'next/server';
import { buildSteamLoginUrl } from '@/lib/openid';

export async function GET(): Promise<NextResponse> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL!;
  const callbackUrl = `${baseUrl}/api/auth/callback`;
  const steamLoginUrl = buildSteamLoginUrl(callbackUrl, baseUrl);
  return NextResponse.redirect(steamLoginUrl);
}

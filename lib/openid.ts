const STEAM_OPENID_URL = 'https://steamcommunity.com/openid/login';

export function buildSteamLoginUrl(callbackUrl: string, realm: string): string {
  const params = new URLSearchParams({
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'checkid_setup',
    'openid.return_to': callbackUrl,
    'openid.realm': realm,
    'openid.identity': 'http://specs.openid.net/auth/2.0/identifier_select',
    'openid.claimed_id': 'http://specs.openid.net/auth/2.0/identifier_select',
  });

  return `${STEAM_OPENID_URL}?${params.toString()}`;
}

export async function verifySteamAssertion(params: URLSearchParams): Promise<string> {
  const returnTo = params.get('openid.return_to') ?? '';
  const expectedBase = process.env.NEXT_PUBLIC_BASE_URL ?? '';
  if (expectedBase && !returnTo.startsWith(expectedBase)) {
    throw new Error('Invalid openid.return_to');
  }

  const verifyParams = new URLSearchParams(params);
  verifyParams.set('openid.mode', 'check_authentication');

  const res = await fetch(STEAM_OPENID_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: verifyParams.toString(),
  });

  const text = await res.text();

  if (!text.includes('is_valid:true')) {
    throw new Error('Invalid OpenID assertion');
  }

  const claimedId = params.get('openid.claimed_id') ?? '';
  const match = claimedId.match(/\/openid\/id\/(\d+)$/);
  if (!match) {
    throw new Error('Could not extract steamId');
  }

  return match[1];
}

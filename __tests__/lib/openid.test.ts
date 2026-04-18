import { buildSteamLoginUrl, verifySteamAssertion } from '@/lib/openid';

describe('buildSteamLoginUrl', () => {
  it('возвращает URL Steam OpenID endpoint', () => {
    const url = buildSteamLoginUrl(
      'http://localhost:3000/api/auth/callback',
      'http://localhost:3000'
    );
    expect(url).toContain('https://steamcommunity.com/openid/login');
  });

  it('включает return_to с callback URL', () => {
    const callbackUrl = 'http://localhost:3000/api/auth/callback';
    const url = buildSteamLoginUrl(callbackUrl, 'http://localhost:3000');
    expect(url).toContain(encodeURIComponent(callbackUrl));
  });

  it('включает openid.mode=checkid_setup', () => {
    const url = buildSteamLoginUrl(
      'http://localhost:3000/api/auth/callback',
      'http://localhost:3000'
    );
    expect(url).toContain('openid.mode=checkid_setup');
  });
});

describe('verifySteamAssertion', () => {
  const BASE_URL = 'http://localhost:3000';

  beforeEach(() => {
    global.fetch = jest.fn();
    process.env.NEXT_PUBLIC_BASE_URL = BASE_URL;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete process.env.NEXT_PUBLIC_BASE_URL;
  });

  it('возвращает steamId при валидном assertion', async () => {
    const steamId = '76561198000000001';
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      text: async () => 'ns:http://specs.openid.net/auth/2.0\nis_valid:true\n',
    });

    const params = new URLSearchParams({
      'openid.claimed_id': `https://steamcommunity.com/openid/id/${steamId}`,
      'openid.mode': 'id_res',
      'openid.return_to': `${BASE_URL}/api/auth/callback`,
    });

    const result = await verifySteamAssertion(params);
    expect(result).toBe(steamId);
  });

  it('бросает ошибку при невалидном assertion', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      text: async () => 'is_valid:false\n',
    });

    const params = new URLSearchParams({
      'openid.claimed_id': 'https://steamcommunity.com/openid/id/123',
      'openid.mode': 'id_res',
      'openid.return_to': `${BASE_URL}/api/auth/callback`,
    });

    await expect(verifySteamAssertion(params)).rejects.toThrow('Invalid OpenID assertion');
  });

  it('бросает ошибку если claimed_id не содержит steamId', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      text: async () => 'is_valid:true\n',
    });

    const params = new URLSearchParams({
      'openid.claimed_id': 'https://example.com/not-steam',
      'openid.mode': 'id_res',
      'openid.return_to': `${BASE_URL}/api/auth/callback`,
    });

    await expect(verifySteamAssertion(params)).rejects.toThrow('Could not extract steamId');
  });

  it('бросает ошибку если openid.return_to не совпадает с базовым URL', async () => {
    const params = new URLSearchParams({
      'openid.claimed_id': 'https://steamcommunity.com/openid/id/123',
      'openid.mode': 'id_res',
      'openid.return_to': 'https://evil.com/callback',
    });

    await expect(verifySteamAssertion(params)).rejects.toThrow('Invalid openid.return_to');
  });
});

import { getOwnedGames, formatPlaytime, getGameCoverUrl, type SteamGame } from '@/lib/steam';

const mockGames: SteamGame[] = [
  { appid: 730, name: 'Counter-Strike 2', playtime_forever: 1200 },
  { appid: 570, name: 'Dota 2', playtime_forever: 600 },
];

describe('formatPlaytime', () => {
  it('возвращает "< 1 ч." для 0 минут', () => {
    expect(formatPlaytime(0)).toBe('< 1 ч.');
  });

  it('возвращает "< 1 ч." для менее 60 минут', () => {
    expect(formatPlaytime(45)).toBe('< 1 ч.');
  });

  it('возвращает часы для 60+ минут', () => {
    expect(formatPlaytime(120)).toBe('2 ч.');
    expect(formatPlaytime(1200)).toBe('20 ч.');
  });
});

describe('getGameCoverUrl', () => {
  it('возвращает корректный URL Steam CDN', () => {
    expect(getGameCoverUrl(730)).toBe(
      'https://cdn.akamai.steamstatic.com/steam/apps/730/header.jpg'
    );
  });
});

describe('getOwnedGames', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
    process.env.STEAM_API_KEY = 'test_key';
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('возвращает список игр для валидного steamId', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ response: { games: mockGames, game_count: 2 } }),
    });

    const games = await getOwnedGames('76561198000000001');
    expect(games).toHaveLength(2);
    expect((games as NonNullable<typeof games>)[0].name).toBe('Counter-Strike 2');
  });

  it('вызывает Steam API с правильным steamId и ключом', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ response: { games: mockGames } }),
    });

    await getOwnedGames('76561198000000001');

    const calledUrl = (global.fetch as jest.Mock).mock.calls[0][0] as string;
    const calledOptions = (global.fetch as jest.Mock).mock.calls[0][1] as RequestInit;
    expect(calledUrl).toContain('steamid=76561198000000001');
    expect(calledUrl).not.toContain('key=');
    expect(calledUrl).toContain('include_appinfo=1');
    expect((calledOptions.headers as Record<string, string>)['X-WebAPI-Key']).toBe('test_key');
  });

  it('возвращает null если профиль приватный (нет games в ответе)', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ response: {} }),
    });

    const result = await getOwnedGames('76561198000000001');
    expect(result).toBeNull();
  });

  it('бросает ошибку если Steam API вернул не-ok ответ', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    await expect(getOwnedGames('76561198000000001')).rejects.toThrow('Steam API error: 500');
  });
});

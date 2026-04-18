export interface SteamGame {
  appid: number;
  name: string;
  playtime_forever: number; // в минутах
}

export function getGameCoverUrl(appid: number): string {
  return `https://cdn.akamai.steamstatic.com/steam/apps/${appid}/header.jpg`;
}

export function formatPlaytime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  if (hours === 0) return '< 1 ч.';
  return `${hours} ч.`;
}

export async function getOwnedGames(steamId: string): Promise<SteamGame[] | null> {
  const apiKey = process.env.STEAM_API_KEY;
  if (!apiKey) throw new Error('STEAM_API_KEY is not configured');

  const url = `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?steamid=${steamId}&include_appinfo=1&format=json`;

  const res = await fetch(url, {
    cache: 'no-store',
    headers: { 'X-WebAPI-Key': apiKey },
  });

  if (!res.ok) {
    throw new Error(`Steam API error: ${res.status}`);
  }

  const data = await res.json();
  // Return null for private profiles (no 'games' key in response)
  // Return [] for genuinely empty libraries (games key present but empty)
  if (data.response.games === undefined) return null;
  return data.response.games;
}

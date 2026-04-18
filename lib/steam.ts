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

export async function getOwnedGames(steamId: string): Promise<SteamGame[]> {
  const apiKey = process.env.STEAM_API_KEY;
  const url = `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${apiKey}&steamid=${steamId}&include_appinfo=1&format=json`;

  const res = await fetch(url, { cache: 'no-store' });

  if (!res.ok) {
    throw new Error(`Steam API error: ${res.status}`);
  }

  const data = await res.json();
  return data.response?.games ?? [];
}

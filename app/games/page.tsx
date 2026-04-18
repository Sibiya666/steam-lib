import { redirect } from 'next/navigation';
import { getOwnedGames, type SteamGame } from '@/lib/steam';
import GameList from '@/components/GameList';

interface Props {
  searchParams: Promise<{ steamId?: string }>;
}

export default async function GamesPage({ searchParams }: Props) {
  const { steamId } = await searchParams;

  if (!steamId || !/^7656119\d{10}$/.test(steamId)) {
    redirect('/');
  }

  let games: SteamGame[] = [];
  let isPrivate = false;

  try {
    const result = await getOwnedGames(steamId);
    if (result === null) {
      isPrivate = true;
    } else {
      games = result;
    }
  } catch {
    isPrivate = true;
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-semibold text-gray-900 mb-1">Мои игры в Steam</h1>
        {isPrivate ? (
          <div className="mt-8 rounded-lg border border-amber-200 bg-amber-50 p-6 max-w-lg">
            <p className="font-medium text-amber-900">Профиль приватный</p>
            <p className="text-amber-700 text-sm mt-1">
              Чтобы увидеть список игр, сделай профиль публичным:{' '}
              <strong>Steam → Профиль → Редактировать → Настройки приватности → Публичный</strong>
            </p>
          </div>
        ) : (
          <>
            <p className="text-gray-500 mb-8">{games.length} игр</p>
            <GameList games={games} />
          </>
        )}
      </div>
    </main>
  );
}

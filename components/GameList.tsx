import { type SteamGame } from '@/lib/steam';
import GameCard from './GameCard';

interface Props {
  games: SteamGame[];
}

export default function GameList({ games }: Props) {
  if (games.length === 0) {
    return (
      <p className="text-gray-500 text-center py-16">Нет игр в этом аккаунте.</p>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {games.map((game) => (
        <GameCard key={game.appid} game={game} />
      ))}
    </div>
  );
}

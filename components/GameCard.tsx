import Image from 'next/image';
import { type SteamGame, getGameCoverUrl, formatPlaytime } from '@/lib/steam';

interface Props {
  game: SteamGame;
}

export default function GameCard({ game }: Props) {
  return (
    <div className="rounded-lg overflow-hidden border border-gray-100 bg-white shadow-sm hover:shadow-md transition-shadow">
      <div className="relative w-full aspect-[460/215]">
        <Image
          src={getGameCoverUrl(game.appid)}
          alt={game.name}
          fill
          className="object-cover"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
        />
      </div>
      <div className="p-3">
        <p className="font-medium text-gray-900 text-sm truncate">{game.name}</p>
        <p className="text-gray-500 text-sm mt-0.5">{formatPlaytime(game.playtime_forever)}</p>
      </div>
    </div>
  );
}

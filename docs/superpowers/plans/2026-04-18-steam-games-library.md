# Steam Games Library Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Next.js 15 веб-приложение, где пользователь логинится через Steam OpenID и видит список своих игр (обложка, название, часы наигранного).

**Architecture:** Stateless App Router приложение. Steam OpenID flow — два API route (инициация + верификация). SteamId передаётся через URL query param. Steam API вызовы — server-side, ключ никогда не уходит на клиент. Верификация OpenID — через встроенный `fetch` к Steam `check_authentication` endpoint (без npm пакетов).

**Tech Stack:** Next.js 15, React 19, Tailwind CSS 4, Jest + React Testing Library, Vercel.

---

## File Map

| Файл | Ответственность |
|---|---|
| `lib/openid.ts` | Построить URL логина Steam + верифицировать OpenID assertion |
| `lib/steam.ts` | Получить список игр из Steam Web API + утилиты форматирования |
| `app/api/auth/steam/route.ts` | GET → редирект на Steam OpenID login |
| `app/api/auth/callback/route.ts` | GET → верифицировать → редирект на /games |
| `app/page.tsx` | Главная: кнопка логина + вывод ошибок |
| `app/games/page.tsx` | Страница игр (Server Component) |
| `components/GameCard.tsx` | Карточка одной игры (обложка + название + часы) |
| `components/GameList.tsx` | Responsive grid карточек |
| `__tests__/lib/openid.test.ts` | Тесты openid lib |
| `__tests__/lib/steam.test.ts` | Тесты steam lib |
| `__tests__/components/GameCard.test.tsx` | Тесты GameCard |
| `__tests__/components/GameList.test.tsx` | Тесты GameList |

---

### Task 1: Project Setup

**Files:**
- Create: весь проект (через create-next-app)
- Create: `.env.local`
- Create: `jest.config.ts`
- Create: `jest.setup.ts`

- [ ] **Step 1: Scaffold Next.js проект**

```bash
cd "C:\Users\sibiya666\Documents\projects\steam-random"
npx create-next-app@latest . --typescript --tailwind --eslint --app --no-src-dir --import-alias="@/*" --yes
```

Expected: файлы проекта созданы, `npm run dev` работает на http://localhost:3000

- [ ] **Step 2: Установить зависимости для тестирования**

```bash
npm install --save-dev jest jest-environment-jsdom @testing-library/react @testing-library/jest-dom @types/jest
```

- [ ] **Step 3: Создать jest.config.ts**

```typescript
import type { Config } from 'jest';
import nextJest from 'next/jest.js';

const createJestConfig = nextJest({ dir: './' });

const config: Config = {
  testEnvironment: 'jsdom',
  setupFilesAfterFramework: ['<rootDir>/jest.setup.ts'],
  testMatch: ['**/__tests__/**/*.test.{ts,tsx}'],
};

export default createJestConfig(config);
```

- [ ] **Step 4: Создать jest.setup.ts**

```typescript
import '@testing-library/jest-dom';
```

- [ ] **Step 5: Добавить test скрипт в package.json**

В `package.json`, в секцию `scripts` добавить:
```json
"test": "jest",
"test:watch": "jest --watch"
```

- [ ] **Step 6: Создать .env.local**

```env
STEAM_API_KEY=your_key_here
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

> Получить ключ на: https://steamcommunity.com/dev/apikey

- [ ] **Step 7: Создать директории для тестов**

```bash
mkdir -p __tests__/lib __tests__/components
```

- [ ] **Step 8: Убедиться что dev server запускается**

```bash
npm run dev
```

Expected: сервер поднялся на http://localhost:3000

- [ ] **Step 9: Инициализировать git и сделать первый коммит**

```bash
git init
git add .
git commit -m "chore: initial Next.js 15 project setup with Jest"
```

---

### Task 2: Steam OpenID Library

**Files:**
- Create: `lib/openid.ts`
- Create: `__tests__/lib/openid.test.ts`

- [ ] **Step 1: Написать падающие тесты**

Создать `__tests__/lib/openid.test.ts`:

```typescript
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
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('возвращает steamId при валидном assertion', async () => {
    const steamId = '76561198000000001';
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      text: async () => 'ns:http://specs.openid.net/auth/2.0\nis_valid:true\n',
    });

    const params = new URLSearchParams({
      'openid.claimed_id': `https://steamcommunity.com/openid/id/${steamId}`,
      'openid.mode': 'id_res',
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
    });

    await expect(verifySteamAssertion(params)).rejects.toThrow('Could not extract steamId');
  });
});
```

- [ ] **Step 2: Запустить тесты — убедиться что падают**

```bash
npx jest __tests__/lib/openid.test.ts --no-coverage
```

Expected: FAIL — "Cannot find module '@/lib/openid'"

- [ ] **Step 3: Реализовать lib/openid.ts**

Создать `lib/openid.ts`:

```typescript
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
```

- [ ] **Step 4: Запустить тесты — убедиться что проходят**

```bash
npx jest __tests__/lib/openid.test.ts --no-coverage
```

Expected: PASS (3 tests)

- [ ] **Step 5: Коммит**

```bash
git add lib/openid.ts __tests__/lib/openid.test.ts
git commit -m "feat: add Steam OpenID verification library"
```

---

### Task 3: Steam API Library

**Files:**
- Create: `lib/steam.ts`
- Create: `__tests__/lib/steam.test.ts`

- [ ] **Step 1: Написать падающие тесты**

Создать `__tests__/lib/steam.test.ts`:

```typescript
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
    expect(games[0].name).toBe('Counter-Strike 2');
  });

  it('вызывает Steam API с правильным steamId и ключом', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ response: { games: mockGames } }),
    });

    await getOwnedGames('76561198000000001');

    const calledUrl = (global.fetch as jest.Mock).mock.calls[0][0] as string;
    expect(calledUrl).toContain('steamid=76561198000000001');
    expect(calledUrl).toContain('key=test_key');
    expect(calledUrl).toContain('include_appinfo=1');
  });

  it('возвращает пустой массив если профиль приватный (нет games в ответе)', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ response: {} }),
    });

    const games = await getOwnedGames('76561198000000001');
    expect(games).toEqual([]);
  });

  it('бросает ошибку если Steam API вернул не-ok ответ', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    await expect(getOwnedGames('76561198000000001')).rejects.toThrow('Steam API error: 500');
  });
});
```

- [ ] **Step 2: Запустить тесты — убедиться что падают**

```bash
npx jest __tests__/lib/steam.test.ts --no-coverage
```

Expected: FAIL — "Cannot find module '@/lib/steam'"

- [ ] **Step 3: Реализовать lib/steam.ts**

Создать `lib/steam.ts`:

```typescript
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
```

- [ ] **Step 4: Запустить тесты — убедиться что проходят**

```bash
npx jest __tests__/lib/steam.test.ts --no-coverage
```

Expected: PASS (7 tests)

- [ ] **Step 5: Коммит**

```bash
git add lib/steam.ts __tests__/lib/steam.test.ts
git commit -m "feat: add Steam API library with game fetching and formatting utils"
```

---

### Task 4: Auth API Routes

**Files:**
- Create: `app/api/auth/steam/route.ts`
- Create: `app/api/auth/callback/route.ts`

Эти роуты — тонкие обёртки над `lib/openid.ts`, которая уже покрыта тестами. Отдельные тесты не нужны.

- [ ] **Step 1: Создать роут инициации Steam логина**

Создать `app/api/auth/steam/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { buildSteamLoginUrl } from '@/lib/openid';

export async function GET(): Promise<NextResponse> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL!;
  const callbackUrl = `${baseUrl}/api/auth/callback`;
  const steamLoginUrl = buildSteamLoginUrl(callbackUrl, baseUrl);
  return NextResponse.redirect(steamLoginUrl);
}
```

- [ ] **Step 2: Создать роут callback**

Создать `app/api/auth/callback/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { verifySteamAssertion } from '@/lib/openid';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL!;

  try {
    const params = new URLSearchParams(request.nextUrl.search);
    const steamId = await verifySteamAssertion(params);
    return NextResponse.redirect(`${baseUrl}/games?steamId=${steamId}`);
  } catch {
    return NextResponse.redirect(`${baseUrl}/?error=auth_failed`);
  }
}
```

- [ ] **Step 3: Вручную проверить flow логина**

```bash
npm run dev
```

Открыть http://localhost:3000/api/auth/steam в браузере.

Expected: редирект на steamcommunity.com страницу логина.

- [ ] **Step 4: Коммит**

```bash
git add app/api/auth/steam/route.ts app/api/auth/callback/route.ts
git commit -m "feat: add Steam OpenID auth API routes"
```

---

### Task 5: GameCard Component

**Files:**
- Create: `components/GameCard.tsx`
- Create: `__tests__/components/GameCard.test.tsx`
- Modify: `next.config.ts`

- [ ] **Step 1: Написать падающие тесты**

Создать `__tests__/components/GameCard.test.tsx`:

```typescript
import { render, screen } from '@testing-library/react';
import GameCard from '@/components/GameCard';

const mockGame = {
  appid: 730,
  name: 'Counter-Strike 2',
  playtime_forever: 120,
};

describe('GameCard', () => {
  it('рендерит название игры', () => {
    render(<GameCard game={mockGame} />);
    expect(screen.getByText('Counter-Strike 2')).toBeInTheDocument();
  });

  it('рендерит форматированное время', () => {
    render(<GameCard game={mockGame} />);
    expect(screen.getByText('2 ч.')).toBeInTheDocument();
  });

  it('рендерит обложку с appid в src', () => {
    render(<GameCard game={mockGame} />);
    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('src', expect.stringContaining('730'));
  });

  it('рендерит "< 1 ч." для игр с менее 60 минутами', () => {
    render(<GameCard game={{ ...mockGame, playtime_forever: 0 }} />);
    expect(screen.getByText('< 1 ч.')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Запустить тесты — убедиться что падают**

```bash
npx jest __tests__/components/GameCard.test.tsx --no-coverage
```

Expected: FAIL — "Cannot find module '@/components/GameCard'"

- [ ] **Step 3: Реализовать GameCard.tsx**

Создать `components/GameCard.tsx`:

```typescript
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
```

- [ ] **Step 4: Настроить next.config.ts для Steam CDN**

Открыть `next.config.ts` и заменить содержимое на:

```typescript
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.akamai.steamstatic.com',
        pathname: '/steam/apps/**',
      },
    ],
  },
};

export default nextConfig;
```

- [ ] **Step 5: Запустить тесты — убедиться что проходят**

```bash
npx jest __tests__/components/GameCard.test.tsx --no-coverage
```

Expected: PASS (4 tests)

- [ ] **Step 6: Коммит**

```bash
git add components/GameCard.tsx __tests__/components/GameCard.test.tsx next.config.ts
git commit -m "feat: add GameCard component with cover, name, and playtime"
```

---

### Task 6: GameList Component

**Files:**
- Create: `components/GameList.tsx`
- Create: `__tests__/components/GameList.test.tsx`

- [ ] **Step 1: Написать падающие тесты**

Создать `__tests__/components/GameList.test.tsx`:

```typescript
import { render, screen } from '@testing-library/react';
import GameList from '@/components/GameList';

const mockGames = [
  { appid: 730, name: 'Counter-Strike 2', playtime_forever: 120 },
  { appid: 570, name: 'Dota 2', playtime_forever: 600 },
  { appid: 440, name: 'Team Fortress 2', playtime_forever: 0 },
];

describe('GameList', () => {
  it('рендерит все игры', () => {
    render(<GameList games={mockGames} />);
    expect(screen.getByText('Counter-Strike 2')).toBeInTheDocument();
    expect(screen.getByText('Dota 2')).toBeInTheDocument();
    expect(screen.getByText('Team Fortress 2')).toBeInTheDocument();
  });

  it('рендерит правильное количество карточек', () => {
    render(<GameList games={mockGames} />);
    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(3);
  });

  it('рендерит empty state когда нет игр', () => {
    render(<GameList games={[]} />);
    expect(screen.getByText(/нет игр/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Запустить тесты — убедиться что падают**

```bash
npx jest __tests__/components/GameList.test.tsx --no-coverage
```

Expected: FAIL — "Cannot find module '@/components/GameList'"

- [ ] **Step 3: Реализовать GameList.tsx**

Создать `components/GameList.tsx`:

```typescript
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
```

- [ ] **Step 4: Запустить тесты — убедиться что проходят**

```bash
npx jest __tests__/components/GameList.test.tsx --no-coverage
```

Expected: PASS (3 tests)

- [ ] **Step 5: Коммит**

```bash
git add components/GameList.tsx __tests__/components/GameList.test.tsx
git commit -m "feat: add GameList responsive grid component"
```

---

### Task 7: Games Page

**Files:**
- Create: `app/games/page.tsx`

- [ ] **Step 1: Создать страницу игр**

Создать `app/games/page.tsx`:

```typescript
import { redirect } from 'next/navigation';
import { getOwnedGames } from '@/lib/steam';
import GameList from '@/components/GameList';

interface Props {
  searchParams: Promise<{ steamId?: string }>;
}

export default async function GamesPage({ searchParams }: Props) {
  const { steamId } = await searchParams;

  if (!steamId || !/^\d+$/.test(steamId)) {
    redirect('/');
  }

  let games;
  let isPrivate = false;

  try {
    games = await getOwnedGames(steamId);
    if (games.length === 0) isPrivate = true;
  } catch {
    games = [];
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
```

- [ ] **Step 2: Вручную проверить страницу**

После прохождения полного auth flow в браузере проверить:
- Grid игр рендерится с обложками, названиями, часами
- Если профиль приватный — жёлтый блок с инструкцией

- [ ] **Step 3: Коммит**

```bash
git add app/games/page.tsx
git commit -m "feat: add games page with server-side Steam API fetch"
```

---

### Task 8: Home Page

**Files:**
- Modify: `app/page.tsx`
- Modify: `app/globals.css` (убрать дефолтные стили)

- [ ] **Step 1: Заменить дефолтную главную страницу**

Заменить содержимое `app/page.tsx`:

```typescript
interface Props {
  searchParams: Promise<{ error?: string }>;
}

const errorMessages: Record<string, string> = {
  auth_failed: 'Не удалось войти через Steam. Попробуй ещё раз.',
  cancelled: 'Вход отменён.',
};

export default async function HomePage({ searchParams }: Props) {
  const { error } = await searchParams;
  const errorMessage = error ? (errorMessages[error] ?? 'Что-то пошло не так.') : null;

  return (
    <main className="min-h-screen bg-white flex items-center justify-center">
      <div className="text-center">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          className="w-16 h-16 mx-auto mb-6 text-gray-300"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.252 0-2.265-1.014-2.265-2.265z" />
        </svg>

        <h1 className="text-3xl font-semibold text-gray-900 mb-2">Мои игры в Steam</h1>
        <p className="text-gray-500 mb-8">Войди через Steam, чтобы увидеть свои игры</p>

        {errorMessage && (
          <p className="text-red-500 text-sm mb-6">{errorMessage}</p>
        )}

        <a
          href="/api/auth/steam"
          className="inline-block bg-gray-900 text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-700 transition-colors"
        >
          Войти через Steam
        </a>
      </div>
    </main>
  );
}
```

- [ ] **Step 2: Запустить все тесты**

```bash
npm test
```

Expected: все тесты PASS

- [ ] **Step 3: Проверить полный flow вручную**

1. Открыть http://localhost:3000 — страница логина
2. Кликнуть "Войти через Steam" — редирект на Steam
3. После логина — редирект на /games?steamId=...
4. Grid игр рендерится
5. Открыть /?error=auth_failed — должно показать сообщение об ошибке

- [ ] **Step 4: Коммит**

```bash
git add app/page.tsx
git commit -m "feat: add home page with Steam login and error handling"
```

---

### Task 9: Vercel Deployment

**Files:** нет новых файлов

- [ ] **Step 1: Создать репозиторий на GitHub и запушить**

```bash
git remote add origin https://github.com/YOUR_USERNAME/steam-random.git
git push -u origin main
```

- [ ] **Step 2: Импортировать проект на Vercel**

Перейти на vercel.com → New Project → выбрать GitHub репозиторий.

- [ ] **Step 3: Добавить environment variables на Vercel**

В настройках проекта Vercel → Environment Variables:
- `STEAM_API_KEY` = твой ключ
- `NEXT_PUBLIC_BASE_URL` = `https://your-app.vercel.app` (URL после первого деплоя)

> Важно: `NEXT_PUBLIC_BASE_URL` нужен для формирования callback URL. Первый деплой может упасть — это нормально. После первого деплоя узнаешь финальный URL, добавляешь его в env и деплоишь снова.

- [ ] **Step 4: Проверить production URL**

Открыть Vercel URL и пройти полный flow: логин → список игр.

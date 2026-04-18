# Steam Games Library — Design Spec

**Date:** 2026-04-18  
**Status:** Approved

## Overview

React веб-приложение на Next.js, где пользователь авторизуется через Steam OpenID и видит список своих игр (обложка, название, часы наигранного). Деплой на Vercel. Полностью stateless — сессии не хранятся.

## Architecture

**Stack:**
- Next.js 15 (App Router)
- React 19
- Tailwind CSS 4
- `openid` npm package — верификация Steam OpenID 2.0
- Vercel — деплой

**Project structure:**
```
steam-random/
├── app/
│   ├── page.tsx                    # Главная: кнопка "Войти через Steam"
│   ├── games/
│   │   └── page.tsx                # Список игр (?steamId=...)
│   └── api/
│       ├── auth/steam/
│       │   └── route.ts            # Инициирует OpenID редирект
│       └── auth/callback/
│           └── route.ts            # Верифицирует ответ Steam, редирект на /games
├── components/
│   ├── GameCard.tsx                # Карточка: обложка + название + часы
│   └── GameList.tsx                # Responsive grid карточек
└── lib/
    └── steam.ts                    # Запросы к Steam Web API
```

## Data Flow

```
[/] → клик "Войти через Steam"
  → GET /api/auth/steam
  → редирект на steamcommunity.com/openid/login
  → пользователь аутентифицируется в Steam
  → редирект на /api/auth/callback?...openid_params...
  → сервер верифицирует OpenID подпись
  → извлекает steamId из openid.claimed_id
  → редирект на /games?steamId=76561198XXXXXXX
  → /games делает server-side запрос к GetOwnedGames
  → рендерит список GameCard
```

**Ключевые принципы:**
- `steamId` передаётся только через URL query param — никакого хранилища
- OpenID верификация — только на сервере (API route)
- Steam API ключ — только в env variable, никогда не уходит на клиент
- Запросы к Steam API — server-side (в Server Component или API route)

## Components

### Pages

**`/` (app/page.tsx)**
- Светлый фон, контент по центру
- Логотип Steam + заголовок + кнопка "Войти через Steam"

**`/games` (app/games/page.tsx)**
- Server Component: получает `steamId` из `searchParams`
- Делает запрос к Steam API (`GetOwnedGames`)
- Передаёт игры в `GameList`
- Показывает количество игр в заголовке

### Components

**GameCard.tsx**
```
┌─────────────────┐
│   [обложка]     │  460x215px Steam capsule image
│                 │
├─────────────────┤
│ Название игры   │
│ 142 ч.          │
└─────────────────┘
```

**GameList.tsx**
- Responsive grid: 4 col desktop / 2 col tablet / 1 col mobile

### UI
- Tailwind CSS, без UI-библиотек
- Системный шрифт (`font-sans`)
- Светлая тема, минимализм

## Error Handling

| Сценарий | Поведение |
|---|---|
| Пользователь отменил логин | Редирект на `/` с `?error=cancelled` |
| Профиль приватный | `/games` показывает friendly message + инструкция сделать профиль публичным |
| Steam API недоступен | Общее сообщение об ошибке на `/games` |
| Невалидный или отсутствующий `steamId` в URL | Редирект на `/` |
| Ошибка верификации OpenID | Редирект на `/` с `?error=auth_failed` |

### Page States (`/games`)
- `loading` — скелетон карточек (Next.js Suspense)
- `error` — приватный профиль или ошибка API
- `empty` — нет игр в аккаунте

## Environment Variables

```env
STEAM_API_KEY=...           # Ключ с steamcommunity.com/dev/apikey
NEXT_PUBLIC_BASE_URL=...    # https://your-app.vercel.app
```

## Steam API

**Авторизация:** Steam OpenID 2.0  
`https://steamcommunity.com/openid/login`

**Список игр:** `IPlayerService/GetOwnedGames/v1`  
```
GET https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/
  ?key=STEAM_API_KEY
  &steamid=STEAMID
  &include_appinfo=1
  &format=json
```

**Обложка игры:**  
`https://media.steampowered.com/steamcommunity/public/images/apps/{appid}/{img_logo_url}.jpg`  
или capsule image:  
`https://cdn.akamai.steamstatic.com/steam/apps/{appid}/header.jpg`

**Важно:** `GetOwnedGames` возвращает данные только если профиль пользователя **публичный**.

## Dependencies

```json
{
  "next": "15.x",
  "react": "19.x",
  "openid": "^1.1.1",
  "tailwindcss": "4.x"
}
```

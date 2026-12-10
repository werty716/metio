# Metio

Web-мессенджер: регистрация по email, личные и групповые чаты, голосовые
звонки 1:1. Тёмный интерфейс, генерируемые аватары, без файлов и видео.

**Статус:** Спринт 1 завершён — реальная регистрация и вход по email,
подтверждение почты, refresh-сессии, сброс пароля, профиль и список сессий.
Чаты и сообщения пока на мок-данных (Спринт 2).

## Стек

- **web:** React 19, TypeScript, Vite, React Router, Lucide
- **api:** NestJS 11, Prisma 6, SQLite
- **shared:** общие типы и имена WebSocket-событий
- **infra:** Docker Compose (Mailpit), Caddy, restic-бэкапы

## Требования

- Node.js 22+
- Docker — опционально, нужен только для Mailpit

## Быстрый старт

```bash
npm install
cp apps/api/.env.example apps/api/.env
npm run db:deploy

npm run dev
```

- Web: http://localhost:5173
- API: http://localhost:3000/api/health

База — файл `apps/api/prisma/dev.db`, PostgreSQL и Docker для неё не нужны.
Чтобы поднять Mailpit для писем:

```bash
docker compose -f infra/docker-compose.yml up -d
```

## Проверки

```bash
npm run typecheck
npm run build

# при запущенном API — сценарий регистрации, входа и сброса пароля
npm run test:auth --workspace @metio/api
```

## Запуск в этом окружении

Node установлен портативно в `../.tools/node-v26.13.1-win-x64`, а PowerShell
блокирует `npm.ps1`, поэтому вызываем `npm.cmd`:

```powershell
$env:PATH = "C:\Users\Honor\Downloads\metio\.tools\node-v26.13.1-win-x64;$env:PATH"
& "C:\Users\Honor\Downloads\metio\.tools\node-v26.13.1-win-x64\npm.cmd" install
& "C:\Users\Honor\Downloads\metio\.tools\node-v26.13.1-win-x64\npm.cmd" run dev
```

## Структура

```
metio-app/
  apps/web/          # React PWA
  apps/api/          # NestJS API + Prisma
  packages/shared/   # типы и контракты
  infra/             # docker-compose, Caddy, бэкапы
  docs/              # архитектура, ERD, OpenAPI, UI
  .github/           # CI
```

## Документация

- [Архитектура](docs/architecture.md) — потоки сообщений и звонков, безопасность
- [ERD](docs/erd.md) — схема БД и решения по ней
- [OpenAPI](docs/openapi.yaml) — REST-контракт MVP
- [UI](docs/ui.md) — токены, маршруты, компоненты, адаптив

## Что уже работает

**Аккаунт (Спринт 1)**

- Регистрация по email с паролем и именем, подтверждение почты по ссылке
- Вход, выход, ротация refresh-токена в httpOnly-cookie
- Сброс пароля по ссылке из письма
- Профиль: имя и цвет аватара
- Список активных сессий с отзывом чужих устройств
- Защита маршрутов: без входа — редирект на `/login`
- Rate limit на вход, регистрацию и сброс пароля, опциональная капча Turnstile
- В dev-режиме ссылки из писем показываются прямо в интерфейсе

**Интерфейс**

- Три колонки: рейл, список чатов, переписка; циановый акцент
- Групповые и личные чаты, непрочитанные, закрепление, поиск
- Отправка сообщений с оптимистичным статусом и демо-ответом
- Ответы на сообщения, черновики в localStorage, «печатает…»
- Создание группы, ссылка-приглашение, составные аватары
- Демо-звонок 1:1 с таймером, mute и историей звонков
- PWA-манифест, иконки, адаптив до 390px

## Ограничения текущей версии

- Чаты, сообщения и звонки пока моковые — реальные появятся в Спринтах 2–4.
- Видеозвонки — неактивная иконка с подсказкой.
- Файлы и эмодзи-пикер не поддерживаются осознанно.
- E2EE появится после MVP.

## Дальше

1. **Спринт 2** — чаты и сообщения в реальном времени через Socket.IO.
2. **Спринт 3** — группы, роли, приглашения, модерация.
3. **Спринт 4** — WebRTC-звонки 1:1, история звонков.
4. **Спринт 5** — Web Push, PWA-офлайн, полировка и нагрузочные проверки.

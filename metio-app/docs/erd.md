# ERD

```mermaid
erDiagram
    users ||--o{ sessions : "имеет"
    users ||--o{ email_tokens : "имеет"
    users ||--o{ chat_members : "состоит"
    users ||--o{ messages : "пишет"
    users ||--o{ push_subscriptions : "подписан"
    users ||--o{ blocks : "блокирует"
    users ||--o{ reports : "жалуется"
    users ||--o{ chats : "создаёт"
    users ||--o{ invites : "создаёт"
    users ||--o{ calls : "инициирует"

    chats ||--o{ chat_members : "включает"
    chats ||--o{ messages : "содержит"
    chats ||--o{ invites : "выдаёт"
    chats ||--o{ calls : "журналирует"

    messages ||--o{ messages : "ответ на"

    users {
        text id PK
        text email UK
        text password_hash
        text display_name
        datetime email_verified_at
        datetime last_seen_at
        datetime created_at
    }

    sessions {
        text id PK
        text user_id FK
        text refresh_hash
        text user_agent
        text ip
        datetime expires_at
        datetime revoked_at
        datetime created_at
    }

    email_tokens {
        text id PK
        text user_id FK
        text type
        text token_hash
        datetime expires_at
        datetime used_at
        datetime created_at
    }

    chats {
        text id PK
        enum type "DIRECT | GROUP"
        text title
        text created_by_id FK
        datetime created_at
    }

    chat_members {
        text chat_id PK,FK
        text user_id PK,FK
        enum role "OWNER | ADMIN | MEMBER"
        datetime joined_at
        integer last_read_id
        datetime muted_until
    }

    messages {
        integer id PK
        text client_msg_id UK
        text chat_id FK
        text sender_id FK
        enum kind "TEXT | SYSTEM"
        text body
        integer reply_to_id FK
        datetime edited_at
        datetime deleted_at
        datetime created_at
    }

    invites {
        text id PK
        text chat_id FK
        text code UK
        text created_by_id FK
        datetime expires_at
        integer max_uses
        integer uses
        datetime created_at
    }

    calls {
        text id PK
        text chat_id FK
        text initiator_id FK
        enum status "RINGING | ACTIVE | ENDED | DECLINED | MISSED"
        datetime started_at
        datetime answered_at
        datetime ended_at
    }

    push_subscriptions {
        text id PK
        text user_id FK
        text endpoint UK
        text p256dh
        text auth
        text user_agent
        datetime created_at
    }

    blocks {
        text blocker_id PK,FK
        text blocked_id PK,FK
        datetime created_at
    }

    reports {
        text id PK
        text reporter_id FK
        text target_type
        text target_id
        text reason
        text status
        datetime created_at
    }
```

## Типы в SQLite

- `uuid` хранится как `TEXT` (Prisma `String` + `@default(uuid())`).
- `timestamptz` — как `datetime` (ISO-8601, UTC).
- `varchar(n)` — как `TEXT`; ограничения длины проверяются на уровне приложения.
- `messages.id` — `INTEGER PRIMARY KEY AUTOINCREMENT` (Prisma `Int`).
- Enum-поля Prisma хранит в SQLite как `TEXT`; допустимые значения заданы enum в схеме.

## Решения по схеме

- **Нет таблицы `attachments`** — файлы не поддерживаются.
- **Нет `call_participants`** — звонки только 1:1, участники выводятся
  из `chats` и `calls.initiator_id`.
- **`messages.id` — глобальный автоинкремент**, а не составной ключ:
  простая курсорная пагинация `WHERE chat_id = ? AND id < ? ORDER BY id DESC`.
- **`chat_members.last_read_id`** вместо счётчика непрочитанных:
  не ломается при удалении сообщений и работает офлайн.
- **`client_msg_id` UNIQUE** — идемпотентность повторной отправки.
- **Прямой чат** — обычная строка `chats` с `type = DIRECT` и двумя
  участниками; уникальность пары обеспечивается на уровне сервиса.

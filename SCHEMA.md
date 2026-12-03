# SCHEMA.md — схема БД SkillSync (Supabase / PostgreSQL 17)

> Источник истины для кода. Актуально на 2 декабря 2026.
> Проект Supabase: `SkillSync` (ref `wfajjprqmxenabkugjaz`, регион ap-southeast-2).
> Применённые миграции: `mvp_core_schema_and_rls`, `seed_skills_dictionary`.
> Все таблицы в схеме `public`, RLS включён на всех. Клиент работает только с ролью `authenticated` (ключ `anon`/publishable). `anon` не имеет доступа ни к одной таблице. `service_role` на клиенте не использовать никогда.

## 1. Обзор связей

```text
auth.users 1──1 profiles 1──* profile_skills *──1 skills
                  │                                  │
                  │ owner_id                         │
                  └──* projects 1──* project_roles 1──* project_role_skills ──> skills
                          │              │
                          │              ├──* applications *──1 profiles (applicant_id)
                          └──* project_members *──1 profiles ; role_id -> project_roles
```

Главная логика: проект → нужные роли (со слотами и навыками) → отклик студента на конкретную роль → владелец принимает → студент автоматически становится участником команды.

## 2. Типы (enum)

| Тип | Значения |
|---|---|
| `profile_status` | `looking_for_team` (ищу команду), `building_project` (собираю проект), `open_to_offers` (открыт к предложениям) |
| `project_stage` | `idea`, `prototype`, `mvp`, `launched` |
| `project_status` | `open` (набор идёт), `closed` (набор закрыт), `archived` (скрыт от всех, кроме владельца) |
| `application_status` | `pending`, `accepted`, `rejected`, `withdrawn` |
| `member_type` | `owner`, `member` |

## 3. Таблицы

### `profiles` — профиль студента
Создаётся автоматически триггером при регистрации (в `auth.users`). Клиент строку не вставляет, только обновляет.

| Колонка | Тип | Примечание |
|---|---|---|
| `id` | uuid PK | = `auth.users.id`, FK `on delete cascade` |
| `username` | text, unique, null | формат `^[a-z0-9_]{3,30}$` |
| `full_name` | text, default `''` | ≤ 100 символов |
| `avatar_url` | text, null | только `http(s)://`, ≤ 500 |
| `bio` | text, default `''` | ≤ 500 |
| `direction` | text, default `''` | направление (например «Frontend», «Дизайн»), ≤ 100 |
| `desired_role` | text, default `''` | желаемая роль в стартапе, ≤ 100 |
| `status` | `profile_status`, default `looking_for_team` | |
| `github_url` | text, null | только `http(s)://`, ≤ 200 |
| `portfolio_url` | text, null | только `http(s)://`, ≤ 200 |
| `created_at`, `updated_at` | timestamptz | `updated_at` обновляется триггером |

### `skills` — справочник навыков (только чтение для клиента)
Заполнен 48 навыками в категориях: Frontend, Backend, Mobile, Data & AI, Design, Product & Business, Engineering. Новые навыки добавляются только через SQL/дашборд.

| Колонка | Тип | Примечание |
|---|---|---|
| `id` | integer PK (identity) | |
| `name` | text unique | например `React` |
| `slug` | text unique | `^[a-z0-9-]+$` |
| `category` | text | для группировки в UI |

### `profile_skills` — навыки студента
| Колонка | Тип | Примечание |
|---|---|---|
| `profile_id` | uuid FK → `profiles` (cascade) | PK (profile_id, skill_id) |
| `skill_id` | integer FK → `skills` (cascade) | |
| `level` | smallint, default 3 | 1..5 |
| `created_at` | timestamptz | |

### `projects` — проекты/команды
| Колонка | Тип | Примечание |
|---|---|---|
| `id` | uuid PK, `gen_random_uuid()` | |
| `owner_id` | uuid FK → `profiles` (cascade) | |
| `title` | text | 3..100 символов |
| `tagline` | text, default `''` | ≤ 140 |
| `description` | text, default `''` | ≤ 3000 |
| `stage` | `project_stage`, default `idea` | |
| `status` | `project_status`, default `open` | |
| `created_at`, `updated_at` | timestamptz | |

Триггер `on_project_created`: после вставки проекта владелец автоматически добавляется в `project_members` с `member_type = 'owner'`.

### `project_roles` — нужные проекту роли
| Колонка | Тип | Примечание |
|---|---|---|
| `id` | uuid PK | |
| `project_id` | uuid FK → `projects` (cascade) | |
| `title` | text | 2..80, например «Frontend-разработчик» |
| `description` | text, default `''` | ≤ 500 |
| `slots` | smallint, default 1 | 1..20, сколько человек нужно |
| `is_open` | boolean, default true | закрывается автоматически, когда слоты заполнены |
| `created_at` | timestamptz | |

Есть `unique (id, project_id)`: это нужно для составных внешних ключей (роль всегда принадлежит тому же проекту).

### `project_role_skills` — навыки, нужные для роли
| Колонка | Тип | Примечание |
|---|---|---|
| `role_id` | uuid FK → `project_roles` (cascade) | PK (role_id, skill_id) |
| `skill_id` | integer FK → `skills` (cascade) | |

### `project_members` — состав команды
| Колонка | Тип | Примечание |
|---|---|---|
| `project_id` | uuid FK → `projects` (cascade) | PK (project_id, profile_id) |
| `profile_id` | uuid FK → `profiles` (cascade) | |
| `role_id` | uuid, null | составной FK `(role_id, project_id)` → `project_roles (id, project_id)`, `on delete set null (role_id)`. У владельца обычно `null` |
| `member_type` | `member_type`, default `member` | |
| `joined_at` | timestamptz | |

Клиент строки не вставляет: владелец добавляется триггером при создании проекта, участники добавляются триггером при принятии отклика.

### `applications` — отклики на роли
| Колонка | Тип | Примечание |
|---|---|---|
| `id` | uuid PK | |
| `project_id` | uuid FK → `projects` (cascade) | |
| `role_id` | uuid, not null | составной FK `(role_id, project_id)` → `project_roles` (cascade) |
| `applicant_id` | uuid FK → `profiles` (cascade) | |
| `message` | text, default `''` | сопроводительное, ≤ 1000 |
| `status` | `application_status`, default `pending` | |
| `created_at`, `updated_at` | timestamptz | |
| `resolved_at` | timestamptz, null | время решения/отзыва |

Ограничение `unique (role_id, applicant_id)`: на одну роль можно откликнуться один раз. После отзыва (`withdrawn`) заявку можно удалить и подать заново (см. политики).

## 4. Функции и триггеры

| Имя | Тип | Что делает |
|---|---|---|
| `set_updated_at()` | trigger | обновляет `updated_at` у `profiles`, `projects` |
| `handle_new_user()` | trigger, SECURITY DEFINER | после регистрации создаёт строку в `profiles` (`full_name` берётся из `raw_user_meta_data.full_name`, обрезается до 100) |
| `handle_new_project()` | trigger, SECURITY DEFINER | добавляет владельца в `project_members` |
| `applications_before_update()` | trigger | проверяет переходы статуса (см. ниже), ставит `updated_at`, `resolved_at` |
| `applications_after_update()` | trigger, SECURITY DEFINER | при `pending → accepted`: проверяет свободные слоты, добавляет участника в `project_members`, закрывает роль (`is_open = false`), если слоты заполнены |
| `role_match_score(p_role_id uuid, p_profile_id uuid default auth.uid())` | RPC, SECURITY INVOKER | возвращает 0..100: какой процент навыков роли есть у студента; `null`, если у роли нет навыков. Вызов: `supabase.rpc('role_match_score', { p_role_id, p_profile_id })` |

Все триггерные функции закрыты от вызова через API (`execute` отозван у `public`, `anon`, `authenticated`). `role_match_score` доступна только `authenticated`.

**Правила переходов статуса отклика** (триггер `applications_before_update`):
- менять статус можно только у `pending`; решённый отклик менять нельзя;
- `pending → withdrawn`: только сам кандидат;
- `pending → accepted | rejected`: только владелец проекта;
- любые другие переходы запрещены; принять отклик при отсутствии свободных слотов нельзя.

## 5. Права доступа и RLS

Права выданы по принципу минимальных: роль `authenticated` получает только нужные операции и только на нужные колонки (колонки `id`, `created_at`, `owner_id` после создания и т. п. клиент изменить не может). Для `anon` всё отозвано.

### `profiles`
| Операция | Кто | Условие |
|---|---|---|
| SELECT | `authenticated` | все профили (витрина участников) |
| UPDATE | `authenticated` | только своя строка (`id = auth.uid()`); колонки: username, full_name, avatar_url, bio, direction, desired_role, status, github_url, portfolio_url |
| INSERT / DELETE | никто | создание: триггер; удаление: каскадом из `auth.users` |

### `skills`
SELECT для `authenticated`; запись только через service-роль/дашборд.

### `profile_skills`
SELECT всем `authenticated`; INSERT/UPDATE(level)/DELETE только для своих строк (`profile_id = auth.uid()`).

### `projects`
| Операция | Условие |
|---|---|
| SELECT | `status <> 'archived'` или ты владелец |
| INSERT | `owner_id = auth.uid()` |
| UPDATE (title, tagline, description, stage, status) | только владелец |
| DELETE | только владелец |

### `project_roles`
SELECT: если виден родительский проект. INSERT/UPDATE/DELETE: только владелец проекта.

### `project_role_skills`
SELECT: если видна роль. INSERT/DELETE: только владелец проекта.

### `project_members`
| Операция | Условие |
|---|---|
| SELECT | если виден проект |
| INSERT | запрещён клиенту (только триггеры) |
| UPDATE (только `role_id`) | владелец проекта (переназначить роль участника) |
| DELETE | строки с `member_type = 'member'`: сам участник (выйти) или владелец (исключить). Владельца удалить нельзя |

### `applications`
| Операция | Условие |
|---|---|
| SELECT | кандидат (свои отклики) или владелец проекта (входящие) |
| INSERT | `applicant_id = auth.uid()`, `status = 'pending'`, роль открыта (`is_open`), проект `open`, кандидат не владелец и ещё не участник проекта |
| UPDATE (только `status`) | владелец или кандидат; допустимые переходы проверяет триггер |
| DELETE | кандидат, только свои отклики со статусом `withdrawn` |

## 6. Что сознательно НЕ входит в MVP

- Приглашения от проекта к студенту (таблица `invitations`), чат, уведомления, Realtime, Storage для аватарок (сейчас только `avatar_url`).
- Хранимая таблица `matches`: скоринг считается на лету функцией `role_match_score`.
- Автоматическое переоткрытие роли, когда участник вышел из команды (владелец вручную ставит `is_open = true`).
- Повторный отклик после `rejected` (уникальность `role_id + applicant_id`).

## 7. Для разработки

- Профили всех пользователей видны любому авторизованному (это витрина). Не храните в `profiles` приватные данные, email живёт только в `auth.users`.
- Типы для `src/types/database.ts` генерируются командой Supabase `generate_typescript_types` для этого проекта.
- Статус отклика меняйте обычным `update ... set status = ...`: добавление в команду и закрытие роли произойдут сами, отдельно ничего вставлять не нужно.
- В Supabase Dashboard → Authentication стоит решить, нужно ли подтверждение email (для демо на конкурсе удобнее отключить).

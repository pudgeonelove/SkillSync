# AGENTS.md — Контекст и правила проекта SkillSync

## 1. О проекте
**SkillSync** — веб-платформа для студенческого тим-мэтчинга (поиск команды, сооснователей и ролей под студенческие проекты, стартапы и хакатоны).
Проект создаётся для конкурса; язык интерфейса — русский.
Единственные источники истины по продукту и БД:
- `SPEC.md` — экраны, сценарии, дизайн-система и требования MVP.
- `SCHEMA.md` — актуальная схема Supabase / PostgreSQL 17, триггеры, RPC и политики RLS.

## 2. Стек и архитектура
- **Фронтенд:** Next.js (App Router) + TypeScript (strict), Tailwind CSS, shadcn/ui, `@supabase/supabase-js` (с `@supabase/ssr` при необходимости для middleware/сессий).
- **Бэкенд и данные:** Supabase (`wfajjprqmxenabkugjaz`, схема `public`, RLS включён на всех таблицах).
- **Визуальный стиль:** тема «ночной хакатон» строго по палитре, шрифтам (*Unbounded*, *Onest*, *JetBrains Mono*) и компонентам из `SPEC.md`. Не использовать дефолтную «серую» вёрстку шаблонов.
- **Принцип модульности:** строго разделять UI-компоненты, хуки/состояние, слой запросов к Supabase и типы данных. Никаких монолитных файлов.

## 3. Структура проекта
```text
src/
├── app/                     # Маршруты Next.js App Router:
│   ├── auth/                # Вход и регистрация (/auth)
│   ├── onboarding/          # Онбординг профиля, 3 шага (/onboarding)
│   ├── page.tsx             # Лента проектов (/)
│   ├── projects/
│   │   ├── new/             # Создание проекта (/projects/new)
│   │   └── [id]/            # Детальная страница проекта (/projects/[id])
│   ├── profile/
│   │   ├── page.tsx         # Свой профиль (/profile)
│   │   └── [id]/            # Профиль другого участника (/profile/[id])
│   └── applications/        # Входящие и исходящие отклики (/applications)
├── types/
│   ├── database.ts          # Типы таблиц, enum и RPC Supabase (profiles, skills, projects, project_roles и др.)
│   └── domain.ts            # Бизнес-типы карточек, навыков, ролей, фильтров и статусов
├── lib/
│   └── supabase/
│       ├── client.ts        # Клиентский инстанс Supabase (только NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY)
│       └── queries.ts       # Изолированные запросы и вызовы RPC (role_match_score) с типизацией и обработкой ошибок
└── components/
    ├── ui/                  # Базовые UI-компоненты (shadcn/ui, адаптированные под палитру SkillSync)
    ├── layout/              # Десктопный сайдбар, мобильная нижняя навигация, обёртки экранов, бейдж откликов
    ├── onboarding/          # Шаги онбординга, выбор навыков с уровнем 1–5
    ├── discovery/           # Карточки проектов, фильтр-панель, кольцо процента совпадения, полоска слотов, модалка отклика
    └── workspace/           # Форма создания/редактирования проекта, списки входящих и исходящих откликов, состав команды
```

## 4. Ключевые правила работы с БД (из `SCHEMA.md`)
- **Безопасность:** на клиенте используется **только** `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable). Использование `service_role` категорически запрещено.
- **Авторизация:** роль `anon` в БД не имеет доступа ни к одной таблице. Все маршруты, кроме `/auth`, защищены и требуют авторизованной сессии (`authenticated`).
- **Автоматика на триггерах БД (не дублировать на клиенте!):**
  - Строка в `profiles` создаётся автоматически при регистрации в `auth.users` — клиент делает только `UPDATE` своего профиля.
  - При создании строки в `projects` владелец автоматически добавляется в `project_members` с `member_type = 'owner'`.
  - При изменении `applications.status` с `'pending'` на `'accepted'` триггер БД сам добавляет кандидата в `project_members` и закрывает роль (`is_open = false`), если все слоты заполнены. Клиент делает только `UPDATE applications SET status = ...`.
- **Скоринг совпадения:** считается через вызов `supabase.rpc('role_match_score', { p_role_id, p_profile_id })`. Если функция вернула `null` (у роли не указаны навыки или у пользователя не заполнены навыки), корректно отображать нейтральный бейдж/прочерк вместо `NaN%`.
- **Границы MVP:** в MVP **нет** таблицы `matches`, приглашений от проектов, чата, уведомлений, Realtime, загрузки файлов в Storage и светлой темы.

## 5. Правила генерации кода
- Писать законченный, рабочий TypeScript-код без заглушек (`TODO`, `// ... остальной код`, пустых обработчиков).
- Все ответы Supabase строго типизировать; у каждого экрана и блока данных реализовывать состояния `loading`, `error` (с возможностью повтора) и `empty`.
- Валидацию форм на клиенте синхронизировать с ограничениями `SCHEMA.md` (длины строк, диапазоны чисел, формат `http(s)://` для ссылок) с понятными сообщениями на русском языке.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

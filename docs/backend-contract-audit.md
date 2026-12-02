# Аудит связки frontend ↔ backend `SPA_backend_swagger`

Дата проверки: 30.11.2026. Источник backend: загруженный пользователем архив `Data_Growth_Forecast-SPA_backend_swagger.zip`, а не только файлы публичного репозитория.

## 1. Контракт REST — совпадение подтверждено статически

FastAPI регистрирует восемь методов с тегом `REST API`. Frontend использует все восемь через сгенерированный `src/api/generated/Api.ts`. Генератор `scripts/generate-api.mjs` получает `/openapi.json`, проверяет полный набор операций и оставляет только домен `REST API`. Методы авторизации намеренно остаются на прямом Axios.

| Backend endpoint | Контракт backend | Вызов frontend | Результат сверки |
|---|---|---|---|
| `GET /api/services` | Bare-массив `ServiceOut`; query `growth_coefficient_min`, `growth_coefficient_max` | `servicesList(params)` в `fetchServices` | Совпадает |
| `POST /api/services` | `multipart/form-data`: `growth_factor_name`, `image_file`, `video_file`; ответ `DraftOut`, HTTP 201 | `servicesCreate({ growth_factor_name, image_file: File, video_file: File })` в `createServiceDraft` | Совпадает; File-типы закреплены при генерации |
| `GET /api/services/draft` | `DraftOut`; если черновика нет — HTTP 404 | `servicesDraft()` в `fetchDraft`; 404 превращается в `null` | Совпадает |
| `PUT /api/services/draft` | JSON: `growth_factor_description`, `growth_coefficient`, `storage_impact_coefficient`; ответ `ServiceOut` | `servicesPublishDraft(data)` | Совпадает |
| `GET /api/services/feed` | Первый опубликованный `ServiceOut`; пустая лента — 404 | `servicesFeedFirst()` | Совпадает |
| `GET /api/services/feed/{service_id}` | `ServiceOut`; query `next: bool`, при `true` переход к следующему с циклическим возвратом к первому | `servicesFeedById(id, { next })` | Совпадает |
| `POST /api/services/{service_id}/like` | JSON `{ "like": 0 \| 1 }`; ответ `LikeOut { like, likes_count }` | `servicesLike(id, { like })` | Совпадает; ответ типизирован |
| `DELETE /api/services/{service_id}` | Логическое удаление владельцем; HTTP 204 | `servicesDelete(id)` | Совпадает |

### Авторизация

| Backend endpoint | Поведение backend | Вызов frontend |
|---|---|---|
| `POST /api/users/register` | JSON `{username, password}`; пароль хранится как bcrypt hash; ответ `{id, username}` | `authApi.register()` |
| `POST /api/users/login` | JSON `{username, password}`; Redis session на 24 часа; `HttpOnly` cookie `session_id` | `authApi.login()` |
| `GET /api/users/me` | Возвращает `{id, username}` по cookie-сессии | `authApi.me()` после успешного входа |
| `POST /api/users/logout` | Удаляет Redis session и cookie | `authApi.logout()` |

Клиенты Axios используют `withCredentials: true`. JWT и Bearer-токен не используются — это соответствует фактическому backend.

## 2. Медиа и reverse proxy

Backend сохраняет изображения в MinIO под `images/<uuid>`, видео — под `videos/<uuid>`, bucket по умолчанию — `media`. `public_url()` возвращает абсолютный URL MinIO. `src/utils/media.ts` переводит его в запрос `/s3/media/...`; Vite удаляет префикс `/s3` и пересылает запрос на `VITE_S3_TARGET` (по умолчанию `http://127.0.0.1:9000`). Запросы `/api` сохраняют путь и идут на FastAPI `VITE_API_TARGET` (по умолчанию `http://127.0.0.1:8000`).


## 3. Проверки, которые выполнены

- Исходники backend из приложенного ZIP распакованы и изучены: `main.py`, `api/rest.py`, `api/auth.py`, `api/deps_auth.py`, модели, DTO, конфигурация, MinIO-клиент, Docker Compose и Alembic migration.
- `python -m compileall` для исходников backend прошёл без синтаксических ошибок.
- FastAPI `app.openapi()` был получен в изолированной проверке с заглушками инфраструктурных клиентов. Проверено наличие всех восьми REST-операций и четырёх auth-операций. Это проверяет регистрацию маршрутов и OpenAPI-схему, но **не** подключение к настоящим PostgreSQL/Redis/MinIO.
- Проверены соответствие generated API путям, HTTP-методам, именам query/body/form-полей backend.
- TypeScript/TSX-файлы frontend прошли синтаксическую проверку. JSON, TOML, SVG, Draw.io XML и размеры иконок проверены.

## 4. Исправления backend в отдельном changed-only пакете

Вместе с frontend передаётся отдельный пакет изменений backend:
1. Добавлена Alembic-миграция `20261130_password_hash`, выравнивающая `users.password_hash` с текущей авторизацией.
2. `main.py` больше не полагается на `Base.metadata.create_all()` для обновления схемы. Перед запуском API требуется `alembic upgrade head`.
3. Для БД, ранее созданной `create_all()` и не имеющей `alembic_version`, README описывает безопасный stamp-переход: `alembic stamp 43d41fcb1561`, затем `alembic upgrade head`. Миграция проверяет наличие столбца перед добавлением.
4. В модели `User.password_hash` допускает `NULL` только для legacy-пользователей. `verify_password` возвращает отказ авторизации вместо 500 для таких аккаунтов.
5. Новые пароли проходят SHA-256 pre-hash перед bcrypt, сохраняя проверку ранее созданных прямых bcrypt-хешей и поддерживая длинные пароли.
6. Добавлена `SESSION_COOKIE_SECURE`; для браузера через HTTPS reverse proxy в backend `.env` задаётся `true`.
7. Для like добавлена Pydantic-схема `LikeOut`. В frontend codegen multipart UploadFile поля принудительно типизируются как `File`, поэтому вызывающий код передаёт объект с бинарными файлами без небезопасного `unknown` cast.
8. Backend README и `.env.example` приведены к фактическим auth endpoint'ам и переменным окружения.

Эти исправления проверены статически и компиляцией Python, но миграция не применялась к реальной базе в этой среде. Необязательные legacy `password_hash` означают, что старые пользователи без пароля не смогут войти до ручного назначения хеша.

## 5. Оставшиеся ограничения backend и методички

1. **Нет серверной RBAC-роли администратора/модератора.** В `User` существуют `id`, `username`, `password_hash`; backend проверяет владение фактором по `creator_user_id`, а не роль `Администратор БД`.
2. **Нет домена заявок и связи «заявка—услуга».** В БД только `users`, `growth_factors`, `likes`; нет таблиц заявок и many-to-many, нет методов создания/изменения/подтверждения заявки или интерфейса модератора.
3. **Нет CLIP/image-search.** В backend нет маршрута или реализации поиска по изображению/эмбеддингам; во frontend нет `transformers.js`.
4. `GET /api/services/feed/{service_id}` отдаёт отдельный опубликованный фактор и используется для страницы подробностей; отдельного URL `/api/services/{id}` в этом backend нет. Функционально страница подробностей есть, но если преподаватель требует именно REST-путь `/services/{id}`, backend route нужно добавить.

Пункты 2–3 — функциональные пробелы публичной методички 2026 для ЛР‑7/ЛР‑6, а не ошибка соединения с текущим API. Они требуют отдельной реализации предметного домена.

## 5. Что не подтверждено живым запуском


**Итог интеграционной сверки:** frontend-контракт точно соответствует восьми REST-методам и четырём методам авторизации из приложенного backend. Полноценная runtime-проверка ожидает запуска сервисов и установки JS-зависимостей; перечисленные выше ограничения backend и методички остаются открытыми.

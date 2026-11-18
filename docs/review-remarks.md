# Результат сверки frontend с backend `SPA_backend_swagger`

## Источники проверки

Проверены доступные исходники публичной ветки [`SPA_backend_swagger`](https://github.com/mrvova1/Data_Growth_Forecast/tree/SPA_backend_swagger): [`main.py`](https://raw.githubusercontent.com/mrvova1/Data_Growth_Forecast/SPA_backend_swagger/main.py), [`api/rest.py`](https://raw.githubusercontent.com/mrvova1/Data_Growth_Forecast/SPA_backend_swagger/api/rest.py), [`api/auth.py`](https://raw.githubusercontent.com/mrvova1/Data_Growth_Forecast/SPA_backend_swagger/api/auth.py), [`api/deps_auth.py`](https://raw.githubusercontent.com/mrvova1/Data_Growth_Forecast/SPA_backend_swagger/api/deps_auth.py), [`schemas/service.py`](https://raw.githubusercontent.com/mrvova1/Data_Growth_Forecast/SPA_backend_swagger/schemas/service.py), [`services/minio_storage.py`](https://raw.githubusercontent.com/mrvova1/Data_Growth_Forecast/SPA_backend_swagger/services/minio_storage.py), [`core/config.py`](https://raw.githubusercontent.com/mrvova1/Data_Growth_Forecast/SPA_backend_swagger/core/config.py), `docker-compose.yml`. Прямой `git clone` и скачивание архива ветки из среды выполнения не сработали из-за недоступности DNS GitHub; отдельные исходные файлы прочитаны через публичный raw-доступ GitHub. Поэтому полный checkout репозитория не заявляется.

## Контракт backend

| Действие | Фактическая реализация backend | Frontend |
|---|---|---|
| Список | `GET /api/services`; bare JSON array; необязательная cookie session вычисляет `is_creator` и `is_liked` | Генерируемый API + `fetchServices` |
| Первый элемент ленты | `GET /api/services/feed`; bare `ServiceOut` | `servicesFeedFirst` |
| Выбранный/следующий элемент | `GET /api/services/feed/{service_id}?next=true`; `next=true` после последнего ID возвращает первый фактор | `servicesFeedById` |
| Черновик | `GET /api/services/draft`; `DraftOut`, отсутствие — 404 | `fetchDraft` превращает 404 в `null` |
| Создание | `POST /api/services`; multipart `growth_factor_name`, `image_file`, `video_file`; `DraftOut` напрямую | `createServiceDraft` |
| Публикация | `PUT /api/services/draft`; JSON `growth_factor_description`, `growth_coefficient`, `storage_impact_coefficient`; `ServiceOut` напрямую | `publishServiceDraft` |
| Like | `POST /api/services/{service_id}/like`; JSON `{like: 0|1}`; ответ `{like, likes_count}` | `toggleServiceLike` |
| Логическое удаление | `DELETE /api/services/{service_id}`; HTTP 204; статус становится `удален` | `deleteService` |
| Регистрация | `POST /api/users/register`; username/password | Прямой Axios `authApi.register` |
| Вход | `POST /api/users/login`; создаёт Redis session и HttpOnly cookie `session_id`; тело ответа содержит message, не JWT | Прямой Axios `authApi.login`, затем `GET /api/users/me` |
| Выход | `POST /api/users/logout`; удаляет Redis session и очищает cookie | Прямой Axios `authApi.logout` |
| Текущий пользователь | `GET /api/users/me`; bare `{id, username}` | Прямой Axios `authApi.me` |

## Существенные исправления frontend

- Убраны JWT Bearer и запись токена в Local Storage. Авторизация основана на HttpOnly cookie `session_id`; клиенты Axios используют `withCredentials: true`.
- Регистрация, вход, `me` и выход выполняются напрямую через Axios, Redux обновляется синхронными actions без thunk и кодогенерации.
- Сервисные ответы обрабатываются как фактические DTO, без предположения об обёртке `{status, data}`.
- Feed URL разделён на первый `/services/feed` и выбор/следующий `/services/feed/{id}`.
- Swagger-кодогенерация запрашивает живой `/openapi.json` backend, генерирует только tag `REST API` и исключает методы авторизации.
- MinIO URL нормализуется с учётом backend bucket `media` и ключей `images/...`, `videos/...`; Vite proxy `/s3` перенаправляет запрос на MinIO.

## Ограничения подтверждения

1. Сам backend и PostgreSQL/Redis/MinIO в этой среде не запущены; реальные HTTP-сценарии не выполнялись.
2. `npm install`, `npm run generate-api` и `npm run build` нужно выполнить локально. Генератор требует запущенный FastAPI на `OPENAPI_URL` (по умолчанию `http://127.0.0.1:8000/openapi.json`).
3. В исходном frontend ZIP находился lock-файл с несовместимыми зависимостями более ранней версии проекта; он удалён. После `npm install` нужно сохранить новый `package-lock.json`.
4. После F5 Redux будет гостевым, но HttpOnly cookie может по-прежнему аутентифицировать HTTP-запросы backend. Это ожидаемая демонстрационная ситуация: UI-роль Redux и серверная cookie-сессия — разные состояния.


## Дополнительная проверка генератора

- `swagger-typescript-api` закреплён на `13.14.0`. Это опубликованный релиз на дату проверки; `13.2.16` из первоначального проекта устарела. Версии до `13.12.2` включительно уязвимы по опубликованному advisory на обработку `servers[0].url`; в архиве используется версия новее исправления. Ветка проекта использует локальный backend Swagger как доверенный источник; всё равно нельзя генерировать клиент из неизвестной OpenAPI-спецификации без проверки её содержимого.


## Исправление импорта ApiEnvelop

- В `src/types/service.ts` экспортированы `ApiEnvelope<T>` и алиас `ApiEnvelop<T>` для совместимости с ранее написанным/сгенерированным кодом.
- Добавлен `src/types/index.ts`, который реэкспортирует типы и позволяет импортировать их как из `../types`, так и из `../types/service`.
- Важно: backend `SPA_backend_swagger` возвращает service DTO без `{status, data}` envelope. Поэтому типы envelope не должны применяться к `GET /services`, feed, draft, like и delete; для них используются `BackendServiceDto`, `BackendDraftDto`, `LikeResult` и HTTP 204 соответственно.

- Для гостевого mock-fallback учтены не только сетевые ошибки без HTTP-ответа, но и коды 502/503/504, а также Vite proxy HTTP 500 с диагностикой `ECONNREFUSED`/proxy error. Ответы backend 4xx и обычные 5xx не подменяются mock-данными.

- Удалён неиспользуемый `src/hooks/useServices.ts` из предыдущей лабораторной, который получал mock через `fetch` вне Redux. Mock fallback для ЛР6 теперь сосредоточен в `fetchServices`/`fetchFeed` и использует Axios только при гостевом offline-сценарии.


## Итог статической проверки после исправления типов

- `ApiEnvelop<T>` и `ApiEnvelope<T>` проверены отдельным запуском TypeScript `--strict --noEmit`; импорт из `src/types/index.ts` проходит.
- Синтаксическая транспиляция выполнена для 23 файлов `.ts/.tsx` без синтаксических диагностик (глобальный TypeScript 5.8.3).
- `node --check scripts/generate-api.mjs` проходит; JSON-файлы `package.json`, `openapi.data-growth.json`, `public/mock/services.json` разбираются; все локальные `$ref` OpenAPI разрешаются.
- Полный `tsc -p tsconfig.json` и `npm run build` не подтверждены: npm install завис на сетевом запросе и завершился по тайм-ауту; внешние зависимости (`react`, `axios`, `@reduxjs/toolkit` и др.) в среде отсутствуют. Поэтому не заявляется успешная проверка типов приложения целиком.

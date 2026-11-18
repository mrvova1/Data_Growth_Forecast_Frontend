# Лабораторная работа №6 — React SPA, Redux Toolkit и Axios

**Backend:** [ветка `SPA_backend_swagger`](https://github.com/mrvova1/Data_Growth_Forecast/tree/SPA_backend_swagger). Контракт frontend сверяется с исходниками этой ветки, а клиент сервисных методов генерируется из её живого `/openapi.json`.

**Тема:** «Прогноз роста объёма данных».
**Расчётный пример:** фактор «Количество пользователей», базовая аудитория — 394 пользователя.
**Цель:** завершение интерфейса пользователя в React.
**Стек по ТЗ:** React 19.3.0, TypeScript 7.0.2, Vite 8.3.4, Redux Toolkit 2.13.0 (с redux-thunk), Axios 1.20.0, React-Bootstrap 2.10.10, React Router, swagger-typescript-api.

> Объём этой ЛР — SPA, описанная в пунктах 4.5–4.6 и функциональных требованиях 5.2–5.6. PWA, Tauri и развёртывание из пункта 4.7 относятся к отдельному этапу и здесь не заявляются как реализованные.

## 1. Запуск

Требуется Node.js `^22.12.0 || ^24.0.0 || >=25.0.0` и npm 10 или совместимая более новая версия.

```bash
# в репозитории backend, ветка SPA_backend_swagger
pip install -r requirements.txt
docker compose up -d
python main.py

# в каталоге frontend
npm install
cp .env.example .env
npm run generate-api
npm run dev
```

Backend должен быть запущен до `npm run generate-api`: скрипт получает реальный Swagger по `OPENAPI_URL`, выбирает только tag `REST API` и генерирует клиент для методов факторов. Открыть `http://localhost:3000`. Swagger backend доступен на `http://127.0.0.1:8000/docs`. Скрипт проверяет наличие всех восьми ожидаемых операций и останавливается с ошибкой, если backend контракт изменился.

Параметры `.env`:

```dotenv
VITE_API_TARGET=http://127.0.0.1:8000
VITE_S3_TARGET=http://localhost:9000
OPENAPI_URL=http://127.0.0.1:8000/openapi.json
```

`/api` проксируется на FastAPI, `/s3` — на MinIO. Backend по умолчанию создаёт bucket `media`; `public_url()` возвращает адреса вида `http://localhost:9000/media/images/<uuid>.png` или `.../media/videos/<uuid>.mp4`. `src/utils/media.ts` преобразует такие URL в `/s3/media/...`, а Vite удаляет префикс `/s3` и проксирует запрос на `VITE_S3_TARGET`. Загрузка файлов выполняется через `POST /api/services` (`multipart/form-data`), MinIO вызывается backend-сервисом.

Проверка production-сборки:

```bash
npm run build
npm run preview
```

## 2. Страницы

### 2.1. Лента — `/feed`, `/feed/:id`

Одна карточка фактора на весь экран: вертикальное видео/постер, название, описание, коэффициенты роста и влияния на объём, количество лайков. Кнопка «Далее» получает следующий фактор через `GET /api/services/feed` для первого фактора и `GET /api/services/feed/{id}?next=true` для следующего. Гость видит данные из mock-коллекции, если API недоступен. Создатель может поставить или убрать лайк (`POST /api/services/{id}/like`).

### 2.2. Плитка — `/tile`

Карточки факторов выводятся из веб-сервиса. Если API недоступен и текущий интерфейс — гостевой, используется `/mock/services.json`. Фильтры Redux хранят минимальное и максимальное значения коэффициента роста. Диапазон передаётся в запрос `GET /api/services` параметрами `growth_coefficient_min` и `growth_coefficient_max`. Для собственных факторов создателя отображается кнопка логического удаления (`DELETE /api/services/{id}`).

Поля фильтра:

- **Рост от** — нижняя граница коэффициента роста, параметр `growth_coefficient_min`;
- **Рост до** — верхняя граница коэффициента роста, параметр `growth_coefficient_max`;
- **Сбросить** — очистить фильтр Redux.

### 2.3. Авторизация — `/login`

Страница содержит переключатель «Вход» / «Регистрация», поля логина и пароля. Все три операции авторизации выполняются напрямую через Axios из `src/api/authApi.ts`; кодогенерация и redux-thunk для них не используются. Backend реализует `POST /api/users/register` с `{username, password}`, `POST /api/users/login` и `GET /api/users/me`. После успешного входа FastAPI создаёт UUID сессии, записывает `session:<session_id>` в Redis с TTL 86400 секунд и устанавливает cookie `session_id` с флагом `HttpOnly`, `SameSite=Lax`. Ответ login содержит сообщение, а не JWT. `GET /api/users/me` возвращает `{id, username}`; эти данные вручную записываются в Redux обычным action.

Выход вызывает `POST /api/users/logout`: backend удаляет ключ `session:<session_id>` из Redis и очищает cookie. JWT Bearer в этой ветке не используется. При F5 Redux намеренно возвращается к гостевому состоянию, а HttpOnly cookie `session_id` сохраняется браузером и продолжает отправляться в запросах. Cookie видна в DevTools → Application → Cookies, но недоступна через `document.cookie` и Local Storage. Выход сбрасывает Redux и фильтр услуг только после успешного ответа backend.

### 2.4. Добавление — `/add`

Страница доступна создателю после входа и состоит из двух шагов:

1. Название фактора, изображение и короткое видео; кнопка «Далее» создаёт черновик `POST /api/services` (`multipart/form-data`).
2. Описание, коэффициент роста и коэффициент влияния на объём; кнопка «Опубликовать фактор» завершает черновик через `PUT /api/services/draft`.

При открытии страницы запрашивается черновик текущего пользователя через `GET /api/services/draft`. Ответ `404` означает штатное отсутствие черновика и отображается как пустое состояние. После создания черновика название и медиафайлы зафиксированы; на шаге публикации редактируются описание и коэффициенты. Изменение названия/файлов после создания черновика не реализовано, поскольку для него нужен отдельный endpoint обновления черновика.

## 3. Redux Toolkit

Store содержит три slice:

| Slice | Данные состояния | Назначение |
|---|---|---|
| `auth` | `isAuthenticated`, `user` | переключение гостевого и пользовательского интерфейса |
| `serviceFilters` | `minGrowth`, `maxGrowth` | диапазон коэффициента роста |
| `services` | `items`, `activeFeed`, `draft`, `loadingCount`, `error`, `dataSource` | каталог, лента, черновик и состояния API |

`configureStore` подключает reducer-ы и стандартный middleware Redux Toolkit, включая `redux-thunk`. Thunk-действия домена факторов описаны в `src/store/servicesSlice.ts`: `fetchServices`, `fetchFeed`, `fetchDraft`, `createServiceDraft`, `publishServiceDraft`, `deleteService`, `toggleServiceLike`. Авторизация и выход намеренно остаются вне thunk: компоненты вызывают Axios и вручную отправляют синхронные actions из `src/store/authSlice.ts`.

При активном запросе отображается затемняющий индикатор, блокирующий элементы управления до завершения запроса. Для просмотра состояния store и последовательности actions используйте [Redux DevTools Extension для Chrome](https://chromewebstore.google.com/detail/redux-devtools/lmhkpmbekcpmknklioeibfkpmmfibljd); `configureStore` включает интеграцию DevTools в режиме разработки автоматически.

## 4. Axios и кодогенерация Swagger

`scripts/generate-api.mjs` получает OpenAPI непосредственно из запущенного backend (`OPENAPI_URL`, по умолчанию `http://127.0.0.1:8000/openapi.json`). Скрипт оставляет только операции с backend-тегом `REST API`, задаёт стабильные `operationId` и генерирует Axios-клиент `src/api/generated/BackendServicesApi.ts`. Обёртка `src/api/generated/Api.ts` предоставляет типизированные методы для thunk в `src/store/servicesSlice.ts`.

```bash
npm run generate-api
```

Авторизационные маршруты с тегом `Пользователи` исключены из генерации. Они вызываются отдельным Axios-клиентом `src/api/authApi.ts`, использующим `withCredentials: true`. Cookie `session_id` передаётся браузером автоматически; вручную формировать заголовок `Authorization: Bearer` не нужно. Сервисные thunk используют только сгенерированный Axios-клиент для backend-запросов; mock-коллекция загружается через Axios внутри тех же thunk только в гостевом offline-сценарии.

## 5. Прокси и media

`vite.config.ts` содержит два маршрута:

- `/api` → `VITE_API_TARGET` (FastAPI, по умолчанию `http://127.0.0.1:8000`);
- `/s3` → `VITE_S3_TARGET` (MinIO S3 API, по умолчанию `http://localhost:9000`).

Нормализация адресов медиа находится в `src/utils/media.ts`. Пустые URL заменяются локальными `public/assets/default-service-image.png` и `public/assets/default-service-video.mp4`.

## 6. Диаграмма прецедентов React-интерфейса

Диаграмма прецедентов UML подготовлена в векторном формате `docs/react-use-cases.svg`; исходная схема Mermaid также сохранена в `docs-react-use-cases.mmd`.

![Диаграмма прецедентов React SPA](docs/react-use-cases.svg)

## 7. Порядок скриншотов для защиты

| № | Что показать | Где открыть |
|---:|---|---|
| 1 | Mock-лента без запущенного сервиса | `/feed`, backend остановлен; DevTools → Network |
| 2 | Mock-плитка без запущенного сервиса | `/tile`, DevTools → Network → `mock/services.json` |
| 3 | Лента с данными веб-сервиса | `/feed`, backend запущен |
| 4 | Плитка с данными веб-сервиса и параметрами фильтра | `/tile`, Network → `GET /api/services?...` |
| 5 | Авторизация и переключение меню на «Выход» | `/login`, затем меню создателя |
| 6 | Страница добавления и форма создания черновика | `/add` |
| 7 | Изменённые записи БД и соответствующие карточки на фронтенде | PostgreSQL/Adminer и `/tile` |
| 8 | Логическое удаление / изменение лайка в БД и на фронтенде | `/tile` и `/feed/:id` |
| 9 | Состояние Redux после F5 — гость; сессия осталась | Redux DevTools; Application → Cookies → `session_id` (HttpOnly) |
| 10 | Запрос плитки создателя с cookie `session_id` и признаком `is_creator` | Insomnia/Postman: заголовок `Cookie: session_id=<value>`, `GET /api/services` |
| 11 | Все slice и состояние store | `src/store/authSlice.ts`, `filtersSlice.ts`, `servicesSlice.ts`, `store.ts` |
| 12 | Axios в сгенерированном REST-клиенте и отдельном auth-клиенте | `src/api/generated/BackendServicesApi.ts`, `src/api/generated/Api.ts`, `src/api/authApi.ts` |
| 13 | Методы API и thunk-обёртки | `src/api/generated/Api.ts`, `src/store/servicesSlice.ts` |
| 14 | Вызов API-методов из тематических thunk-действий | `src/store/servicesSlice.ts`, `fetchServices`, `createServiceDraft`, `toggleServiceLike` |
| 15 | AJAX к FastAPI через Vite proxy | DevTools → Network → `/api/...` |
| 16 | Имя и адрес изображения/видео из MinIO через S3 proxy | DevTools → Network → `/s3/...`, `src/utils/media.ts`, `vite.config.ts` |

Перед скриншотами 1–2 остановить FastAPI: гостевой frontend должен перейти на `public/mock/services.json`. Для скриншотов 3–8 запустить backend ветки `SPA_backend_swagger`, PostgreSQL, Redis и MinIO; зарегистрировать пользователя, войти и создать несколько факторов. Для скриншота 9 выполнить F5: Redux станет гостевым, а в Application → Cookies останется HttpOnly `session_id`. Для скриншота 10 скопировать значение `session_id` из Application → Cookies и добавить в Postman/Insomnia заголовок `Cookie: session_id=<value>`; вызвать `GET /api/services`, у собственного фактора должно быть `is_creator: 1`. Перед скриншотами 12–14 запустить `npm run generate-api` при работающем backend.

## 8. Контрольные вопросы

**1. Из чего состоит схема Redux Toolkit?**

`reducer` описывает переходы состояния в ответ на actions; `store` хранит единое дерево состояния и предоставляет `dispatch`/`getState`; middleware перехватывает dispatch и позволяет выполнять побочные действия. `configureStore` объединяет reducer-ы, подключает стандартные middleware и Redux DevTools. `redux-thunk` позволяет dispatch-функции, которая выполняет асинхронную работу и затем отправляет обычные actions.

**2. Что такое Axios?**

Axios — HTTP-клиент для браузера и Node.js. Он поддерживает методы GET/POST/PUT/DELETE, параметры запросов, заголовки, сериализацию JSON, `FormData`, interceptors, тайм-ауты и обработку HTTP-ошибок. В проекте сгенерированный Axios-клиент используется thunk-действиями домена `services`. Операции `register`, `login`, `me` и `logout` вызываются напрямую через отдельный Axios-клиент с `withCredentials: true`; Redux обновляется синхронными actions.

**3. Для чего нужны Local Storage и Cookie?**

Local Storage хранит пары ключ–значение в браузере и сохраняет их между перезапусками вкладки и обновлениями страницы; значение доступно JavaScript. Cookie браузер автоматически отправляет на сервер в подходящих запросах; `HttpOnly` cookie недоступна JavaScript, а `Secure` и `SameSite` задают ограничения передачи. В backend используется не JWT, а Redis-backed сессия. FastAPI устанавливает HttpOnly cookie `session_id`; значение хранится в Redis как `session:<session_id>`. После F5 Redux становится гостевым, но браузер продолжает отправлять cookie. Для Postman/Insomnia значение `session_id` можно скопировать из DevTools → Application → Cookies и передать как `Cookie: session_id=...`.

**4. Что такое CORS и обратный прокси?**

CORS — браузерный механизм контроля доступа к ресурсам другого origin. Обратный прокси принимает запрос от браузера на origin фронтенда и пересылает его на другой сервер. В Vite `/api` перенаправляется на FastAPI, а `/s3` — на MinIO. Backend возвращает публичные URL из `MINIO_PUBLIC_BASE_URL` с bucket `media`; frontend переписывает их в `/s3/media/...`, поэтому браузер запрашивает файлы через origin React-приложения.

**5. Что такое BFF и GraphQL?**

BFF (Backend for Frontend) — отдельный серверный слой, адаптирующий API и данные под конкретный клиент. GraphQL — язык запросов и runtime для API, в котором клиент задаёт необходимые поля и связанные сущности через схему типов. В текущей лабораторной используется REST API, а не BFF/GraphQL.

**6. Что такое Next.js и SSG?**

Next.js — React-фреймворк с маршрутизацией и несколькими способами формирования страниц. SSG (Static Site Generation) — предварительная генерация HTML во время сборки или обновления сайта; готовые страницы могут раздаваться как статические файлы. Текущий проект — SPA на Vite, без Next.js и SSG.

**7. Что такое FSD?**

FSD (Feature-Sliced Design) — архитектурный подход к организации фронтенда по слоям и бизнес-сущностям. Типовые слои: `app`, `pages`, `widgets`, `features`, `entities`, `shared`. В этой лабораторной структура упрощённая, но слои API, store, pages, components и types разделены по назначению.

## 9. Структура проекта

```text
src/
├── api/
│   ├── generated/Api.ts
│   ├── generated/BackendServicesApi.ts
│   ├── authApi.ts
│   └── index.ts
├── components/
├── pages/
│   ├── AddServicePage.tsx
│   ├── FeedPage.tsx
│   ├── LoginPage.tsx
│   └── TilePage.tsx
├── store/
│   ├── authSlice.ts
│   ├── filtersSlice.ts
│   ├── servicesSlice.ts
│   ├── session.ts
│   ├── hooks.ts
│   └── store.ts
├── types/
│   ├── index.ts
│   └── service.ts
└── utils/
scripts/generate-api.mjs
openapi.data-growth.json
vite.config.ts
```


### Формат ошибок FastAPI

Для `HTTPException` фронтенд читает `detail`, для сетевых ошибок показывает сообщение Axios. Формы service response сверяются с DTO backend: список возвращает массив, feed/draft — DTO, like — объект `{like, likes_count}`, удаление — `204 No Content`. Фронтенд не требует универсальной обёртки `{status, data}` для этих методов. Совместимые типы `ApiEnvelope` и `ApiEnvelop` экспортируются из `src/types/service.ts` для кода, которому действительно нужен envelope; это не меняет фактические ответы REST API.

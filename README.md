# Лабораторные работы №6–7 — React SPA, Redux Toolkit, Axios, PWA и HTTPS

**Backend:** [ветка `SPA_backend_swagger`](https://github.com/mrvova1/Data_Growth_Forecast/tree/SPA_backend_swagger). Контракт frontend сверяется с исходниками этой ветки, а клиент сервисных методов генерируется из её живого `/openapi.json`.

**Тема:** «Прогноз роста объёма данных».
**Расчётный пример:** фактор «Количество пользователей», базовая аудитория — 394 пользователя.
**Цель:** завершение интерфейса пользователя в React.
**Стек по ТЗ:** React 19.3.0, TypeScript 7.0.2, Vite 8.3.4, Redux Toolkit 2.13.0 (с redux-thunk), Axios 1.20.0, React-Bootstrap 2.10.10, React Router, swagger-typescript-api.

В этом комплекте сохранена нумерация из задания, присланного пользователем: исправления ЛР‑6 и PWA/Pages/HTTPS-блок, названный в задании ЛР‑7. В текущей публичной редакции `iu5git/Web` 2026 распределение другое: ЛР‑6 — подключение backend и CLIP image-search; ЛР‑7 — интерфейс заявок, авторизация и модерация; ЛР‑8 — Redux-фильтры, адаптивность, PWA, GitHub Pages и Tauri (Tauri в задании ЛР‑7 не требуется и не реализован). Перед сдачей название и нумерацию нужно сверить с вариантом преподавателя.

## 1. Запуск

Требуется Node.js `^22.12.0 || ^24.0.0 || >=25.0.0` и npm 10 или совместимая более новая версия.

```bash
# в репозитории backend, ветка SPA_backend_swagger
pip install -r requirements.txt
cp .env.example .env
docker compose up -d
alembic upgrade head
python main.py

# в каталоге frontend
npm install
cp .env.example .env
npm run generate-api
npm run dev
```

Открыть `https://localhost:3000`. При первом запуске `vite-plugin-mkcert` может запросить установку локального корневого сертификата. Для работы на телефоне сертификат CA нужно дополнительно установить на телефон — см. `docs/lab7-setup.md`.

Backend должен быть запущен до `npm run generate-api`: скрипт получает реальный Swagger по `OPENAPI_URL`, выбирает только tag `REST API` и генерирует клиент для методов факторов. Swagger backend доступен на `http://127.0.0.1:8000/docs`; браузер обращается к нему через HTTPS-origin Vite по `/api`. Скрипт проверяет наличие всех восьми ожидаемых операций и останавливается с ошибкой, если backend контракт изменился.

Параметры `.env`:

```dotenv
VITE_API_TARGET=http://127.0.0.1:8000
VITE_S3_TARGET=http://127.0.0.1:9000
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

Экран показывает **одно текущее состояние**, а не две формы одновременно. В верхней части отображается статус записи: `Новая запись`, `Черновик` или `Опубликован`.

- В состоянии `Новая запись` пользователь вводит название и выбирает изображение и короткое видео. Кнопка `Создать черновик` вызывает `POST /api/services` (`multipart/form-data`).
- После успешного ответа форма создания скрывается. Отображается только сохранённый черновик и форма его публикации: описание, коэффициент роста, коэффициент влияния на объём. Кнопка `Опубликовать фактор` вызывает `PUT /api/services/draft`.
- После успешной публикации показывается статус `Опубликован` и кнопка перехода к факторам.

При открытии страницы запрашивается черновик текущего пользователя через `GET /api/services/draft`. Ответ `404` означает штатное отсутствие черновика. Название и медиафайлы после создания не редактируются: для этого в backend нет отдельного endpoint обновления.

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

`scripts/generate-api.mjs` получает OpenAPI непосредственно из запущенного backend (`OPENAPI_URL`, по умолчанию `http://127.0.0.1:8000/openapi.json`). Скрипт оставляет только операции с backend-тегом `REST API`, задаёт стабильные `operationId` и генерирует Axios-клиент `src/api/generated/Api.ts`, который напрямую импортируется в `src/api/index.ts` и используется thunk в `src/store/servicesSlice.ts`.

```bash
npm run generate-api
```

Авторизационные маршруты с тегом `Пользователи` исключены из генерации. Они вызываются отдельным Axios-клиентом `src/api/authApi.ts`, использующим `withCredentials: true`. Cookie `session_id` передаётся браузером автоматически; вручную формировать заголовок `Authorization: Bearer` не нужно. Сервисные thunk используют сгенерированный Axios-клиент для backend-запросов; mock-коллекция загружается через Axios внутри тех же thunk в двух случаях: статическая сборка GitHub Pages и гостевой offline-fallback локальной сборки.

## 5. Прокси и media

`vite.config.ts` содержит два маршрута:

- `/api` → `VITE_API_TARGET` (FastAPI, по умолчанию `http://127.0.0.1:8000`);
- `/s3` → `VITE_S3_TARGET` (MinIO S3 API, по умолчанию `http://localhost:9000`).

Нормализация адресов медиа находится в `src/utils/media.ts`. Пустые URL заменяются локальными `public/assets/default-service-image.png` и `public/assets/default-service-video.mp4`.

## 6. Диаграмма прецедентов React-интерфейса

Диаграммы построены в одном редактируемом файле diagrams.net: `docs/Data_Growth_Forecast_Diagrams.drawio` (6 страниц: прецеденты, ER, классы/компоненты, две последовательности, deployment). Экспортированные SVG/PNG используются для вставки в отчёт. Диаграмма прецедентов использует одного актёра `Администраторы БД`; названия прецедентов соответствуют действиям интерфейса. Переключатель `Регистрация` действительно находится на странице `/login` рядом с `Вход`.

![Диаграмма прецедентов React SPA](docs/react-use-cases.svg)

Исходник всех диаграмм для редактирования: [`Data_Growth_Forecast_Diagrams.drawio`](docs/Data_Growth_Forecast_Diagrams.drawio).

ER-модель, схема типов Redux и последовательности API сверены с исходниками frontend и backend ветки `SPA_backend_swagger`:

![ER-модель](docs/lab6-er.svg)

![Типы приложения и Redux store](docs/lab6-classes.svg)

![Последовательность регистрации и авторизации](docs/lab6-sequence-auth.svg)

![Последовательность создания черновика и публикации](docs/lab6-sequence-publish.svg)

## 7. Порядок скриншотов для задания PWA/HTTPS

Подробная последовательность из 17 кадров соответствует заданию из сообщения пользователя и находится в [`docs/lab7-setup.md`](docs/lab7-setup.md): Pages/mock и установка PWA; фильтрация и сохранение Redux-фильтра после перехода в подробности; адаптивный режим; подключение телефона к backend через LAN IP; авторизация и три backend-страницы; сертификат и HTTPS; размеры карточек, колонок и отступов.

Для отдельной защиты SPA/backend-интеграции см. `docs/requirements-matrix.md` и `docs/review-remarks.md`: там описаны вход/регистрация, API, Redux thunk и создание/публикация фактора. Полное распределение требований публичных ЛР‑6/7/8 и недостающие предметные функции перечислены в матрице и отчёте аудита.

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
│   ├── generated/
│   │   └── Api.ts
│   ├── authApi.ts
│   └── index.ts
├── components/
├── config/
├── pages/
├── store/
├── types/
└── utils/
scripts/
├── generate-api.mjs
└── copy-spa-fallback.mjs
docs/
└── Data_Growth_Forecast_Diagrams.drawio
```

### Формат ошибок FastAPI

Для `HTTPException` фронтенд читает `detail`, для сетевых ошибок показывает сообщение Axios. Формы service response сверяются с DTO backend: список возвращает массив, feed/draft — DTO, like — объект `{like, likes_count}`, удаление — `204 No Content`. Фронтенд не требует универсальной обёртки `{status, data}` для этих методов. Совместимые типы `ApiEnvelope` и `ApiEnvelop` экспортируются из `src/types/service.ts` для кода, которому действительно нужен envelope; это не меняет фактические ответы REST API.


## 10. Задание PWA/адаптивности/Pages/HTTPS (в сообщении пользователя — ЛР‑7)

> В переданном задании этот блок назван ЛР‑7. В текущей публичной методичке `iu5git/Web` 2026 адаптивность/PWA/Pages указаны в ЛР‑8; публичная ЛР‑7 посвящена интерфейсу заявок, а ЛР‑6 включает CLIP image-search. Сохранены требования и нумерация из вашего задания; разницу с публичной программой и не реализованные backend-зависимые пункты см. в [`docs/lab6-lab7-delivery.md`](docs/lab6-lab7-delivery.md).

### 10.1. GitHub Pages: только mock

GitHub Pages публикует только статический frontend. Для него используется команда:

```bash
npm run build:pages
npm run deploy
```

`build:pages` выставляет `BASE_URL=/Data_Growth_Forecast_Frontend/`, а `deploy` копирует `dist/index.html` в `dist/404.html` для вложенных маршрутов React Router и отправляет сборку в ветку `gh-pages`. После включения **Settings → Pages → Deploy from a branch → `gh-pages` → `/ (root)`** приложение доступно по адресу:

`https://mrvova1.github.io/Data_Growth_Forecast_Frontend/`

Сборка Pages работает только с `public/mock/services.json`: `IS_STATIC_DEMO` включает mock-режим для ленты и плитки, а маршруты входа и добавления не обращаются к недоступному на Pages backend. В нижней панели отображается `Mock`. GitHub Pages не запускает FastAPI, PostgreSQL, Redis или MinIO.

### 10.2. PWA

`vite-plugin-pwa` формирует `manifest.webmanifest` и service worker. В manifest заданы имя приложения, описание, `start_url`, `scope`, режим `standalone`, цвет темы и иконки `pwa-192x192.png` / `pwa-512x512.png`. Service worker регистрируется в `src/main.tsx` через `registerSW({ immediate: true })`; в precache включены frontend assets и mock JSON. После публикации Pages открыть адрес на телефоне и выбрать в меню браузера `Установить приложение` / `Добавить на главный экран`.

### 10.3. HTTPS и reverse proxy на Node.js

Vite поднимается с `host: 0.0.0.0`, портом `3000` и `vite-plugin-mkcert`. Сервер принимает HTTPS с браузера телефона; frontend вызывает относительные `/api/*` и `/s3/*`, а Vite proxy пересылает их на локальные сервисы ноутбука:

- `/api` → `VITE_API_TARGET=http://127.0.0.1:8000` (FastAPI);
- `/s3` → `VITE_S3_TARGET=http://127.0.0.1:9000` (MinIO).

Таким образом, браузер телефона не отправляет запросы прямо на HTTP backend: соединение браузер → Node.js защищено HTTPS, а HTTP используется только внутри ноутбука между reverse proxy и локальными сервисами. Телефон и ноутбук должны находиться в одной локальной сети. На телефоне устанавливается доверенный `.cert/rootCA.pem`; закрытый `.cert/rootCA-key.pem` не копируется и не коммитится. Каталог `.cert/` создаётся плагином и исключён из Git. Полная инструкция приведена в `docs/lab7-setup.md`.

### 10.4. Адаптивность

| Параметр | Значение в CSS | Назначение |
|---|---|---|
| Минимальная ширина карточки | `270px` | `repeat(auto-fit, minmax(min(100%, 270px), 1fr))` |
| Отступ между карточками | `9px` до `370px`, `13px` до `460px`, `16px` базово, `18px` от `700px`, `20px` от `1080px` | Настройка плотности сетки |
| Узкий телефон | до `460px` | одна колонка карточек, поля формы в один столбец |
| Узкие элементы фильтра | до `420px` | уплотняется сетка контролов фильтра |
| Низкий viewport | высота до `600px` | уменьшаются верхняя панель, нижняя навигация и вертикальные отступы |
| Планшет/широкий телефон | от `700px` | оболочка приложения до `1180px`, 2–3 колонки при наличии ширины |
| Desktop | от `1080px` | сетка `auto-fit`; в оболочке до `1180px` реально помещается до 3 карточек по 270px |

Количество колонок зависит от ширины контейнера, а не задаётся как фиксированное число: при минимуме 270px браузер создаёт столько колонок, сколько помещается после вычета gap и внутренних отступов. На узком мобильном экране действует отдельное правило одной колонки.

### 10.5. Диаграмма развёртывания

![Диаграмма развёртывания ЛР7](docs/lab7-deployment.svg)

### 10.6. Скриншоты ЛР‑7

Порядок из 17 скриншотов, включая установку PWA, сохранение фильтра после перехода в подробности и обратно, адаптивный режим, работу через IP ноутбука, HTTPS и точные размеры сетки: `docs/lab7-setup.md`.

## 11. Контрольные вопросы к PWA/адаптивности (в публичной методичке — ЛР‑8; в переданном задании — ЛР‑7)

**1. Что такое Flux?**

Flux — архитектура однонаправленного потока данных: View отправляет action через dispatcher, store обновляет состояние, затем View получает новое состояние. Redux использует этот принцип, но сводит dispatcher/store/reducer к формализованной модели с одним централизованным store.

**2. Из чего состоит схема Redux (store, reducer, dispatch, action)?**

`store` хранит текущее состояние приложения; `action` описывает событие (объект с `type` и данными); `dispatch(action)` передаёт action в Redux; `reducer(state, action)` вычисляет новое состояние. React подписывается на store и перерисовывает необходимые компоненты. Асинхронный thunk выполняет побочную операцию и затем dispatch-ит обычные actions `pending`, `fulfilled` или `rejected`.

**3. Какие существуют виды нативных и устанавливаемых приложений?**

- Native — отдельное приложение для конкретной ОС, использующее её SDK (например, Swift/SwiftUI для iOS, Kotlin для Android).
- Cross-platform — один проект для нескольких ОС (например, Flutter или React Native).
- Desktop web-wrapper — веб-интерфейс в настольной оболочке, например Tauri или Electron; Tauri использует WebView и системный backend на Rust.
- PWA — веб-приложение с manifest и service worker, которое браузер может установить на главный экран и запускать в отдельном окне; при этом оно остаётся web-приложением.

**4. Что такое GitHub Pages?**

GitHub Pages — хостинг статических файлов сайта из репозитория или ветки публикации. Он отдаёт HTML, CSS, JS и другие assets, но не запускает FastAPI/Node backend как серверный процесс. Поэтому в этой работе на Pages работает mock-режим, а backend-сценарий запускается на ноутбуке через локальный HTTPS reverse proxy.

**5. Как устроена адаптивная сетка приложения?**

CSS Grid использует `repeat(auto-fit, minmax(min(100%, 270px), 1fr))`. Минимум карточки равен 270px, браузер вычисляет количество колонок из ширины родителя; на экранах до 460px явно устанавливается одна колонка. Дополнительные breakpoints 700px и 1080px изменяют ширину оболочки, gap и размеры элементов.

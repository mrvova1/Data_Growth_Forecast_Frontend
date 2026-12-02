# Матрица соответствия ТЗ (ЛР6)

Матрица составлена по приложению 1 к ТЗ, разделам 4.5–4.6 и 5.2–5.6, а также разделу 6.2 исходной РПЗ.

| Требование ТЗ | Реализация в SPA | Проверка |
|---|---|---|
| 4.5: гостевая SPA, плитка и лента | `src/pages/TilePage.tsx`, `src/pages/FeedPage.tsx` | Открыть `/tile` и `/feed` без входа |
| 4.5: mock-данные | `public/mock/services.json`, Axios внутри `fetchServices`/`fetchFeed`; guest-only fallback при недоступности backend | Остановить FastAPI и открыть плитку/ленту; fallback учитывает также HTTP 500 от Vite proxy с ECONNREFUSED |
| 4.6: Redux Toolkit и redux-thunk | `src/store/store.ts`, `createAsyncThunk` в `servicesSlice.ts`; auth slice обновляется синхронными actions | Redux DevTools; изучить thunk pending/fulfilled/rejected |
| 4.6: сессии пользователей | `authApi` (прямой Axios), синхронные Redux actions; HttpOnly cookie `session_id` + Redis; `GET /users/me` | Регистрация, вход, F5, выход |
| 4.6: Axios и Swagger/OpenAPI | `axios` и `swagger-typescript-api` закреплены в `package.json`; `scripts/generate-api.mjs` получает живой backend OpenAPI и генерирует `src/api/generated/Api.ts`, импортируемый из `src/api/index.ts` и используемый thunk | `npm run generate-api`; проверить методы и ошибки в Network |
| 4.6: удаление контента | `deleteService` → `DELETE /api/services/{id}` | Удалить свой фактор и проверить статус в БД |
| 4.6: оценка контента | `toggleServiceLike` → `POST /api/services/{id}/like` | Поставить и убрать лайк |
| 4.7: хранение фильтра коэффициента | `filtersSlice.ts`; фильтр хранит min/max коэффициента роста | Изменить диапазон и проверить Redux |
| 5.2: нижнее меню на всех страницах | `BottomNav.tsx`, `AppLayout.tsx` | Перейти по всем страницам |
| 5.3: вход и регистрация | `LoginPage.tsx`, `authSlice.ts` | Регистрация и вход создателя |
| 5.4: плитка, диапазон, открытие ленты, удаление | `TilePage.tsx`, `ServiceFilters.tsx`, `ServiceCard.tsx` | Фильтр, открытие карточки, удаление собственного фактора |
| 5.5: лента, следующее видео, описание, коэффициенты, лайк | `FeedPage.tsx` | Перейти к следующему фактору и изменить лайк |
| 5.6: черновик, фото, видео, публикация | `AddServicePage.tsx`; `POST /services` создаёт черновик, `PUT /services/draft` публикует | Создать черновик и опубликовать. После создания медиа и название не редактируются; обновляются описание и коэффициенты |
| 6.2.1: браузер с HTML5 video и JavaScript | React SPA, элемент `<video>` | Firefox или совместимый браузер |
| 6.2.2: React, TypeScript, Vite | Версии закреплены в `package.json` | `npm install`, `npm run build` |
| 6.2.3: Redux Toolkit, Axios, React-Bootstrap | Версии закреплены в `package.json`; `configureStore` включает redux-thunk middleware из Redux Toolkit | Просмотр `package.json` и `src/store/store.ts` |

## Контракт API и состояния

Контракт сверяется с приложенным backend `SPA_backend_swagger`: `GET /api/services` возвращает массив `ServiceOut` без envelope; feed использует `/api/services/feed` и `/api/services/feed/{service_id}?next=true`; draft — bare `DraftOut` и HTTP 404 при отсутствии; like — `LikeOut {like, likes_count}`; delete — HTTP 204. Загрузка файлов типизируется как `File` и кодируется Axios в multipart. Backend использует Redis session и HttpOnly cookie `session_id`, не JWT Bearer. При `next=true` backend циклически возвращает первый опубликованный фактор после последнего.

## Реализация PWA/адаптивного блока (ЛР‑8 в публичной методичке 2026; в переданном задании — ЛР‑7)

| Требование PWA-блока (в присланном задании ЛР‑7; в публичной методичке ЛР‑8) | Реализация | Проверка |
|---|---|---|
| GitHub Pages (только mock) | `npm run build:pages`, `npm run deploy`, `IS_STATIC_DEMO`, mock `public/mock/services.json`, `404.html` для BrowserRouter | Открыть Pages на телефоне; в Network нет запросов к backend API |
| PWA | `vite-plugin-pwa`, `manifest.webmanifest`, service worker, иконки 192/512 | Установить приложение через браузер телефона; проверить запуск из ярлыка |
| Адаптивность 3 основных страниц | CSS Grid и media queries для ленты, плитки и добавления/авторизации | Device Toolbar: 390px, 768px и desktop |
| HTTPS reverse proxy Node.js | Vite `0.0.0.0:3000`, `vite-plugin-mkcert`, proxy `/api` и `/s3` | Телефон открывает `https://LAN_IP:3000`, сертификат доверенный |
| Backend через IP ноутбука | Запросы браузера идут на Node.js; proxy направляет `/api` к FastAPI и `/s3` к MinIO по локальной сети ноутбука | Авторизация, лента, плитка, добавление факторов |


## Дополнение по редакции методички


## Порядок демонстрации SPA/backend-интеграции (блок ЛР‑6 в переданном комплекте)

16 скриншотов по заданию: 1–2 mock-страницы без backend; 3–6 четыре страницы с backend (лента, плитка, авторизация, добавление); 7–8 изменение БД и отражение в UI; 9 вход → F5 → гостевой Redux при оставшейся HttpOnly cookie; 10 ручная передача `Cookie: session_id=...` в Insomnia/Postman и `is_creator: 1`; 11–12 Redux slices/store и Axios-кодогенерация; 13–14 вызов тематических сгенерированных методов из thunk; 15–16 Network `/api` через proxy и MinIO `/s3/media/...`. Подробные шаги содержатся в README.


- В runtime-коде нет старого `useServices` из ЛР5 и нет `fetch` для домена услуг. `fetch` используется только Node-скриптом генерации для чтения `/openapi.json`; backend-запросы услуг идут через сгенерированный Axios-клиент и Redux thunk.


Порядок 17 скриншотов ЛР‑7 и инструкции по сертификатам находятся в `docs/lab7-setup.md`.


## Сверка с текущей публичной методичкой курса


Полное сравнение с публичными требованиями и недостающие backend-зависимые функции приведены в `docs/lab6-lab7-delivery.md` и `docs/backend-contract-audit.md`.


## Проверка против полной публичной методички 2026


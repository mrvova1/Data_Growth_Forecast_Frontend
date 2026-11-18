/**
 * The backend session cookie is HttpOnly and is managed by FastAPI/Redis.
 * JavaScript intentionally does not read, write, or clear it. The browser
 * sends it automatically because both API clients use withCredentials=true.
 */
export const BACKEND_SESSION_COOKIE = 'session_id';

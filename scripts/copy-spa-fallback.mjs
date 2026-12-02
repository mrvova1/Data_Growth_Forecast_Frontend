import { copyFile } from 'node:fs/promises';

// GitHub Pages serves 404.html for nested BrowserRouter paths. Reusing the
// built index lets React Router resolve /feed, /tile and /feed/:id on refresh.
await copyFile(new URL('../dist/index.html', import.meta.url), new URL('../dist/404.html', import.meta.url));
console.log('Created dist/404.html for GitHub Pages SPA route fallback.');

/** GitHub Pages build (`vite build --mode pages`) is always static and uses mock data only. */
export const IS_STATIC_DEMO = import.meta.env.MODE === 'pages';

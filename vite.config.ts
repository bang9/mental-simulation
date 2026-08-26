import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base './' + hash routing keeps the app deployable to GitHub Pages as-is.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});

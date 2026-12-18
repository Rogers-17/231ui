import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs, so the built app also works from a sub-path.
  base: './',
  plugins: [react()],
});

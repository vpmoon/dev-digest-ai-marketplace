import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Base path matches the GitHub Pages project URL:
// https://<owner>.github.io/dev-digest-ai-marketplace/
export default defineConfig({
  plugins: [react()],
  base: '/dev-digest-ai-marketplace/',
});

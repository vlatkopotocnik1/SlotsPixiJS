import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: false,
  root: '.',
  server: {
    fs: { allow: ['.', '..'] },
  },
});

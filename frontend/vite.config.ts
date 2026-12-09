import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // 開発中は /api を backend（npm run dev -w backend）へ中継する
    proxy: { '/api': 'http://127.0.0.1:3000' },
  },
});

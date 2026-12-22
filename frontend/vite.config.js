import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Le site (5173) transmet les appels /api et le temps réel au serveur (4000)
const serveur = 'http://127.0.0.1:4000';
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/api': serveur, '/socket.io': { target: serveur, ws: true } },
  },
});

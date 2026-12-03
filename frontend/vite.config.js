import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');            // reads .env (server-side only)
  const n8nUrl = env.N8N_URL || 'http://localhost:5555';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      strictPort: true,                                    // fail instead of silently using another port
      proxy: {
        // Browser calls /api/chat -> Vite forwards to n8n. n8n URL never reaches the browser.
        '/api/chat': {
          target: n8nUrl,
          changeOrigin: true,
          rewrite: () => '/webhook/nexaflow-chat',
        },
      },
    },
  };
});

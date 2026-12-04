import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiProxy = {
  '/api': {
    target: 'http://127.0.0.1:5000',
    changeOrigin: true,
    xfwd: true,
    configure(proxy) {
      proxy.on('error', (err, req, res) => {
        if (!res.headersSent) {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              message: 'Backend server is not running on port 5000. Run "cd backend; npm run dev" to start it.'
            })
          );
        }
      });
    }
  }
};

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 3000,
    proxy: apiProxy
  },
  preview: {
    host: '127.0.0.1',
    port: 3000,
    proxy: apiProxy
  }
});

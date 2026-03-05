import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
    include: ['react', 'react-dom', 'react-router-dom']
  },
  build: {
    // Reduce chunk size warnings limit
    chunkSizeWarningLimit: 1000,

    // Optimize rollup output
    rollupOptions: {
      output: {
        // Manual chunks for better code splitting
        manualChunks: (id) => {
          // Stable vendor chunks — always needed, safe to preload
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/') || id.includes('node_modules/react-router-dom/')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/lucide-react/')) {
            return 'vendor-ui';
          }
          if (id.includes('node_modules/react-hot-toast/')) {
            return 'vendor-toast';
          }

          // Admin layout shell — shared by all admin pages, loaded together with AdminLayout
          if (
            id.includes('src/layouts/AdminLayout') ||
            id.includes('src/components/admin/AdminSidebar') ||
            id.includes('src/components/admin/AdminHeader')
          ) {
            return 'admin-shell';
          }

          // Admin page chunks — auto-split per page by dynamic import; do NOT group here
          // (grouping into one chunk causes all admin code to be parsed on every admin page visit)

          // Everything else (including lazy page/component modules) gets auto-split by Rollup
          // based on the dynamic import() call sites in App.tsx — no manual grouping
          // so Vite does NOT emit <link rel="modulepreload"> for them on the catalog page.
        },
        // Optimize chunk names
        chunkFileNames: 'assets/chunks/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]'
      }
    },

    // Minification options
    minify: 'esbuild',
    terserOptions: {
      compress: {
        drop_console: false,
        drop_debugger: true
      }
    },

    // Source maps only in dev
    sourcemap: false,

    // Target modern browsers
    target: ['es2020', 'edge88', 'firefox78', 'chrome90', 'safari14']
  },

  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
        // Performance improvements
        ws: true,
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.log('proxy error', err);
          });
          proxy.on('proxyReq', (proxyReq, req, _res) => {
            console.log('Sending Request to the Target:', req.method, req.url);
          });
          proxy.on('proxyRes', (proxyRes, req, _res) => {
            console.log('Received Response from the Target:', proxyRes.statusCode, req.url);
          });
        },
      }
    },
    // Enable SPA fallback for client-side routing
    historyApiFallback: true
  },

  preview: {
    // Also enable for preview server
    historyApiFallback: true
  }
});

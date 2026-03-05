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
        manualChunks: {
          // Vendor chunks
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-ui': ['lucide-react'],
          'vendor-toast': ['react-hot-toast'],

          // Feature chunks - Admin
          'admin': [
            'src/layouts/AdminLayout.tsx',
            'src/pages/admin/DashboardPage.tsx',
            'src/pages/admin/UsersPage.tsx',
            'src/pages/admin/BooksPage.tsx',
            'src/pages/admin/LoansPage.tsx',
            'src/pages/admin/ReservationsPage.tsx',
            'src/pages/admin/AuditLogsPage.tsx',
            'src/pages/admin/SettingsPage.tsx',
            'src/components/admin/AdminSidebar.tsx',
            'src/components/admin/AdminHeader.tsx',
            'src/components/admin/AddBookModal.tsx',
            'src/components/admin/ViewBookModal.tsx',
            'src/components/admin/EditBookModal.tsx',
            'src/components/admin/EditUserModal.tsx',
            'src/components/admin/AddLoanModal.tsx',
            'src/components/admin/OverdueLoansView.tsx',
            'src/components/admin/RenewalRequestModal.tsx',
            'src/components/admin/ReservationQueueModal.tsx',
            'src/components/admin/GlobalSettingsTab.tsx'
          ],

          // Feature chunks - Secondary pages (lazy loaded)
          'pages-secondary': [
            'src/pages/NovidadesPage.tsx',
            'src/pages/LivroPage.tsx',
            'src/pages/PerfilPage.tsx',
            'src/pages/AreaPageWrapper.tsx'
          ],

          // Feature chunks - Auth
          'auth': [
            'src/components/LoginModal.tsx'
          ],

          // Feature chunks - Search
          'search': [
            'src/components/SearchFilters.tsx'
          ]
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

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Layout } from './components/layout/Layout';
import { LoginPage } from './pages/LoginPage';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <div className="App">
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<HomePage />} />
                <Route path="catalog" element={<CatalogPage />} />
                <Route path="my-loans" element={<div>Meus Empréstimos (Em desenvolvimento)</div>} />
                <Route path="my-reservations" element={<div>Minhas Reservas (Em desenvolvimento)</div>} />
                <Route path="loans" element={
                  <ProtectedRoute requiredRoles={['LIBRARIAN', 'ADMIN']}>
                    <div>Gestão de Empréstimos (Em desenvolvimento)</div>
                  </ProtectedRoute>
                } />
                <Route path="reservations" element={
                  <ProtectedRoute requiredRoles={['LIBRARIAN', 'ADMIN']}>
                    <div>Gestão de Reservas (Em desenvolvimento)</div>
                  </ProtectedRoute>
                } />
                <Route path="add-book" element={
                  <ProtectedRoute requiredRoles={['LIBRARIAN', 'ADMIN']}>
                    <div>Adicionar Livro (Em desenvolvimento)</div>
                  </ProtectedRoute>
                } />
                <Route path="reports" element={
                  <ProtectedRoute requiredRoles={['LIBRARIAN', 'ADMIN']}>
                    <div>Relatórios (Em desenvolvimento)</div>
                  </ProtectedRoute>
                } />
                <Route path="users" element={
                  <ProtectedRoute requiredRoles={['ADMIN']}>
                    <div>Utilizadores (Em desenvolvimento)</div>
                  </ProtectedRoute>
                } />
                <Route path="settings" element={
                  <ProtectedRoute requiredRoles={['ADMIN']}>
                    <div>Configurações (Em desenvolvimento)</div>
                  </ProtectedRoute>
                } />
              </Route>
              <Route path="/unauthorized" element={
                <div className="min-h-screen flex items-center justify-center">
                  <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Acesso Negado</h1>
                    <p className="text-gray-600">Não tem permissões para aceder a esta página.</p>
                  </div>
                </div>
              } />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <Toaster position="top-right" />
          </div>
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
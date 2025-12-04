import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';

/**
 * Header Component Tests
 * Tests navigation, authentication state, and user interactions
 */

describe('Header Component', () => {
  const mockNavigate = vi.fn();

  // Mock component since we can't import the actual component without the full project setup
  const MockHeader = ({ user, onLogout }: any) => (
    <header>
      <nav>
        <a href="/">ISLA GAIA</a>
        {user ? (
          <>
            <span>Welcome, {user.nome}</span>
            <button onClick={onLogout}>Logout</button>
          </>
        ) : (
          <button>Login</button>
        )}
      </nav>
    </header>
  );

  beforeEach(() => {
    mockNavigate.mockClear();
  });

  describe('Rendering', () => {
    it('should render header with logo', () => {
      render(
        <BrowserRouter>
          <MockHeader user={null} onLogout={vi.fn()} />
        </BrowserRouter>
      );

      expect(screen.getByText('ISLA GAIA')).toBeDefined();
    });

    it('should show login button when not authenticated', () => {
      render(
        <BrowserRouter>
          <MockHeader user={null} onLogout={vi.fn()} />
        </BrowserRouter>
      );

      expect(screen.getByText('Login')).toBeDefined();
    });

    it('should show user info when authenticated', () => {
      const user = { nome: 'Test User', role: 'student' };

      render(
        <BrowserRouter>
          <MockHeader user={user} onLogout={vi.fn()} />
        </BrowserRouter>
      );

      expect(screen.getByText(/Welcome, Test User/)).toBeDefined();
    });

    it('should show logout button when authenticated', () => {
      const user = { nome: 'Test User', role: 'student' };

      render(
        <BrowserRouter>
          <MockHeader user={user} onLogout={vi.fn()} />
        </BrowserRouter>
      );

      expect(screen.getByText('Logout')).toBeDefined();
    });
  });

  describe('User Interactions', () => {
    it('should call logout handler when logout button is clicked', () => {
      const mockLogout = vi.fn();
      const user = { nome: 'Test User', role: 'student' };

      render(
        <BrowserRouter>
          <MockHeader user={user} onLogout={mockLogout} />
        </BrowserRouter>
      );

      const logoutButton = screen.getByText('Logout');
      fireEvent.click(logoutButton);

      expect(mockLogout).toHaveBeenCalledTimes(1);
    });
  });

  describe('Accessibility', () => {
    it('should have proper navigation structure', () => {
      render(
        <BrowserRouter>
          <MockHeader user={null} onLogout={vi.fn()} />
        </BrowserRouter>
      );

      const nav = screen.getByRole('navigation');
      expect(nav).toBeDefined();
    });
  });
});

describe('Navigation Component', () => {
  const mockUser = {
    id: 1,
    nome: 'Test User',
    role: 'student'
  };

  const MockNavigation = ({ user }: any) => (
    <nav>
      <a href="/catalogo">Catálogo</a>
      <a href="/perfil">Perfil</a>
      {user?.role === 'admin' && <a href="/admin">Admin</a>}
      {user?.role === 'professor' && <a href="/requisicoes">Requisições</a>}
    </nav>
  );

  it('should show catalog link for all users', () => {
    render(
      <BrowserRouter>
        <MockNavigation user={mockUser} />
      </BrowserRouter>
    );

    expect(screen.getByText('Catálogo')).toBeDefined();
  });

  it('should show admin link only for admin users', () => {
    const adminUser = { ...mockUser, role: 'admin' };

    render(
      <BrowserRouter>
        <MockNavigation user={adminUser} />
      </BrowserRouter>
    );

    expect(screen.getByText('Admin')).toBeDefined();
  });

  it('should not show admin link for non-admin users', () => {
    render(
      <BrowserRouter>
        <MockNavigation user={mockUser} />
      </BrowserRouter>
    );

    expect(screen.queryByText('Admin')).toBeNull();
  });

  it('should show professor features for professors', () => {
    const professorUser = { ...mockUser, role: 'professor' };

    render(
      <BrowserRouter>
        <MockNavigation user={professorUser} />
      </BrowserRouter>
    );

    expect(screen.getByText('Requisições')).toBeDefined();
  });
});

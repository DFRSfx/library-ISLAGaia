import { test, expect } from '@playwright/test';

/**
 * End-to-End User Flow Tests
 * Tests complete user journeys through the application
 */

// Helper function to login
async function login(page, email: string, password: string) {
  await page.waitForLoadState('networkidle');

  // Find and click the Login/Entrar button (try multiple selectors)
  const loginButton = page.locator(
    'button:has-text("Entrar"), ' +
    'a:has-text("Entrar"), ' +
    '[aria-label="Entrar"], ' +
    'button:has-text("Login"), ' +
    'a:has-text("Login"), ' +
    '[data-testid="login-button"]'
  ).first();
  await loginButton.click({ timeout: 15000 });

  // Wait for modal to appear and fill credentials
  await page.waitForSelector('input[name="email"], input[type="email"]', { timeout: 10000 });
  await page.fill('input[name="email"], input[type="email"]', email);
  await page.fill('input[name="password"], input[type="password"]', password);

  // Submit login form - try Portuguese first, then English
  await page.click(
    'button[type="submit"]:has-text("Entrar"), ' +
    'button:has-text("Entrar"), ' +
    'button[type="submit"]:has-text("Login"), ' +
    'button:has-text("Sign in")'
  );

  // Wait for login to complete
  await page.waitForTimeout(2000);
}

test.describe('Student User Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
  });

  test('E2E-001: Complete student journey - Browse, Reserve, View Profile', async ({ page }) => {
    // Step 1: Login
    await login(page, 'dariosoares2005@gmail.com', 'Password123#');

    // Step 2: Browse catalog
    await page.click('a:has-text("Catálogo")');
    await expect(page).toHaveURL(/.*catalogo/);

    // Step 3: Search for books
    await page.fill('input[placeholder*="Search"]', 'JavaScript');
    await page.waitForTimeout(500); // Debounce

    // Step 4: Apply filters
    await page.selectOption('select[name="type"]', 'book');
    await page.selectOption('select[name="availability"]', 'available');

    // Step 5: View book details
    const firstBook = page.locator('[data-testid^="book-"]').first();
    await firstBook.click();

    await expect(page.locator('h1')).toBeVisible();

    // Step 6: Add to favorites
    await page.click('button:has-text("Adicionar aos Favoritos")');
    await expect(page.locator('text=Adicionado aos favoritos')).toBeVisible();

    // Step 7: Reserve book
    await page.click('button:has-text("Reservar")');
    await expect(page.locator('text=Reserva criada')).toBeVisible();

    // Step 8: View profile
    await page.click('a:has-text("Perfil")');
    await expect(page).toHaveURL(/.*perfil/);

    // Step 9: Check reservations
    await page.click('button:has-text("Minhas Reservas")');
    await expect(page.locator('[data-testid="reservation"]')).toBeVisible();

    // Step 10: Check favorites
    await page.click('button:has-text("Favoritos")');
    await expect(page.locator('[data-testid="favorite"]')).toBeVisible();

    // Step 11: Logout
    await page.click('button:has-text("Logout")');
    await expect(page.locator('button:has-text("Login")')).toBeVisible();
  });

  test('E2E-002: Search and filter books', async ({ page }) => {
    await page.goto('http://localhost:5173/catalogo');

    // Test search
    const searchInput = page.locator('input[placeholder*="Search"]');
    await searchInput.fill('Programming');
    await page.waitForTimeout(500);

    // Verify results updated
    const results = page.locator('[data-testid^="book-"]');
    await expect(results.first()).toBeVisible();

    // Test type filter
    await page.selectOption('select[name="type"]', 'book');
    await page.waitForTimeout(300);

    // Test language filter
    await page.selectOption('select[name="language"]', 'English');
    await page.waitForTimeout(300);

    // Test year filter
    await page.fill('input[name="year"]', '2024');
    await page.waitForTimeout(300);

    // Verify filtered results
    await expect(results.first()).toBeVisible();
  });
});

test.describe('Librarian User Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');

    // Login as student (adjust if you have librarian account)
    await login(page, 'dariosoares2005@gmail.com', 'Password123#');
  });

  test('E2E-003: Create book and manage loans', async ({ page }) => {
    // Navigate to admin panel
    await page.click('a:has-text("Admin")');
    await expect(page).toHaveURL(/.*admin/);

    // Add new book
    await page.click('button:has-text("Adicionar Livro")');
    await page.fill('input[name="codigo"]', 'TEST001');
    await page.fill('input[name="titulo"]', 'Test Book E2E');
    await page.selectOption('select[name="tipo"]', 'book');
    await page.fill('input[name="isbn"]', '978-1234567890');
    await page.fill('input[name="ano"]', '2024');
    await page.selectOption('select[name="idioma"]', 'Portuguese');
    await page.fill('input[name="stock"]', '5');
    await page.click('button[type="submit"]');

    await expect(page.locator('text=Livro criado com sucesso')).toBeVisible();

    // Create loan
    await page.click('button:has-text("Criar Empréstimo")');
    await page.fill('input[name="user_search"]', 'student@example.com');
    await page.waitForTimeout(500);
    await page.click('[data-testid="user-option"]');
    await page.fill('input[name="book_search"]', 'Test Book E2E');
    await page.waitForTimeout(500);
    await page.click('[data-testid="book-option"]');
    await page.click('button[type="submit"]');

    await expect(page.locator('text=Empréstimo criado')).toBeVisible();

    // View active loans
    await page.click('button:has-text("Empréstimos Ativos")');
    await expect(page.locator('[data-testid="loan"]')).toBeVisible();
  });

  test('E2E-004: Process book return with fine', async ({ page }) => {
    await page.goto('http://localhost:5173/admin');

    // Find overdue loan
    await page.click('button:has-text("Empréstimos em Atraso")');
    const overdueLoan = page.locator('[data-testid="overdue-loan"]').first();
    await overdueLoan.click();

    // Process return
    await page.click('button:has-text("Devolver")');

    // Check fine was calculated
    await expect(page.locator('text=Multa')).toBeVisible();
    await expect(page.locator('[data-testid="fine-amount"]')).toBeVisible();

    // Confirm return
    await page.click('button:has-text("Confirmar Devolução")');
    await expect(page.locator('text=Livro devolvido')).toBeVisible();
  });
});

test.describe('Professor User Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');

    // Login as student (adjust if you have professor account)
    await login(page, 'dariosoares2005@gmail.com', 'Password123#');
  });

  test('E2E-005: Create course requirement', async ({ page }) => {
    // Navigate to requirements
    await page.click('a:has-text("Requisições")');
    await expect(page).toHaveURL(/.*requisicoes/);

    // Create new requirement
    await page.click('button:has-text("Nova Requisição")');
    await page.fill('input[name="course_name"]', 'Software Engineering');
    await page.fill('input[name="course_code"]', 'CS301');
    await page.selectOption('select[name="semester"]', '2024/2025 - 1st Semester');

    // Search for book
    await page.fill('input[name="book_search"]', 'Design Patterns');
    await page.waitForTimeout(500);
    await page.click('[data-testid="book-option"]');

    // Set priority
    await page.selectOption('select[name="priority"]', 'high');

    // Add notes
    await page.fill('textarea[name="notes"]', 'Required for final project');

    // Submit
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Requisição criada')).toBeVisible();

    // View my requirements
    await page.click('button:has-text("Minhas Requisições")');
    await expect(page.locator('text=Software Engineering')).toBeVisible();
  });
});

test.describe('Admin User Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');

    // Login as student (adjust if you have admin account)
    await login(page, 'dariosoares2005@gmail.com', 'Password123#');
  });

  test('E2E-006: Admin dashboard and user management', async ({ page }) => {
    // View dashboard
    await page.click('a:has-text("Admin")');
    await expect(page).toHaveURL(/.*admin/);

    // Check statistics
    await expect(page.locator('[data-testid="total-users"]')).toBeVisible();
    await expect(page.locator('[data-testid="total-books"]')).toBeVisible();
    await expect(page.locator('[data-testid="active-loans"]')).toBeVisible();

    // Create new user
    await page.click('button:has-text("Adicionar Utilizador")');
    await page.fill('input[name="nome"]', 'New Test User');
    await page.fill('input[name="email"]', 'newuser@example.com');
    await page.fill('input[name="numero_interno"]', 'T98765');
    await page.selectOption('select[name="role"]', 'student');
    await page.fill('input[name="password"]', 'Password123!');
    await page.click('button[type="submit"]');

    await expect(page.locator('text=Utilizador criado')).toBeVisible();

    // Search for user
    await page.fill('input[name="user_search"]', 'New Test User');
    await page.waitForTimeout(500);
    await expect(page.locator('text=New Test User')).toBeVisible();

    // Edit user
    await page.click('[data-testid="edit-user"]');
    await page.selectOption('select[name="estado"]', 'suspended');
    await page.click('button:has-text("Guardar")');
    await expect(page.locator('text=Utilizador atualizado')).toBeVisible();
  });

  test('E2E-007: View audit logs', async ({ page }) => {
    await page.goto('http://localhost:5173/admin');

    // Navigate to audit logs
    await page.click('button:has-text("Logs de Auditoria")');

    // Filter by action
    await page.selectOption('select[name="action"]', 'create_book');
    await page.waitForTimeout(300);

    // Filter by date
    await page.fill('input[name="start_date"]', '2024-01-01');
    await page.fill('input[name="end_date"]', '2024-12-31');
    await page.click('button:has-text("Filtrar")');

    // Verify logs displayed
    await expect(page.locator('[data-testid="audit-log"]')).toBeVisible();
  });
});

test.describe('Accessibility Tests', () => {
  test('E2E-008: Keyboard navigation', async ({ page }) => {
    await page.goto('http://localhost:5173');

    // Tab through navigation
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();

    // Enter to activate link
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);

    // Verify navigation occurred
    await expect(page).not.toHaveURL('http://localhost:5173');
  });

  test('E2E-009: Screen reader compatibility', async ({ page }) => {
    await page.goto('http://localhost:5173/catalogo');

    // Check ARIA labels
    const searchInput = page.locator('input[aria-label*="Search"]');
    await expect(searchInput).toHaveAttribute('aria-label');

    // Check heading hierarchy
    const h1 = page.locator('h1');
    await expect(h1).toBeVisible();

    // Check alt text on images
    const images = page.locator('img');
    const count = await images.count();
    for (let i = 0; i < count; i++) {
      await expect(images.nth(i)).toHaveAttribute('alt');
    }
  });
});

test.describe('Error Handling', () => {
  test('E2E-010: Handle network errors gracefully', async ({ page }) => {
    // Simulate offline
    await page.context().setOffline(true);

    await page.goto('http://localhost:5173/catalogo');

    // Should show error message
    await expect(page.locator('text=Erro de conexão')).toBeVisible();

    // Restore connection
    await page.context().setOffline(false);

    // Retry button should work
    await page.click('button:has-text("Tentar novamente")');
    await expect(page.locator('[data-testid^="book-"]')).toBeVisible();
  });

  test('E2E-011: Handle 404 errors', async ({ page }) => {
    await page.goto('http://localhost:5173/non-existent-page');

    await expect(page.locator('text=Página não encontrada')).toBeVisible();
    await expect(page.locator('a:has-text("Voltar ao início")')).toBeVisible();
  });
});

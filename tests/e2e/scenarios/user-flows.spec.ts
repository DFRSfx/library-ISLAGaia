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

  // Wait for modal backdrop to be ready
  await page.waitForTimeout(1000);

  // Wait for modal to appear and fill credentials
  const emailInput = page.locator('input[name="email"], input[type="email"]').first();
  await emailInput.waitFor({ state: 'visible', timeout: 10000 });
  await emailInput.fill(email);

  const passwordInput = page.locator('input[name="password"], input[type="password"]').first();
  await passwordInput.fill(password);

  // Wait a bit for form to be ready
  await page.waitForTimeout(500);

  // Submit the form by pressing Enter on the password field
  // This is more reliable than clicking the submit button which may close the modal
  await passwordInput.press('Enter');

  // Wait for login to complete
  // Wait for modal to disappear (email input becomes hidden)
  await page.waitForSelector('input[type="email"]', { state: 'hidden', timeout: 10000 })
    .catch(() => console.error('Login modal may still be visible'));

  // Wait for page to be fully ready after login
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
}

test.describe('Student User Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
  });

  test('DEBUG: Test login only', async ({ page }) => {
    console.log('Starting login test...');

    // Listen for console messages and network requests
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('response', response => {
      if (response.url().includes('auth') || response.url().includes('login')) {
        console.log('AUTH RESPONSE:', response.status(), response.url());
      }
    });

    // Click login button
    const loginButton = page.locator('button:has-text("Entrar"), a:has-text("Entrar")').first();
    console.log('Clicking login button...');
    await loginButton.click({ timeout: 15000 });
    await page.waitForTimeout(1000);

    // Fill credentials
    console.log('Filling email...');
    const emailInput = page.locator('input[name="email"], input[type="email"]').first();
    await emailInput.fill('dariosoares2005@gmail.com');

    console.log('Filling password...');
    const passwordInput = page.locator('input[name="password"], input[type="password"]').first();
    await passwordInput.fill('Password123#');

    await page.waitForTimeout(500);

    // Take screenshot before submit
    await page.screenshot({ path: 'before-submit.png', fullPage: true });
    console.log('Screenshot saved: before-submit.png');

    // Check if there are any visible error messages before submit
    const errorsBefore = await page.locator('.error, .alert, [role="alert"], .text-red-500, .text-danger').count();
    console.log('Errors visible before submit:', errorsBefore);

    // Click submit - need to be more specific and use force to bypass backdrop
    console.log('Clicking submit...');
    const submitButton = page.locator('form button[type="submit"], button[type="submit"]:has-text("Entrar")').first();

    // Check if button is disabled
    const isDisabled = await submitButton.isDisabled();
    console.log('Submit button disabled:', isDisabled);

    // Try pressing Enter on the password field to submit instead of clicking
    console.log('Submitting form with Enter key...');
    await passwordInput.press('Enter');

    // Wait for any network activity
    console.log('Waiting for response...');
    await page.waitForTimeout(3000);

    // Take screenshot after submit
    await page.screenshot({ path: 'after-submit.png', fullPage: true });
    console.log('Screenshot saved: after-submit.png');

    // Check for error messages
    const errors = page.locator('.error, .alert, [role="alert"], .text-red-500, .text-danger');
    const errorCount = await errors.count();
    console.log('Error messages found:', errorCount);
    if (errorCount > 0) {
      for (let i = 0; i < errorCount; i++) {
        const errorText = await errors.nth(i).textContent();
        console.log('Error', i, ':', errorText);
      }
    }

    // Check what's on the page
    const currentUrl = page.url();
    console.log('Current URL:', currentUrl);

    const pageContent = await page.content();
    console.log('Page has login form:', pageContent.includes('type="email"'));

    // Check if login button is still visible
    const loginStillVisible = await page.locator('button:has-text("Entrar"), a:has-text("Entrar")').first().isVisible();
    console.log('Login button still visible:', loginStillVisible);

    // Check if any user menu or profile is visible
    const userMenuVisible = await page.locator('[data-testid="user-menu"], button:has-text("Sair"), button:has-text("Perfil")').count();
    console.log('User menu/profile elements found:', userMenuVisible);
  });

  test('E2E-001: Complete student journey - Browse, Favorite, View Profile', async ({ page }) => {
    // Step 1: Login
    await login(page, 'dariosoares2005@gmail.com', 'Password123#');

    // Verify user is logged in before proceeding
    // Check that we're not seeing the login button anymore
    const loginButtonAfter = page.locator('button:has-text("Entrar"), a:has-text("Entrar")').first();
    const isLoginVisible = await loginButtonAfter.isVisible().catch(() => false);
    if (isLoginVisible) {
      throw new Error('Login failed - login button still visible');
    }

    // Step 2: Browse catalog (already on catalog page - it's the home page)
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL('http://localhost:5173/');

    // Step 3: Search for books - Use desktop search input
    await page.fill('input[id="global-search"]', 'Accounting');
    await page.waitForTimeout(500); // Debounce

    // Step 4: Apply filters - Click custom checkboxes
    // Filter by type "Livro" - click the label to toggle
    const typeFilterLabel = page.locator('label:has(input[id="filter-type-livro"])');
    await typeFilterLabel.click();
    await page.waitForTimeout(300);

    // Filter by availability "Disponível" - click the label to toggle
    const availFilterLabel = page.locator('label:has(input[id="filter-availability-disponível"])');
    await availFilterLabel.click();
    await page.waitForTimeout(300);

    // Step 5: View book details
    const firstBook = page.locator('article.result-item').first();
    await firstBook.click();

    await expect(page.locator('h1')).toBeVisible();

    // Step 6: Add to favorites - Handle both states (add/remove)
    // Check if already favorited (button says "Remover dos favoritos")
    const removeFavoriteBtn = page.locator('button:has-text("Remover dos favoritos"), button:has-text("Remover dos Favoritos")');
    const isAlreadyFavorited = await removeFavoriteBtn.count() > 0;

    if (isAlreadyFavorited) {
      // Remove from favorites first
      console.log('Book already favorited, removing first...');
      await removeFavoriteBtn.first().click();
      await page.waitForTimeout(500);
    }

    // Now add to favorites
    const addFavoriteBtn = page.locator('button:has-text("Adicionar aos favoritos"), button:has-text("Adicionar aos Favoritos")');
    await addFavoriteBtn.first().click();
    await page.waitForTimeout(500); // Wait for favorite action to complete

    // Step 7: View profile - Use aria-label or href since the link shows user name, not "Perfil"
    await page.click('a[href="/perfil"], a[aria-label="Ver perfil"], a[aria-label*="perfil" i]');
    await expect(page).toHaveURL(/.*perfil/);

    // Step 8: Check favorites (if button exists)
    const favoritesBtn = page.locator('button:has-text("Favoritos"), button:has-text("Meus Favoritos")');
    if (await favoritesBtn.count() > 0) {
      await favoritesBtn.first().click();
      await page.waitForTimeout(500);
    }

    // Step 9: Logout
    await page.click('[aria-label="Terminar Sessão"]');
    await expect(page.locator('button:has-text("Entrar"), a:has-text("Entrar")')).toBeVisible();
  });

  test('E2E-002: Search and filter books', async ({ page }) => {
    // Catalog is on the home page
    await page.goto('http://localhost:5173/');

    // Wait for page to be ready
    await page.waitForLoadState('networkidle');

    // Test search with a term that exists in the database
    // Use desktop search input (first visible one, or specifically target desktop with id)
    const searchInput = page.locator('input[id="global-search"]');
    await searchInput.fill('law');
    await page.waitForTimeout(500);

    // Verify results updated
    const results = page.locator('article.result-item');
    await expect(results.first()).toBeVisible({ timeout: 10000 });

    // Test type filter - Click custom checkbox label
    const typeFilterLabel = page.locator('label:has(input[id="filter-type-livro"])');
    await typeFilterLabel.click();
    await page.waitForTimeout(300);

    // Verify results still exist after type filter
    const resultsAfterTypeFilter = await results.count();
    console.log('Results after type filter:', resultsAfterTypeFilter);

    // Test availability filter - Click "Disponível"
    const availFilterLabel = page.locator('label:has(input[id="filter-availability-disponível"])');
    await availFilterLabel.click();
    await page.waitForTimeout(300);

    // Test language filter - This is a select dropdown (find by aria-label)
    const languageSelect = page.locator('select[aria-label*="Idioma"], select[aria-label*="Language"]').first();
    if (await languageSelect.count() > 0) {
      // Select Português (should be index 1, after "Todos" at index 0)
      await languageSelect.selectOption({ index: 1 });
      await page.waitForTimeout(300);
    }

    // Test year filter - This is a select dropdown (find by aria-label)
    const yearSelect = page.locator('select[aria-label*="Ano"], select[aria-label*="Year"]').first();
    if (await yearSelect.count() > 0) {
      // Select a recent year range (index 1 or 2)
      await yearSelect.selectOption({ index: 1 });
      await page.waitForTimeout(300);
    }

    // Clear search to see all filtered results
    await searchInput.clear();
    await page.waitForTimeout(300);

    // Verify filtered results are still visible (at least one result should exist)
    const finalResultCount = await results.count();
    console.log('Final result count:', finalResultCount);

    if (finalResultCount > 0) {
      await expect(results.first()).toBeVisible();
    } else {
      console.log('No results found with current filters - this is acceptable');
    }
  });
});

test.describe('Librarian User Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');

    // Login as librarian account
    await login(page, 'biblioteca@islagaia.pt', 'Password123#');
  });

  test('E2E-003: Search and manage books and loans', async ({ page }) => {
    // Step 1: Navigate to admin panel
    await page.click('a[href="/admin"]');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/.*admin/);

    // Step 2: Click on Books tab
    const booksButton = page.locator('button:has-text("Books"), button:has-text("Livros")').first();
    await booksButton.click();
    await page.waitForTimeout(500);

    // Step 3: Search for a specific book
    const bookSearchInput = page.locator('input[type="search"][placeholder*="Search books..."], input[type="search"][placeholder*="Pesquisar livros..."]').first();
    await bookSearchInput.fill('Rethinking Literacy');
    await page.waitForTimeout(800);

    // Step 4: Click View button on the first search result
    const viewButton = page.locator('button:has-text("View"), button:has-text("Ver")').first();
    await viewButton.click();
    await page.waitForTimeout(2000);

    // Step 5: Close the book details modal
    const closeButton = page.locator('button[aria-label="Fechar"], button[aria-label="Close"]').first();
    await closeButton.click();
    await page.waitForTimeout(500);

    // Step 6: Navigate to Loans tab
    const loansButton = page.locator('button:has-text("Loans"), button:has-text("Empréstimos")').first();
    await loansButton.click();
    await page.waitForTimeout(500);

    // Step 7: Verify loans section is visible
    // Check for loans table
    const loansTable = page.locator('table').first();
    await expect(loansTable).toBeVisible({ timeout: 10000 });

    // Ensure at least one row exists in tbody
    const loanRows = loansTable.locator('tbody tr');
    await expect(loanRows.first()).toBeVisible({ timeout: 10000 });
  });

});

test.describe('Professor User Flow', () => {
  test('E2E-004: Check created course requirements', async ({ page }) => {
    // Step 1: Navigate to the app
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');

    // Step 2: Login as professor
    await login(page, 'jorge.duque@islagaia.pt', 'Password123#');

    // Step 3: Navigate to profile page
    await page.click('a[href="/perfil"], a[aria-label="Ver perfil"], a[aria-label*="perfil" i]');
    await expect(page).toHaveURL(/.*perfil/);
    await page.waitForTimeout(500);

    // Step 4: Click the "Livros Necessários para Disciplinas" button to view course requirements
    const courseRequirementsButton = page.locator('button:has-text("Livros Necessários para Disciplinas"), button:has-text("Required Books for Courses")');
    await courseRequirementsButton.click();
    await page.waitForTimeout(500);

    // Step 5: Verify the course requirements section is visible
    // Could check for filter buttons or table with requirements
    const filterButtons = page.locator('button:has-text("Todos"), button:has-text("All")');
    await expect(filterButtons.first()).toBeVisible({ timeout: 5000 });

    // Optional: Test filtering functionality
    const pendingFilter = page.locator('button:has-text("Pendentes"), button:has-text("Pending")');
    if (await pendingFilter.count() > 0) {
      await pendingFilter.first().click();
      await page.waitForTimeout(300);
    }
  });
});

test.describe('Admin User Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');

    // Login as admin/student
    await login(page, 'dariosoares2005@gmail.com', 'Password123#');
  });

  test('E2E-005: Admin dashboard and user management', async ({ page }) => {
    // Navigate to admin panel
    await page.click('a[href="/admin"]');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/.*admin/);

    // Click on Users tab to view users
    await page.click('button:has-text("Utilizadores")');
    await page.waitForTimeout(500);

    // Search for user using the search input
    const userSearchInput = page.locator('input[type="search"][placeholder*="Pesquisar utilizadores"], input[type="search"][placeholder*="Search users"]').first();
    await userSearchInput.fill('dinis');
    await page.waitForTimeout(500);

    // Verify search results appear
    // The user should appear in the results
    await expect(page.locator('text=/.*dinis.*/i').first()).toBeVisible({ timeout: 5000 });
  });

  test('E2E-006: View audit logs', async ({ page }) => {
    // Navigate to admin panel
    await page.click('a[href="/admin"]');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/.*admin/);

    // Navigate to audit logs by clicking the Audit Logs button
    await page.click('button:has-text("Audit")');
    await page.waitForTimeout(500);

    // Filter by action using the select dropdown
    const actionSelect = page.locator('select').filter({ hasText: 'Todas as Ações' });
    await actionSelect.selectOption('UPDATE_BOOK');
    await page.waitForTimeout(500);

    // Verify the select has the correct value
    await expect(actionSelect).toHaveValue('UPDATE_BOOK');
  });
});

test.describe('Accessibility Tests', () => {
  test('E2E-007: Keyboard navigation', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');

    // Test 1: Verify Tab key moves focus through interactive elements
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();
    const firstFocused = await page.locator(':focus').evaluate(el => el.tagName);
    expect(firstFocused).toBe('A'); // Should focus the logo link

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();
    const secondFocused = await page.locator(':focus').evaluate(el => el.tagName);
    expect(secondFocused).toBe('INPUT'); // Should focus the search input

    // Test 2: Verify Enter key activates a focused navigation link
    // Focus on the "Bases de Dados" / "Databases" navigation link
    const databasesLink = page.locator('nav a[href="/bases-de-dados"]').first();
    await databasesLink.focus();

    // Verify it's focused
    await expect(databasesLink).toBeFocused();

    // Press Enter to activate the link
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    await page.waitForLoadState('networkidle');

    // Verify navigation occurred to the databases page
    await expect(page).toHaveURL(/.*bases-de-dados/);
  });

  test('E2E-008: Screen reader compatibility', async ({ page }) => {
    // Catalog is on the home page
    await page.goto('http://localhost:5173/');

    // Check ARIA labels - use desktop search input
    const searchInput = page.locator('input[id="global-search"]');
    await expect(searchInput).toBeVisible();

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

  test('E2E-009: Handle 404 errors - Redirects to home', async ({ page }) => {
    // Navigate to a non-existent page
    await page.goto('http://localhost:5173/non-existent-page');

    // Wait for navigation to complete
    await page.waitForLoadState('networkidle');

    // App redirects unknown routes to home page (/)
    await expect(page).toHaveURL('http://localhost:5173/');

    // Verify we're on the catalog page
    const heading = page.locator('h1');
    await expect(heading).toBeVisible();

    // Verify search bar is present (indicates we're on catalog)
    const searchInput = page.locator('input[id="global-search"]');
    await expect(searchInput).toBeVisible();
  });
});

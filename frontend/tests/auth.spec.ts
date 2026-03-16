import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('should redirect to login if not authenticated', async ({ page }) => {
    // Mock get-session to return null (not authenticated)
    await page.route('**/api/auth/get-session', async (route) => {
      await route.fulfill({ status: 401, body: 'Unauthorized' });
    });

    await page.goto('/');
    await expect(page).toHaveURL(/.*\/login/);
    await expect(page.getByText('Login', { exact: true }).first()).toBeVisible();

    // Ensure TODO CRUD elements are NOT visible
    await expect(page.getByText('Add New Task')).not.toBeVisible();
    await expect(page.getByText('Your Tasks')).not.toBeVisible();
  });

  test('should login successfully', async ({ page }) => {
    // Mock initial get-session to return 401
    let sessionCalled = false;
    await page.route('**/api/auth/get-session**', async (route) => {
      if (!sessionCalled) {
        sessionCalled = true;
        await route.fulfill({ status: 401, body: 'Unauthorized' });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            user: { id: '1', email: 'test@example.com', name: 'Test User' },
            session: { id: 's1', userId: '1', token: 'token123' }
          })
        });
      }
    });

    // Mock sign-in
    await page.route('**/api/auth/sign-in/email**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: { id: '1', email: 'test@example.com', name: 'Test User' },
          session: { id: 's1', userId: '1', token: 'token123' }
        })
      });
    });

    // Mock todos list
    await page.route('**/api/todos**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.goto('/login');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL('/');
    await expect(page.getByText('Welcome back, Test User')).toBeVisible();
  });

  test('should show error message on failed login', async ({ page }) => {
    // Mock get-session to return 401
    await page.route('**/api/auth/get-session**', async (route) => {
      await route.fulfill({ status: 401, body: 'Unauthorized' });
    });

    // Mock sign-in to fail
    await page.route('**/api/auth/sign-in/email**', async (route) => {
      await route.fulfill({ status: 400, contentType: 'application/json', body: 'Invalid credentials' });
    });

    await page.goto('/login');
    await page.fill('input[name="email"]', 'wrong@example.com');
    await page.fill('input[name="password"]', 'wrongpass');
    await page.click('button[type="submit"]');

    await expect(page.getByText('Invalid credentials')).toBeVisible();
  });

  test('should sign up successfully', async ({ page }) => {
    // Mock initial get-session to return 401
    let sessionCalled = false;
    await page.route('**/api/auth/get-session**', async (route) => {
      if (!sessionCalled) {
        sessionCalled = true;
        await route.fulfill({ status: 401, body: 'Unauthorized' });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            user: { id: '1', email: 'new@example.com', name: 'New User' },
            session: { id: 's1', userId: '1', token: 'token123' }
          })
        });
      }
    });

    // Mock sign-up
    await page.route('**/api/auth/sign-up/email**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: { id: '1', email: 'new@example.com', name: 'New User' },
          session: { id: 's1', userId: '1', token: 'token123' }
        })
      });
    });

    // Mock todos list
    await page.route('**/api/todos**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.goto('/signup');
    await page.fill('input[name="name"]', 'New User');
    await page.fill('input[name="email"]', 'new@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL('/');
    await expect(page.getByText('Welcome back, New User')).toBeVisible();
  });

  test('should sign out successfully', async ({ page }) => {
    // Mock authenticated session
    await page.route('**/api/auth/get-session**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: { id: '1', email: 'test@example.com', name: 'Test User' },
          session: { id: 's1', userId: '1', token: 'token123' }
        })
      });
    });

    // Mock sign-out
    await page.route('**/api/auth/sign-out**', async (route) => {
      await route.fulfill({ status: 204 });
    });

    // Mock todos list
    await page.route('**/api/todos**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.goto('/');
    await page.click('button:has-text("Sign Out")');

    await expect(page).toHaveURL(/.*\/login/);
  });

  test('should show error on signup failure', async ({ page }) => {
    // Mock initial get-session to return 401
    await page.route('**/api/auth/get-session**', async (route) => {
      await route.fulfill({ status: 401, body: 'Unauthorized' });
    });

    // Mock sign-up failure (e.g., email already taken)
    await page.route('**/api/auth/sign-up/email**', async (route) => {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: 'Email already registered'
      });
    });

    await page.goto('/signup');
    await page.fill('input[name="name"]', 'New User');
    await page.fill('input[name="email"]', 'existing@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');

    await expect(page.getByText('Email already registered')).toBeVisible();
  });
});

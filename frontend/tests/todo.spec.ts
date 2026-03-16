import { test, expect } from '@playwright/test';

test.describe('Todo Operations', () => {
  test.beforeEach(async ({ page }) => {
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
  });

  test('should list todos', async ({ page }) => {
    // Mock todos list
    await page.route('**/api/todos**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 1, title: 'Buy milk', completed: false },
          { id: 2, title: 'Feed the cat', completed: true },
        ])
      });
    });

    await page.goto('/');
    await expect(page.getByText('Buy milk')).toBeVisible();
    await expect(page.getByText('Feed the cat')).toBeVisible();
    const feedTheCat = page.locator('label', { hasText: 'Feed the cat' });
    await expect(feedTheCat).toHaveClass(/line-through/);
  });

  test('should add a new todo', async ({ page }) => {
    // Mock initial empty list
    let listCalled = false;
    await page.route('**/api/todos**', async (route) => {
      if (route.request().method() === 'GET') {
        if (!listCalled) {
          listCalled = true;
          await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
        } else {
          // This might not be needed if we update the UI optimistically or through the response
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([{ id: 1, title: 'New Todo', completed: false }])
          });
        }
      } else if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ id: 1, title: 'New Todo', completed: false })
        });
      }
    });

    await page.goto('/');
    await page.fill('input[placeholder="Buy milk, feed the cat..."]', 'New Todo');
    await page.click('button:has-text("Add")');

    await expect(page.getByText('New Todo')).toBeVisible();
    await expect(page.getByText('Todo added')).toBeVisible();
  });

  test('should toggle a todo', async ({ page }) => {
    // Mock initial list
    await page.route('**/api/todos**', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([{ id: 1, title: 'Toggle Me', completed: false }])
        });
      }
    });

    // Mock update
    await page.route('**/api/todos/1', async (route) => {
      if (route.request().method() === 'PATCH') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ id: 1, title: 'Toggle Me', completed: true })
        });
      }
    });

    await page.goto('/');
    const checkbox = page.locator('#todo-1');
    await checkbox.click();

    const label = page.locator('label', { hasText: 'Toggle Me' });
    await expect(label).toHaveClass(/line-through/);
  });

  test('should delete a todo', async ({ page }) => {
    // Mock initial list
    await page.route('**/api/todos**', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([{ id: 1, title: 'Delete Me', completed: false }])
        });
      }
    });

    // Mock delete
    await page.route('**/api/todos/1', async (route) => {
      if (route.request().method() === 'DELETE') {
        await route.fulfill({ status: 204 });
      }
    });

    await page.goto('/');
    await expect(page.getByText('Delete Me')).toBeVisible();

    // Click the delete button
    await page.click('button:has(.lucide-trash2)');

    await expect(page.getByText('Delete Me')).not.toBeVisible();
    await expect(page.getByText('Todo deleted')).toBeVisible();
  });

  test('should disable add button for empty input', async ({ page }) => {
    // Mock empty list
    await page.route('**/api/todos**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.goto('/');
    const addButton = page.locator('button:has-text("Add")');
    await expect(addButton).toBeDisabled();

    await page.fill('input[placeholder="Buy milk, feed the cat..."]', '  ');
    await expect(addButton).toBeDisabled();
  });

  test('should show error when fetching todos fails', async ({ page }) => {
    // Mock fetch failure
    await page.route('**/api/todos**', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({ status: 500, body: 'Internal Server Error' });
      }
    });

    await page.goto('/');
    await expect(page.getByText('Failed to fetch todos')).toBeVisible();
  });

  test('should show error when adding a todo fails', async ({ page }) => {
    // Mock initial empty list
    await page.route('**/api/todos**', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      } else if (route.request().method() === 'POST') {
        await route.fulfill({ status: 500, body: 'Database Error' });
      }
    });

    await page.goto('/');
    await page.fill('input[placeholder="Buy milk, feed the cat..."]', 'Will fail');
    await page.click('button:has-text("Add")');

    await expect(page.getByText('Failed to add todo')).toBeVisible();
  });

  test('should show error when deleting a todo fails', async ({ page }) => {
    // Mock initial list
    await page.route('**/api/todos**', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([{ id: 1, title: 'Delete Fails', completed: false }])
        });
      }
    });

    // Mock delete failure
    await page.route('**/api/todos/1', async (route) => {
      if (route.request().method() === 'DELETE') {
        await route.fulfill({ status: 500, body: 'Permission Denied' });
      }
    });

    await page.goto('/');
    await page.click('button:has(.lucide-trash2)');

    await expect(page.getByText('Failed to delete todo')).toBeVisible();
  });
});

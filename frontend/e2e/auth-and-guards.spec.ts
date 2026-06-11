import { expect, test } from '@playwright/test';

import { loginAs, logout } from './support/auth';
import { demoAccounts, demoCourses } from './support/demo-data';

test.describe('auth flows', () => {
  test('login success and logout', async ({ page }) => {
    await loginAs(page, demoAccounts.learnerFresh.email, demoAccounts.learnerFresh.password);
    await expect(page.getByTestId('dashboard-page')).toBeVisible();

    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await expect(page).toHaveURL('/');
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('login persists after reload and direct protected URL', async ({ page }) => {
    await loginAs(page, demoAccounts.learnerFresh.email, demoAccounts.learnerFresh.password);

    const refreshCookie = (await page.context().cookies()).find((cookie) => cookie.name === 'oc_refresh_token');
    expect(refreshCookie).toBeTruthy();

    await page.reload();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goto('/my-courses');
    await expect(page).toHaveURL(/\/my-courses$/);
  });

  test('login failure keeps user on login page', async ({ page }) => {
    await page.goto('/login');
    await page.getByTestId('login-email').fill('wrong@example.com');
    await page.getByTestId('login-password').fill('WrongPassword123');
    await page.getByTestId('login-submit').click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('register validation shows field errors', async ({ page }) => {
    await page.goto('/register');
    await page.getByTestId('register-submit').click();
    await expect(page.getByText(/Email không hợp lệ/i)).toBeVisible();
  });
});

test.describe('certificate verification', () => {
  test('invalid hash shows not found', async ({ page }) => {
    await page.goto('/certificates/verify/hash/0000000000000000000000000000000000000000000000000000000000000000');
    await expect(page.getByTestId('certificate-verify-error')).toContainText('Không tìm thấy chứng chỉ');
  });

  test('verify form rejects empty submission', async ({ page }) => {
    await page.goto('/certificates/verify');
    await page.getByTestId('verify-submit').click();
    await expect(page).toHaveURL(/\/certificates\/verify$/);
  });
});

test.describe('guest access guards', () => {
  test('guest wishlist redirects to login', async ({ page }) => {
    await page.goto(`/courses/${demoCourses.freeFlow}`);
    await page.getByTestId('course-wishlist-button').click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('guest cannot access my-courses', async ({ page }) => {
    await page.goto('/my-courses');
    await expect(page).toHaveURL(/\/login$/);
  });
});

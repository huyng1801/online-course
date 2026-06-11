import { expect, test } from '@playwright/test';

import { loginAs } from './support/auth';
import { demoAccounts } from './support/demo-data';

test.describe('rbac access control', () => {
  test('guest is redirected to login for protected pages', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForURL('**/login');
    await expect(page.getByTestId('login-form')).toBeVisible();

    await page.goto('/teacher/courses');
    await page.waitForURL('**/login');
    await expect(page.getByTestId('login-form')).toBeVisible();

    await page.goto('/admin');
    await page.waitForURL('**/login');
    await expect(page.getByTestId('login-form')).toBeVisible();
  });

  test('learner cannot access teacher/admin zones', async ({ page }) => {
    await loginAs(page, 'learner.active@onlinecourse.local', 'Password@123');

    await page.goto('/teacher/courses');
    await page.waitForURL('**/');
    await expect(page).toHaveURL(/\/$/);

    await page.goto('/admin');
    await page.waitForURL('**/');
    await expect(page).toHaveURL(/\/$/);
  });

  test('teacher cannot access admin zone', async ({ page }) => {
    await loginAs(page, demoAccounts.teacher.email, demoAccounts.teacher.password);

    await page.goto('/admin');
    await page.waitForURL('**/');
    await expect(page).toHaveURL(/\/$/);

    await page.goto('/admin/certificate-pricing');
    await page.waitForURL('**/');
    await expect(page).toHaveURL(/\/$/);
  });

  test('admin can access teacher zone and admin zone', async ({ page }) => {
    await loginAs(page, demoAccounts.admin.email, demoAccounts.admin.password);

    await page.goto('/teacher/courses');
    await expect(
      page.getByRole('heading', { name: /Khóa học của tôi \(giảng viên\)/i }),
    ).toBeVisible();

    await page.goto('/admin');
    await expect(
      page.getByRole('heading', { name: /Quản trị hệ thống/i }),
    ).toBeVisible();
  });
});

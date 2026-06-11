import { expect, test } from '@playwright/test';

import { loginAs } from './support/auth';
import { demoAccounts, demoCourses } from './support/demo-data';

const learnerActive = {
  email: 'learner.active@onlinecourse.local',
  password: 'Password@123',
} as const;

test.describe('all screens smoke', () => {
  test('guest can open public screens', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Học giá rẻ hoặc miễn phí/i }),
    ).toBeVisible();

    await page.goto('/courses');
    await expect(
      page.getByRole('heading', { name: /Sàn khóa học/i }),
    ).toBeVisible();
    await page.getByPlaceholder('Tìm khóa học...').fill('Blockchain');
    await page.getByRole('button', { name: 'Tìm' }).click();
    await expect(page).toHaveURL(/\/courses$/);

    await page.goto(`/courses/${demoCourses.freeFlow}`);
    await expect(page.getByTestId('course-detail-page')).toBeVisible();

    await page.goto('/certificates/verify');
    await expect(
      page.getByRole('heading', { name: /Xác minh chứng chỉ NFT/i }),
    ).toBeVisible();

    await page.goto('/certificates/verify/code/CERT-NFT-STANDARD-001');
    await expect(page.getByTestId('certificate-verify-page')).toBeVisible();
    await expect(page.getByTestId('certificate-verify-result')).toContainText(
      'Chứng chỉ hợp lệ',
    );

    await page.goto('/register');
    await expect(
      page.getByRole('heading', { name: /Tạo tài khoản/i }),
    ).toBeVisible();

    await page.goto('/login');
    await expect(page.getByTestId('login-form')).toBeVisible();

    await page.goto('/payments/zalopay-return');
    await expect(
      page.getByRole('heading', { name: /Ket qua thanh toan ZaloPay/i }),
    ).toBeVisible();
  });

  test('learner can open learner screens', async ({ page }) => {
    await loginAs(page, learnerActive.email, learnerActive.password);

    await page.goto('/dashboard');
    await expect(
      page.getByRole('heading', { name: /Xin chào/i }),
    ).toBeVisible();

    await page.goto('/my-courses');
    await expect(
      page.getByRole('heading', { name: /Khóa học của tôi/i }),
    ).toBeVisible();

    await page.locator('a[href^="/learn/"]').first().click();
    await expect(page.getByTestId('learn-page')).toBeVisible();

    await page.locator('[data-testid^="open-test-"]').first().click();
    await expect(page.getByTestId('test-page')).toBeVisible();

    await page.goto('/my-certificates');
    await expect(page.getByTestId('my-certificates-page')).toBeVisible();
    await page.locator('[data-testid^="verify-certificate-"]').first().click();
    await expect(page.getByTestId('certificate-verify-result')).toContainText(
      'Chứng chỉ hợp lệ',
    );

    await page.goto('/wishlist');
    await expect(page.getByRole('heading', { name: /Danh sách yêu thích/i })).toBeVisible();

    await page.goto('/notifications');
    await expect(page.getByTestId('notifications-page')).toBeVisible();

    await page.goto('/profile');
    await expect(
      page.getByRole('heading', { name: /Hồ sơ cá nhân/i }),
    ).toBeVisible();
  });

  test('teacher can open teacher screens', async ({ page }) => {
    await loginAs(page, demoAccounts.teacher.email, demoAccounts.teacher.password);

    await page.goto('/teacher/courses');
    await expect(
      page.getByRole('heading', { name: /Khóa học của tôi \(giảng viên\)/i }),
    ).toBeVisible();

    await page.goto('/teacher/courses/new');
    await expect(
      page.getByRole('heading', { name: /Tạo khóa học mới/i }),
    ).toBeVisible();

    await page.goto('/teacher/courses');
    await page.getByRole('link', { name: 'Sửa' }).first().click();
    await expect(
      page.getByRole('heading', { name: /Sửa khóa học/i }),
    ).toBeVisible();
    await page.getByRole('link', { name: /Quản lý bài kiểm tra/i }).click();
    await expect(
      page.getByRole('heading', { name: /Bài kiểm tra/i }),
    ).toBeVisible();

    await page.goto('/teacher/analytics');
    await expect(page.getByTestId('teacher-analytics-page')).toBeVisible();
  });

  test('admin can open admin screens', async ({ page }) => {
    await loginAs(page, demoAccounts.admin.email, demoAccounts.admin.password);

    await page.goto('/admin');
    await expect(
      page.getByRole('heading', { name: /Quản trị hệ thống/i }),
    ).toBeVisible();

    await page.goto('/admin/users');
    await expect(
      page.getByRole('heading', { name: /Người dùng/i }),
    ).toBeVisible();

    await page.goto('/admin/courses');
    await expect(page.getByTestId('admin-courses-page')).toBeVisible();

    await page.goto('/admin/certificate-pricing');
    await expect(
      page.getByTestId('admin-certificate-pricing-page'),
    ).toBeVisible();
  });
});

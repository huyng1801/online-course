import fs from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test';

import { loginAs } from './support/auth';
import { demoAccounts, demoCourses, seededCertificates } from './support/demo-data';

const shouldCapture = process.env.CAPTURE_DOCS === 'true';
const desktopOutputDir = path.resolve(process.cwd(), '../docs/manual/screenshots');
const mobileOutputDir = path.resolve(desktopOutputDir, 'mobile');

async function snap(page: Page, testInfo: TestInfo, fileName: string) {
  const targetDir = testInfo.project.name.includes('mobile') ? mobileOutputDir : desktopOutputDir;
  await fs.mkdir(targetDir, { recursive: true });
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(targetDir, `${fileName}.png`),
    fullPage: true,
  });
}

async function goToAndAssert(page: Page, route: string, expectedUrl: RegExp, anchor: Locator) {
  await page.goto(route);
  await page.waitForURL(expectedUrl);
  await expect(page).toHaveURL(expectedUrl);
  await expect(anchor).toBeVisible({ timeout: 20_000 });
}

test.describe('documentation screenshots', () => {
  test.skip(!shouldCapture, 'Set CAPTURE_DOCS=true to capture documentation screenshots');

  test('capture all main screens by role (desktop)', async ({ page }, testInfo) => {
    test.setTimeout(300_000);

    // Guest / public
    await goToAndAssert(page, '/', /\/$/, page.getByRole('heading', { level: 1 }));
    await snap(page, testInfo, '01-guest-home');

    await goToAndAssert(page, '/courses', /\/courses$/, page.getByRole('heading', { name: 'Sàn khóa học' }));
    await snap(page, testInfo, '02-guest-marketplace');

    await goToAndAssert(
      page,
      `/courses/${demoCourses.freeFlow}`,
      new RegExp(`/courses/${demoCourses.freeFlow}$`),
      page.getByTestId('course-detail-page'),
    );
    await snap(page, testInfo, '03-guest-course-detail-free');

    await goToAndAssert(
      page,
      `/courses/${demoCourses.paidAnalytics}`,
      new RegExp(`/courses/${demoCourses.paidAnalytics}$`),
      page.getByTestId('course-detail-page'),
    );
    await snap(page, testInfo, '04-guest-course-detail-paid');

    await goToAndAssert(
      page,
      '/certificates/verify',
      /\/certificates\/verify$/,
      page.getByTestId('certificate-verify-entry-form'),
    );
    await snap(page, testInfo, '05-guest-verify-entry');

    await goToAndAssert(
      page,
      `/certificates/verify/code/${seededCertificates.standardCode}`,
      new RegExp(`/certificates/verify/code/${seededCertificates.standardCode}$`),
      page.getByTestId('certificate-verify-result'),
    );
    await snap(page, testInfo, '06-guest-verify-result-standard');

    await goToAndAssert(
      page,
      `/certificates/verify/code/${seededCertificates.employerCode}`,
      new RegExp(`/certificates/verify/code/${seededCertificates.employerCode}$`),
      page.getByTestId('certificate-verify-result'),
    );
    await snap(page, testInfo, '07-guest-verify-result-employer');

    await goToAndAssert(page, '/login', /\/login$/, page.getByTestId('login-form'));
    await snap(page, testInfo, '08-auth-login');

    await goToAndAssert(page, '/register', /\/register$/, page.getByTestId('register-form'));
    await snap(page, testInfo, '09-auth-register');

    await goToAndAssert(
      page,
      '/payments/zalopay-return',
      /\/payments\/zalopay-return$/,
      page.getByRole('heading', { name: 'Ket qua thanh toan ZaloPay' }),
    );
    await snap(page, testInfo, '10-payment-zalopay-return');

    // Learner
    await loginAs(page, demoAccounts.learnerActive.email, demoAccounts.learnerActive.password);

    await goToAndAssert(page, '/dashboard', /\/dashboard$/, page.getByTestId('dashboard-page'));
    await snap(page, testInfo, '11-learner-dashboard');

    await goToAndAssert(page, '/my-courses', /\/my-courses$/, page.getByTestId('my-courses-page'));
    await snap(page, testInfo, '12-learner-my-courses');

    await page.locator('a[href^="/learn/"]').first().click();
    await page.waitForURL(/\/learn\/[^/]+$/);
    await expect(page.getByTestId('learn-page')).toBeVisible();
    await snap(page, testInfo, '13-learner-learn');

    await page.locator('[data-testid^="open-test-"]').first().click();
    await expect(page.getByTestId('test-page')).toBeVisible();
    await snap(page, testInfo, '14-learner-test');

    await goToAndAssert(page, '/my-certificates', /\/my-certificates$/, page.getByTestId('my-certificates-page'));
    await snap(page, testInfo, '15-learner-my-certificates');

    await goToAndAssert(page, '/notifications', /\/notifications$/, page.getByTestId('notifications-page'));
    await snap(page, testInfo, '16-learner-notifications');

    await goToAndAssert(page, '/wishlist', /\/wishlist$/, page.getByRole('heading', { name: 'Danh sách yêu thích' }));
    await snap(page, testInfo, '17-learner-wishlist');

    await goToAndAssert(page, '/profile', /\/profile$/, page.getByRole('heading', { name: 'Hồ sơ cá nhân' }));
    await snap(page, testInfo, '18-learner-profile');

    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await page.waitForURL(/\/$/);

    // Teacher
    await loginAs(page, demoAccounts.teacher.email, demoAccounts.teacher.password);

    await goToAndAssert(
      page,
      '/teacher/courses',
      /\/teacher\/courses$/,
      page.getByRole('heading', { name: 'Khóa học của tôi (giảng viên)' }),
    );
    await snap(page, testInfo, '21-teacher-courses');

    await goToAndAssert(page, '/teacher/courses/new', /\/teacher\/courses\/new$/, page.getByTestId('new-course-form'));
    await snap(page, testInfo, '22-teacher-new-course');

    await page.goto('/teacher/courses');
    await page.getByRole('link', { name: 'Sửa' }).first().click();
    await page.waitForURL(/\/teacher\/courses\/[^/]+$/);
    await expect(page.getByTestId('edit-course-form')).toBeVisible();
    await snap(page, testInfo, '23-teacher-edit-course');

    await page.getByRole('link', { name: /Quản lý bài kiểm tra/i }).click();
    await page.waitForURL(/\/teacher\/courses\/[^/]+\/tests$/);
    await expect(page.getByRole('heading', { name: 'Bài kiểm tra' })).toBeVisible();
    await snap(page, testInfo, '24-teacher-tests');

    await goToAndAssert(page, '/teacher/analytics', /\/teacher\/analytics$/, page.getByTestId('teacher-analytics-page'));
    await snap(page, testInfo, '25-teacher-analytics');

    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await page.waitForURL(/\/$/);

    // Admin
    await loginAs(page, demoAccounts.admin.email, demoAccounts.admin.password);

    await goToAndAssert(page, '/admin', /\/admin$/, page.getByTestId('admin-overview-page'));
    await snap(page, testInfo, '31-admin-overview');

    await goToAndAssert(page, '/admin/users', /\/admin\/users$/, page.getByTestId('admin-users-filter-form'));
    await snap(page, testInfo, '32-admin-users');

    await goToAndAssert(page, '/admin/courses', /\/admin\/courses$/, page.getByTestId('admin-courses-page'));
    await page.getByTestId('admin-course-status-filter').selectOption('');
    await snap(page, testInfo, '33-admin-courses-all');

    await page.getByTestId('admin-course-status-filter').selectOption('PENDING_REVIEW');
    await expect(page.getByTestId(`admin-course-card-${demoCourses.moderationDraft}`)).toBeVisible();
    await snap(page, testInfo, '34-admin-courses-draft');

    await goToAndAssert(
      page,
      '/admin/certificate-pricing',
      /\/admin\/certificate-pricing$/,
      page.getByTestId('admin-certificate-pricing-page'),
    );
    await snap(page, testInfo, '35-admin-pricing');
  });
});

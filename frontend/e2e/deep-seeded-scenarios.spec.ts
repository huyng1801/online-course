import { expect, test } from '@playwright/test';

import { loginAs } from './support/auth';
import { apiBaseUrl, apiLogin, authHeaders } from './support/api';
import { demoAccounts, demoCourses, seededCertificates } from './support/demo-data';

test('completed learner verifies employer certificate by code in UI', async ({ page }) => {
  await page.goto('/certificates/verify');
  await page.getByTestId('verify-mode-code').click();
  await page.getByTestId('verify-value-input').fill(seededCertificates.employerCode);
  await page.getByTestId('verify-submit').click();
  await expect(page).toHaveURL(new RegExp(`/certificates/verify/code/${seededCertificates.employerCode}`));
  await expect(page.getByTestId('certificate-verify-result')).toContainText('Chứng chỉ hợp lệ');
  await expect(page.getByTestId('certificate-verify-result')).toContainText(/Bảo mật Smart Contract|Smart Contract/i);
});

test('pro learner sees completed course and PRO certificate', async ({ page }) => {
  await loginAs(page, demoAccounts.learnerPro.email, demoAccounts.learnerPro.password);

  await page.goto('/my-certificates');
  await expect(page.getByTestId('my-certificates-page')).toBeVisible();
  await expect(page.locator('[data-testid^="certificate-card-"]').first()).toContainText('Quản trị rủi ro DeFi');

  await page.goto('/certificates/verify');
  await page.getByTestId('verify-mode-code').click();
  await page.getByTestId('verify-value-input').fill(seededCertificates.proCode);
  await page.getByTestId('verify-submit').click();
  await expect(page.getByTestId('certificate-verify-result')).toContainText('Chứng chỉ hợp lệ');
});

test('active learner learn page plays seeded video and lists lessons', async ({ page, request }) => {
  const { accessToken } = await apiLogin(
    request,
    demoAccounts.learnerActive.email,
    demoAccounts.learnerActive.password,
  );
  const enrollRes = await request.get(`${apiBaseUrl}/enrollments/me`, {
    headers: authHeaders(accessToken),
  });
  const enrollments = (await enrollRes.json()).data as Array<{ courseId: string; course?: { slug: string } }>;
  const freeEnrollment = enrollments.find((e) => e.course?.slug === demoCourses.freeFlow);
  expect(freeEnrollment?.courseId).toBeTruthy();

  await loginAs(page, demoAccounts.learnerActive.email, demoAccounts.learnerActive.password);
  await page.goto(`/learn/${freeEnrollment!.courseId}`);
  await expect(page.getByTestId('learn-page')).toBeVisible();
  await expect(page.getByTestId('lesson-sidebar').locator('button, a').first()).toBeVisible();

  const video = page.getByTestId('video-player');
  await expect(video).toBeVisible();
  await expect(video).toHaveAttribute('src', /.+/);
});

test('seeded notifications can be filtered and marked read', async ({ page }) => {
  await loginAs(page, demoAccounts.learnerCompleted.email, demoAccounts.learnerCompleted.password);
  await page.goto('/notifications');
  await expect(page.getByTestId('notifications-page')).toBeVisible();

  const rows = page.getByTestId('notification-row');
  await expect(rows.first()).toBeVisible({ timeout: 15_000 });

  await page.getByTestId('notifications-unread-only').check();
  await page.getByTestId('notifications-unread-only').uncheck();
  await expect(rows.first()).toBeVisible();
  const markAllBtn = page.getByTestId('notifications-mark-all-read');
  if (await markAllBtn.isEnabled()) {
    await markAllBtn.click();
  }
});

test('pending review course exists for admin but stays off guest catalog', async ({ page, request }) => {
  const admin = await apiLogin(
    request,
    demoAccounts.admin.email,
    demoAccounts.admin.password,
  );
  const draftRes = await request.get(`${apiBaseUrl}/admin/courses?status=PENDING_REVIEW`, {
    headers: authHeaders(admin.accessToken),
  });
  const draftSlugs = ((await draftRes.json()).data as Array<{ slug: string }>).map((c) => c.slug);
  expect(draftSlugs).toContain(demoCourses.moderationDraft);

  await loginAs(page, demoAccounts.admin.email, demoAccounts.admin.password);
  await page.goto('/admin/courses');
  await page.getByTestId('admin-course-status-filter').selectOption('PENDING_REVIEW');
  await expect(page.getByTestId(`admin-course-card-${demoCourses.moderationDraft}`)).toBeVisible();

  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await page.goto('/courses');
  await page.getByTestId('courses-search-input').fill('enterprise-blockchain');
  await page.getByTestId('courses-search-submit').click();
  await expect(page.getByText(/Blockchain doanh nghiệp/i)).toHaveCount(0);
});

test('session persists after reload on dashboard', async ({ page }) => {
  await loginAs(page, demoAccounts.learnerActive.email, demoAccounts.learnerActive.password);
  await page.reload();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
});

test('paid course detail shows thumbnail for guest', async ({ page }) => {
  await page.goto(`/courses/${demoCourses.paidAnalytics}`);
  await expect(page.getByTestId('course-detail-page')).toBeVisible();
  const thumb = page.locator('img[alt*="Bảo mật"], img[src*="unsplash"], img[src*="cloudinary"]').first();
  await expect(thumb).toBeVisible();
  await expect(thumb).toHaveAttribute('src', /.+/);
});

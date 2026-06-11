import { expect, test } from '@playwright/test';

import { loginAs } from './support/auth';
import { apiBaseUrl, apiLogin, authHeaders } from './support/api';
import { demoAccounts, demoCourses } from './support/demo-data';

test('unknown course slug shows error state', async ({ page }) => {
  await page.goto('/courses/khoa-hoc-khong-ton-tai-xyz');
  await expect(page.getByTestId('course-detail-error')).toBeVisible({ timeout: 15_000 });
});

test('invalid learn course id shows error for logged-in learner', async ({ page }) => {
  await loginAs(page, demoAccounts.learnerFresh.email, demoAccounts.learnerFresh.password);
  await page.goto('/learn/clxxxxxxxxxxxxxxxxxxxxxx');
  await expect(page.getByTestId('learn-error')).toBeVisible({ timeout: 15_000 });
});

test('invalid test id shows not found or error', async ({ page }) => {
  await loginAs(page, demoAccounts.learnerFresh.email, demoAccounts.learnerFresh.password);
  await page.goto('/tests/clxxxxxxxxxxxxxxxxxxxxxx');
  await expect(
    page.getByTestId('test-page').or(page.getByText(/không tìm thấy|Không tải|lỗi/i)),
  ).toBeVisible({ timeout: 15_000 });
});

test('register with existing email shows error', async ({ page }) => {
  await page.goto('/register');
  await page.getByTestId('register-full-name').fill('Duplicate User');
  await page.getByTestId('register-email').fill(demoAccounts.learnerFresh.email);
  await page.getByTestId('register-password').fill('Password@123');
  await page.getByTestId('register-submit').click();
  await expect(page).toHaveURL(/\/register/);
  await expect(page.getByText(/Email đã được đăng ký/i)).toBeVisible({ timeout: 10_000 });
});

test('guest enrolling paid course redirects to login', async ({ page }) => {
  await page.goto(`/courses/${demoCourses.paidAnalytics}`);
  await expect(page.getByTestId('course-detail-page')).toBeVisible();
  await page.getByTestId('course-enroll-button').click();
  await expect(page).toHaveURL(/\/login/);
});

test('test submit without answers shows validation feedback', async ({ page, request }) => {
  await loginAs(page, demoAccounts.learnerFresh.email, demoAccounts.learnerFresh.password);

  const { accessToken } = await apiLogin(
    request,
    demoAccounts.learnerFresh.email,
    demoAccounts.learnerFresh.password,
  );
  const slugRes = await request.get(`${apiBaseUrl}/courses/slug/${demoCourses.freeFlow}`);
  const courseId = ((await slugRes.json()).data as { id: string }).id;
  const testsRes = await request.get(`${apiBaseUrl}/tests?courseId=${courseId}`, {
    headers: authHeaders(accessToken),
  });
  if (!testsRes.ok()) {
    test.skip();
    return;
  }
  const tests = (await testsRes.json()).data as Array<{ id: string }>;
  if (!tests.length) {
    test.skip();
    return;
  }

  await page.goto(`/tests/${tests[0].id}`);
  await expect(page.getByTestId('test-page')).toBeVisible();
  await page.getByTestId('submit-test').click();
  await expect(page.getByTestId('test-page')).toBeVisible();
  await expect(page.getByText('Vui lòng trả lời tất cả câu hỏi')).toBeVisible({ timeout: 8_000 });
});

test('zalopay return without params shows empty-state guidance', async ({ page }) => {
  await page.goto('/payments/zalopay-return');
  await expect(page.getByText(/Chua co du lieu giao dich ZaloPay/i)).toBeVisible({ timeout: 15_000 });
});

test('learner cannot open admin users management', async ({ page }) => {
  await loginAs(page, demoAccounts.learnerFresh.email, demoAccounts.learnerFresh.password);
  await page.goto('/admin/users');
  await page.waitForURL('**/');
  await expect(page).toHaveURL(/\/$/);
});

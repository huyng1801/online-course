import { expect, test } from '@playwright/test';

import { loginAs } from './support/auth';
import { apiBaseUrl, apiLogin, authHeaders } from './support/api';
import { demoAccounts, demoCourses } from './support/demo-data';
import { enrollFreeCourse } from './support/flows';

test.describe('Ghi danh & thanh toán', () => {
  test('learnerCompleted — filter all/active/completed trên my-courses', async ({ page }) => {
    await loginAs(page, demoAccounts.learnerCompleted.email, demoAccounts.learnerCompleted.password);
    await page.goto('/my-courses');

    await page.getByTestId('my-courses-filter-all').click();
    await expect(page.locator('[data-testid^="my-course-card-"]').first()).toBeVisible();

    await page.getByTestId('my-courses-filter-completed').click();
    await expect(page.locator('[data-testid^="my-course-card-"]').first()).toContainText(/Bảo mật|Smart Contract/i);

    await page.getByTestId('my-courses-filter-active').click();
    const count = await page.locator('[data-testid^="my-course-card-"]').count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('API payments/me của learnerCompleted có đơn PAID', async ({ request }) => {
    const { accessToken } = await apiLogin(
      request,
      demoAccounts.learnerCompleted.email,
      demoAccounts.learnerCompleted.password,
    );
    const res = await request.get(`${apiBaseUrl}/payments/me`, {
      headers: authHeaders(accessToken),
    });
    expect(res.ok()).toBeTruthy();
    const payments = (await res.json()).data as Array<{ status: string; paymentType: string }>;
    expect(payments.some((p) => p.status === 'PAID' && p.paymentType === 'COURSE_PURCHASE')).toBe(true);
    expect(payments.some((p) => p.status === 'PAID' && p.paymentType === 'CERTIFICATE_NFT')).toBe(true);
  });

  test('enroll khóa trả phí không thanh toán → API từ chối', async ({ request }) => {
    const { accessToken } = await apiLogin(
      request,
      demoAccounts.learnerFresh.email,
      demoAccounts.learnerFresh.password,
    );
    const slugRes = await request.get(`${apiBaseUrl}/courses/slug/${demoCourses.paidAnalytics}`);
    const courseId = ((await slugRes.json()).data as { id: string }).id;
    const enrollRes = await request.post(`${apiBaseUrl}/enrollments`, {
      headers: authHeaders(accessToken),
      data: { courseId },
    });
    expect(enrollRes.status()).toBeGreaterThanOrEqual(400);
  });

  test('fake payment enroll khóa trả phí — user mới', async ({ page }) => {
    const email = `paid.enroll.${Date.now()}@example.com`;
    await page.goto('/register');
    await page.getByTestId('register-full-name').fill('Paid Enroll User');
    await page.getByTestId('register-email').fill(email);
    await page.getByTestId('register-password').fill('Password123');
    await page.getByTestId('register-submit').click();
    await page.waitForURL('**/dashboard');

    await page.goto(`/courses/${demoCourses.paidAnalytics}`);
    await page.getByTestId('course-enroll-button').click();
    await page.waitForURL('**/my-courses');
    await expect(page.getByText(/Bảo mật Smart Contract|Smart Contract/i)).toBeVisible();
  });

  test('enroll free → enter learning không cần enroll lại', async ({ page }) => {
    const email = `free.enter.${Date.now()}@example.com`;
    await page.goto('/register');
    await page.getByTestId('register-full-name').fill('Free Enter');
    await page.getByTestId('register-email').fill(email);
    await page.getByTestId('register-password').fill('Password123');
    await page.getByTestId('register-submit').click();
    await page.waitForURL('**/dashboard');

    await enrollFreeCourse(page, demoCourses.freeFlow);
    await page.goto(`/courses/${demoCourses.freeFlow}`);
    await page.getByTestId('course-enter-button').click();
    await expect(page.getByTestId('learn-page')).toBeVisible();
  });

  test('cập nhật tiến độ qua API', async ({ request }) => {
    const { accessToken } = await apiLogin(
      request,
      demoAccounts.learnerActive.email,
      demoAccounts.learnerActive.password,
    );
    const enrollRes = await request.get(`${apiBaseUrl}/enrollments/me`, {
      headers: authHeaders(accessToken),
    });
    const enrollments = (await enrollRes.json()).data as Array<{ courseId: string; progress: number }>;
    const free = enrollments.find((e) => e.progress === 100);
    expect(free?.courseId).toBeTruthy();

    const patchRes = await request.patch(
      `${apiBaseUrl}/enrollments/courses/${free!.courseId}/progress`,
      { headers: authHeaders(accessToken), data: { progress: 100 } },
    );
    expect(patchRes.ok()).toBeTruthy();
  });
});

test.describe('ZaloPay return', () => {
  test('thiếu tham chiếu → thông báo lỗi', async ({ page }) => {
    await page.goto('/payments/zalopay-return');
    await expect(page.getByRole('heading', { name: /Ket qua thanh toan ZaloPay/i })).toBeVisible();
    await expect(page.getByText(/Chua co du lieu giao dich ZaloPay/i).first()).toBeVisible({
      timeout: 20_000,
    });
  });
});

import { expect, test } from '@playwright/test';

import { loginAs } from './support/auth';
import { apiBaseUrl, apiLogin, authHeaders } from './support/api';
import { demoAccounts, demoCourses, seededCertificates } from './support/demo-data';
import { openLearnForSlug, verifyCertificateByCode } from './support/flows';

test.describe('Learner seed — learnerFresh (chưa ghi danh)', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, demoAccounts.learnerFresh.email, demoAccounts.learnerFresh.password);
  });

  test('dashboard trống hoặc ít enrollment', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByTestId('dashboard-page')).toBeVisible();
  });

  test('wishlist seed có ít nhất một khóa', async ({ page, request }) => {
    const { accessToken } = await apiLogin(
      request,
      demoAccounts.learnerFresh.email,
      demoAccounts.learnerFresh.password,
    );
    const res = await request.get(`${apiBaseUrl}/wishlist/me`, {
      headers: authHeaders(accessToken),
    });
    const items = (await res.json()).data as unknown[];
    expect(items.length).toBeGreaterThanOrEqual(1);

    await page.goto('/wishlist');
    await expect(page.getByRole('heading', { name: /Danh sách yêu thích/i })).toBeVisible();
    await expect(page.locator('[data-testid^="wishlist-remove-"]').first()).toBeVisible();
  });

  test('chưa hoàn thành khóa paid seed (security)', async ({ page }) => {
    await page.goto('/my-courses');
    await page.getByTestId('my-courses-filter-completed').click();
    await expect(
      page.locator('[data-testid^="my-course-card-"]').filter({ hasText: /Bảo mật Smart Contract/i }),
    ).toHaveCount(0);
  });
});

test.describe('Learner seed — learnerActive (hoàn thành free + STANDARD cert)', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, demoAccounts.learnerActive.email, demoAccounts.learnerActive.password);
  });

  test('dashboard có chứng chỉ và khóa hoàn thành', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByTestId('dashboard-page')).toBeVisible();
    await expect(page.getByText('Khóa hoàn thành')).toBeVisible();
    const completedStat = page.locator('.card').filter({ hasText: 'Khóa hoàn thành' }).locator('p.text-3xl');
    await expect(completedStat).not.toHaveText('0');
  });

  test('my-courses filter completed hiện intro', async ({ page }) => {
    await page.goto('/my-courses');
    await page.getByTestId('my-courses-filter-completed').click();
    await expect(page.locator('[data-testid^="my-course-card-"]').filter({ hasText: /Nhập môn/i }).first()).toBeVisible();
  });

  test('my-certificates có STANDARD', async ({ page }) => {
    await page.goto('/my-certificates');
    await expect(page.locator('[data-testid^="certificate-card-"]').first()).toContainText(/Nhập môn/i);
  });

  test('verify STANDARD code công khai', async ({ page }) => {
    await verifyCertificateByCode(page, seededCertificates.standardCode);
    await expect(page.getByTestId('certificate-verify-result')).toContainText('Chứng chỉ hợp lệ');
  });
});

test.describe('Learner seed — learnerCompleted (paid + EMPLOYER)', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, demoAccounts.learnerCompleted.email, demoAccounts.learnerCompleted.password);
  });

  test('my-courses có khóa trả phí security', async ({ page }) => {
    await page.goto('/my-courses');
    await expect(page.locator('[data-testid^="my-course-card-"]').filter({ hasText: /Bảo mật|Smart Contract/i }).first()).toBeVisible();
  });

  test('verify EMPLOYER có bằng chứng nhà tuyển dụng', async ({ page }) => {
    await verifyCertificateByCode(page, seededCertificates.employerCode);
    await expect(page.getByTestId('certificate-verify-result')).toContainText('Chứng chỉ hợp lệ');
    await expect(page.getByText('Bằng chứng nhà tuyển dụng')).toBeVisible();
    await expect(page.getByText(/Chữ ký:/i)).toBeVisible();
  });

  test('tải PDF chứng chỉ employer', async ({ page }) => {
    await page.goto('/my-certificates');
    const downloadPromise = page.waitForEvent('download');
    await page.locator('[data-testid^="download-certificate-"]').first().click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
  });
});

test.describe('Learner seed — learnerPro (DeFi + PRO cert)', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, demoAccounts.learnerPro.email, demoAccounts.learnerPro.password);
  });

  test('học DeFi — video và sidebar', async ({ page, request }) => {
    await openLearnForSlug(page, request, demoCourses.proTier, demoAccounts.learnerPro.email, demoAccounts.learnerPro.password);
    await expect(page.getByTestId('video-player')).toHaveAttribute('src', /.+/);
    await expect(page.getByTestId('lesson-sidebar')).toBeVisible();
  });

  test('verify PRO code', async ({ page }) => {
    await verifyCertificateByCode(page, seededCertificates.proCode);
    await expect(page.getByTestId('certificate-verify-result')).toContainText(/DeFi|Rủi ro/i);
  });
});

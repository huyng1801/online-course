import { expect, test } from '@playwright/test';

import { loginAs } from './support/auth';
import { apiBaseUrl, apiLogin } from './support/api';
import { demoAccounts, seededCertificates } from './support/demo-data';
import {
  completeLessonProgressViaUi,
  enrollFreeCourse,
  passBlockchainIntroTest,
  purchaseCertificateTier,
  verifyCertificateByCode,
} from './support/flows';

test.describe('Xác minh chứng chỉ — công khai', () => {
  test('mã không tồn tại → lỗi', async ({ page }) => {
    await page.goto('/certificates/verify');
    await page.getByTestId('verify-mode-code').click();
    await page.getByTestId('verify-value-input').fill('CERT-DOES-NOT-EXIST-999');
    await page.getByTestId('verify-submit').click();
    await expect(page.getByTestId('certificate-verify-error')).toBeVisible({ timeout: 15_000 });
  });

  test('hash toàn số không → lỗi', async ({ page }) => {
    await page.goto('/certificates/verify');
    await page.getByTestId('verify-mode-hash').click();
    await page.getByTestId('verify-value-input').fill('0'.repeat(64));
    await page.getByTestId('verify-submit').click();
    await expect(page.getByTestId('certificate-verify-error')).toBeVisible({ timeout: 15_000 });
  });

  test('cả 3 mã seed đều hợp lệ', async ({ page }) => {
    for (const code of [
      seededCertificates.standardCode,
      seededCertificates.proCode,
      seededCertificates.employerCode,
    ]) {
      await verifyCertificateByCode(page, code);
      await expect(page.getByTestId('certificate-verify-result')).toContainText('Chứng chỉ hợp lệ');
      await page.goto('/certificates/verify');
    }
  });

  test('hash ↔ code cùng một chứng chỉ', async ({ page }) => {
    await verifyCertificateByCode(page, seededCertificates.standardCode);
    const text = await page.getByTestId('certificate-verify-result').innerText();
    const hashMatch = text.match(/\b[a-f0-9]{64}\b/i);
    expect(hashMatch).not.toBeNull();

    await page.goto('/certificates/verify');
    await page.getByTestId('verify-mode-hash').click();
    await page.getByTestId('verify-value-input').fill(hashMatch![0]);
    await page.getByTestId('verify-submit').click();
    await expect(page.getByTestId('certificate-verify-result')).toContainText('Chứng chỉ hợp lệ');
  });
});

test.describe('Mua chứng chỉ NFT — learner mới', () => {
  test.describe.configure({ mode: 'serial' });

  const wallet = '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc';
  const user = {
    email: `cert.buyer.${Date.now()}@example.com`,
    password: 'Password123',
    name: `Cert Buyer ${Date.now()}`,
  };

  test('đăng ký → học free → mua STANDARD qua fake pay', async ({ page }) => {
    await page.goto('/register');
    await page.getByTestId('register-full-name').fill(user.name);
    await page.getByTestId('register-email').fill(user.email);
    await page.getByTestId('register-password').fill(user.password);
    await page.getByTestId('register-submit').click();
    await page.waitForURL('**/dashboard');

    await enrollFreeCourse(page, 'intro-to-blockchain');
    await page.getByRole('link', { name: /Nhập môn Blockchain/i }).click();
    await passBlockchainIntroTest(page);
    await completeLessonProgressViaUi(page);
    await purchaseCertificateTier(page, 'STANDARD', wallet);

    await page.goto('/my-certificates');
    await expect(page.getByTestId('my-certificates-page')).toBeVisible();
    await expect(page.locator('[data-testid^="certificate-card-"]').first()).toBeVisible();
  });
});

test.describe('API chứng chỉ', () => {
  test('pricing có 3 tier', async ({ request }) => {
    const res = await request.get(`${apiBaseUrl}/certificates/pricing`);
    const body = await res.json();
    const tiers = (body.data as Array<{ tier: string }>).map((t) => t.tier);
    expect(tiers).toEqual(expect.arrayContaining(['STANDARD', 'PRO', 'EMPLOYER_VERIFY']));
  });

  test('learnerCompleted có cert EMPLOYER qua API', async ({ request }) => {
    const { accessToken } = await apiLogin(
      request,
      demoAccounts.learnerCompleted.email,
      demoAccounts.learnerCompleted.password,
    );
    const res = await request.get(`${apiBaseUrl}/certificates/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const certs = (await res.json()).data as Array<{ tier: string; certificateCode: string }>;
    expect(certs.some((c) => c.certificateCode === seededCertificates.employerCode)).toBe(true);
    expect(certs.some((c) => c.tier === 'EMPLOYER_VERIFY')).toBe(true);
  });
});

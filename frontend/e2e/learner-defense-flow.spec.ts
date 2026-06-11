import { expect, test } from '@playwright/test';

import { loginAs } from './support/auth';
import { completeLessonProgressViaUi, passBlockchainIntroTest } from './support/flows';
import { demoAccounts, demoCourses } from './support/demo-data';

test('learner completes the defense flow from enrollment to certificate verification', async ({ page }) => {
  const reviewComment = 'Playwright defense review: full flow works end-to-end.';

  await loginAs(page, demoAccounts.learnerFresh.email, demoAccounts.learnerFresh.password);

  await page.goto(`/courses/${demoCourses.freeFlow}`);
  await expect(page.getByTestId('course-detail-page')).toBeVisible();

  await page.getByTestId('course-wishlist-button').click();
  const enrollBtn = page.getByTestId('course-enroll-button');
  if (await enrollBtn.count()) {
    await enrollBtn.click();
    await page.waitForURL('**/my-courses');
  } else {
    await page.getByTestId('course-enter-button').click();
    await page.waitForURL('**/learn/**');
    await page.goto('/my-courses');
  }
  await expect(page.getByRole('heading', { name: 'Khóa học của tôi' })).toBeVisible();
  await page.getByRole('link', { name: /Nhập môn Blockchain/i }).click();

  await expect(page.getByTestId('learn-page')).toBeVisible();
  await passBlockchainIntroTest(page);
  await completeLessonProgressViaUi(page);

  await expect(page.getByTestId('issue-certificate-panel')).toBeVisible({ timeout: 15_000 });
  const walletInput = page.getByTestId('certificate-wallet-input');
  if (await walletInput.count()) {
    await walletInput.fill('0x71C7656EC7ab88b098defB751B7401B5f6d8976F');
    await page.getByTestId('issue-certificate-button').click();
    await expect(page.getByTestId('issue-certificate-panel')).toContainText('đã có chứng chỉ');
  } else {
    await expect(page.getByTestId('issue-certificate-panel')).toContainText('đã có chứng chỉ');
  }

  await page.goto('/my-certificates');
  await expect(page.getByTestId('my-certificates-page')).toBeVisible();
  await expect(page.locator('[data-testid^="certificate-card-"]').first()).toContainText('Nhập môn Blockchain');

  const downloadPromise = page.waitForEvent('download');
  await page.locator('[data-testid^="download-certificate-"]').first().click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.pdf$/i);

  await page.locator('[data-testid^="verify-certificate-"]').first().click();
  await expect(page.getByTestId('certificate-verify-result')).toContainText('Chứng chỉ hợp lệ');
  await expect(page.getByTestId('certificate-verify-result')).toContainText('Nhập môn Blockchain');

  await page.goto(`/courses/${demoCourses.freeFlow}`);
  await expect(page.getByTestId('review-form')).toBeVisible();
  await page.getByTestId('review-content-rating').selectOption('5');
  await page.getByTestId('review-instructor-rating').selectOption('5');
  await page.getByTestId('review-comment').fill(reviewComment);
  await page.getByTestId('review-submit').click();
  await expect(page.getByTestId('reviews-list')).toContainText(reviewComment);

  await page.goto('/wishlist');
  await expect(page.getByText('Nhập môn Blockchain')).toBeVisible();
});

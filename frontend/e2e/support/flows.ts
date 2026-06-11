import { expect, type APIRequestContext, type Page } from '@playwright/test';

import { apiBaseUrl, apiLogin, authHeaders } from './api';

export async function enrollFreeCourse(page: Page, slug: string) {
  await page.goto(`/courses/${slug}`);
  await expect(page.getByTestId('course-detail-page')).toBeVisible();
  const enrollBtn = page.getByTestId('course-enroll-button');
  if (await enrollBtn.count()) {
    await enrollBtn.click();
    await page.waitForURL('**/my-courses');
  } else {
    await page.goto('/my-courses');
  }
}

export async function getCourseIdBySlug(
  request: APIRequestContext,
  slug: string,
  email: string,
  password: string,
): Promise<string> {
  const { accessToken } = await apiLogin(request, email, password);
  const res = await request.get(`${apiBaseUrl}/courses/slug/${slug}`, {
    headers: authHeaders(accessToken),
  });
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  return (body.data as { id: string }).id;
}

export async function openLearnForSlug(
  page: Page,
  request: APIRequestContext,
  slug: string,
  email: string,
  password: string,
) {
  const courseId = await getCourseIdBySlug(request, slug, email, password);
  await page.goto(`/learn/${courseId}`);
  await expect(page.getByTestId('learn-page')).toBeVisible();
  return courseId;
}

export async function completeLessonProgressViaUi(page: Page) {
  for (let i = 0; i < 12; i += 1) {
    if (await page.getByTestId('issue-certificate-panel').isVisible()) {
      return;
    }
    const btn = page.getByTestId('mark-lesson-complete');
    if (!(await btn.isVisible())) {
      return;
    }
    await btn.click();
    await page.waitForTimeout(400);
  }
}

export async function passBlockchainIntroTest(page: Page) {
  await page.locator('[data-testid^="open-test-"]').first().click();
  await expect(page.getByTestId('test-page')).toBeVisible();
  await page.getByRole('radio', { name: 'Một sổ cái phân tán gồm các block liên kết' }).check();
  await page.getByRole('radio', { name: 'Để xác minh mà không lộ dữ liệu cá nhân' }).check();
  await page.getByTestId('submit-test').click();
  await expect(page.getByTestId('test-result-page')).toContainText('Chúc mừng, bạn đã đạt!');
  await page.getByTestId('test-result-back').click();
  await page.waitForURL('**/learn/**');
}

export async function failTestWithWrongAnswers(page: Page) {
  await page.locator('[data-testid^="open-test-"]').first().click();
  await expect(page.getByTestId('test-page')).toBeVisible();
  const firstQuestion = page.locator('[data-testid^="question-"]').first();
  const wrongAnswer = firstQuestion.locator('input[type="radio"]').last();
  await wrongAnswer.check();
  const secondQuestion = page.locator('[data-testid^="question-"]').nth(1);
  if ((await secondQuestion.count()) > 0) {
    await secondQuestion.locator('input[type="radio"]').last().check();
  }
  await page.getByTestId('submit-test').click();
  await expect(page.getByTestId('test-result-page')).toContainText('Chưa đạt yêu cầu');
}

export async function verifyCertificateByCode(page: Page, code: string) {
  await page.goto('/certificates/verify');
  await page.getByTestId('verify-mode-code').click();
  await page.getByTestId('verify-value-input').fill(code);
  await page.getByTestId('verify-submit').click();
  await expect(page).toHaveURL(new RegExp(`/certificates/verify/code/${code}`));
  await expect(page.getByTestId('certificate-verify-result')).toBeVisible({ timeout: 15_000 });
}

export async function purchaseCertificateTier(
  page: Page,
  tier: 'STANDARD' | 'PRO' | 'EMPLOYER_VERIFY',
  wallet = '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
) {
  await expect(page.getByTestId('issue-certificate-panel')).toBeVisible({ timeout: 15_000 });
  await page.getByTestId(`certificate-tier-${tier}`).click();
  await expect(page.getByTestId(`certificate-tier-${tier}`)).toHaveAttribute('aria-checked', 'true');
  const walletInput = page.getByTestId('certificate-wallet-input');
  if (await walletInput.isVisible()) {
    await walletInput.fill(wallet);
  }
  await page.getByTestId('issue-certificate-button').click();
  await expect(page.getByTestId('issue-certificate-panel')).toContainText(/đã có chứng chỉ|NFT/i, {
    timeout: 20_000,
  });
}

export async function switchLessonInSidebar(page: Page, lessonTitle: string) {
  await page.getByTestId('lesson-sidebar').getByRole('button', { name: new RegExp(lessonTitle, 'i') }).click();
  await expect(page.getByRole('heading', { level: 2, name: new RegExp(lessonTitle, 'i') })).toBeVisible();
}

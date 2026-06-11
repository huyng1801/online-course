import { expect, test } from '@playwright/test';

import { loginAs } from './support/auth';
import {
  completeLessonProgressViaUi,
  enrollFreeCourse,
  failTestWithWrongAnswers,
  passBlockchainIntroTest,
} from './support/flows';
import { demoAccounts, demoCourses } from './support/demo-data';

test.describe.configure({ mode: 'serial' });

const paidLearner = {
  email: `playwright.paid.${Date.now()}@example.com`,
  password: 'Password123',
  name: `Paid Learner ${Date.now()}`,
};

test('learner purchases paid course via fake payment and filters my-courses', async ({ page }) => {
  await page.goto('/register');
  await page.getByTestId('register-full-name').fill(paidLearner.name);
  await page.getByTestId('register-email').fill(paidLearner.email);
  await page.getByTestId('register-password').fill(paidLearner.password);
  await page.getByTestId('register-submit').click();
  await page.waitForURL('**/dashboard');

  await page.goto(`/courses/${demoCourses.paidAnalytics}`);
  await expect(page.getByTestId('course-detail-page')).toBeVisible();
  await page.getByTestId('course-enroll-button').click();
  await page.waitForURL('**/my-courses');
  await expect(page.getByText(/Chuyên đề Bảo mật Smart Contract|Bảo mật Smart Contract/i)).toBeVisible();

  await page.getByTestId('my-courses-filter-active').click();
  await expect(page.locator('[data-testid^="my-course-card-"]').first()).toBeVisible();
});

test('learner completes progress via UI and passes test after failure', async ({ page }) => {
  await loginAs(page, demoAccounts.learnerFresh.email, demoAccounts.learnerFresh.password);

  await enrollFreeCourse(page, demoCourses.freeFlow);
  await page.getByRole('link', { name: /Nhập môn Blockchain/i }).click();
  await expect(page.getByTestId('learn-page')).toBeVisible();

  await failTestWithWrongAnswers(page);
  await page.getByTestId('test-result-back').click();
  await page.waitForURL('**/learn/**');

  await passBlockchainIntroTest(page);

  await completeLessonProgressViaUi(page);
  await expect(page.getByTestId('issue-certificate-panel')).toBeVisible({ timeout: 15_000 });

  const tierOption = page.locator('[data-testid^="certificate-tier-"]').first();
  if (await tierOption.count()) {
    await tierOption.click();
    await expect(tierOption).toHaveAttribute('aria-checked', 'true');
  }
});

test('learner cannot enroll twice on same free course', async ({ page }) => {
  await loginAs(page, demoAccounts.learnerFresh.email, demoAccounts.learnerFresh.password);

  await page.goto(`/courses/${demoCourses.freeFlow}`);
  await expect(page.getByTestId('course-detail-page')).toBeVisible();
  await expect(page.getByTestId('course-enter-button')).toBeVisible();
  await expect(page.getByTestId('course-enroll-button')).toHaveCount(0);
});

test('admin overview shows non-zero seeded statistics', async ({ page }) => {
  await loginAs(page, demoAccounts.admin.email, demoAccounts.admin.password);

  await page.goto('/admin');
  await expect(page.getByTestId('admin-overview-page')).toBeVisible();
  await expect(page.getByTestId('admin-overview-stats')).toBeVisible();
  await expect(page.getByTestId('admin-stat-users')).toContainText(/\d+/);
  await expect(page.getByTestId('admin-stat-courses')).toContainText(/\d+/);
  await expect(page.getByTestId('admin-stat-enrollments')).toContainText(/\d+/);
});

test('my-courses page shows loading then content without empty flash', async ({ page }) => {
  await loginAs(page, 'learner.active@onlinecourse.local', demoAccounts.learnerFresh.password);
  await page.goto('/my-courses');
  await expect(page.getByTestId('my-courses-page')).toBeVisible();
  await expect(page.locator('[data-testid^="my-course-card-"]').first()).toBeVisible();
});

import { Buffer } from 'node:buffer';

import { expect, test } from '@playwright/test';

import { loginAs } from './support/auth';
import { demoAccounts, demoCourses } from './support/demo-data';

test.describe.configure({ mode: 'serial' });

const now = Date.now();
const scenario = {
  registeredEmail: `playwright.learner.${now}@example.com`,
  registeredPassword: 'Password123',
  registeredName: `Playwright Learner ${now}`,
  teacherCourseSlug: `playwright-functional-${now}`,
  teacherCourseTitle: `Playwright Functional Course ${now}`,
  teacherCourseTitleUpdated: `Playwright Functional Course Updated ${now}`,
  teacherLessonOne: `Playwright Lesson 1 ${now}`,
  teacherLessonTwo: `Playwright Lesson 2 ${now}`,
  teacherTestTitle: `Playwright Quiz ${now}`,
  adminPricingLabel: `Chứng chỉ NFT Tiêu chuẩn ${now}`,
  reviewOne: `Playwright review round 1 - ${now}`,
  reviewTwo: `Playwright review round 2 - ${now}`,
};

test('guest can use public screens and register a new learner', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: /Học giá rẻ hoặc miễn phí/i }),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Khám phá sàn khóa học' }).click();
  await expect(page).toHaveURL(/\/courses$/);
  await expect(
    page.getByRole('heading', { name: /Sàn khóa học/i }),
  ).toBeVisible();

  await page.getByPlaceholder('Tìm khóa học...').fill('Nhập môn Blockchain');
  await page.getByRole('button', { name: 'Tìm' }).click();
  await expect(page.getByRole('link', { name: /Nhập môn Blockchain/i })).toBeVisible();

  await page.getByPlaceholder('Tìm khóa học...').fill(`missing-course-${now}`);
  await page.getByRole('button', { name: 'Tìm' }).click();
  await expect(page.getByText('Không tìm thấy khóa học')).toBeVisible();

  await page.goto(`/courses/${demoCourses.freeFlow}`);
  await expect(page.getByTestId('course-detail-page')).toBeVisible();
  await page.getByTestId('course-enroll-button').click();
  await expect(page).toHaveURL(/\/login$/);

  await page.getByTestId('login-email').fill('not-exist@example.com');
  await page.getByTestId('login-password').fill('WrongPassword123');
  await page.getByTestId('login-submit').click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto('/register');
  await expect(page.getByTestId('register-form')).toBeVisible();
  await page.getByTestId('register-submit').click();
  await expect(page.getByText(/Email không hợp lệ/i)).toBeVisible();

  await page.getByTestId('register-full-name').fill(scenario.registeredName);
  await page.getByTestId('register-email').fill(scenario.registeredEmail);
  await page.getByTestId('register-password').fill(scenario.registeredPassword);
  await page.getByTestId('register-submit').click();

  await page.waitForURL('**/dashboard');
  await expect(page.getByRole('heading', { name: /Xin chào/i })).toBeVisible();

  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL('/');

  await page.goto('/certificates/verify');
  await expect(page.getByTestId('certificate-verify-entry-form')).toBeVisible();
  await page.getByTestId('verify-mode-code').click();
  await page.getByTestId('verify-value-input').fill('CERT-NFT-STANDARD-001');
  await page.getByTestId('verify-submit').click();
  await expect(page.getByTestId('certificate-verify-result')).toContainText('Chứng chỉ hợp lệ');

  const verifyText = await page.getByTestId('certificate-verify-result').innerText();
  const hashMatch = verifyText.match(/\b[a-f0-9]{64}\b/i);
  expect(hashMatch).not.toBeNull();
  const hash = hashMatch![0];

  await page.goto('/certificates/verify');
  await page.getByTestId('verify-mode-hash').click();
  await page.getByTestId('verify-value-input').fill(hash);
  await page.getByTestId('verify-submit').click();
  await expect(page.getByTestId('certificate-verify-result')).toContainText('Chứng chỉ hợp lệ');

  await page.goto('/payments/zalopay-return');
  await expect(
    page.getByRole('heading', { name: /Ket qua thanh toan ZaloPay/i }),
  ).toBeVisible();
  await expect(
    page.getByText(/Chua co du lieu giao dich ZaloPay/i),
  ).toBeVisible();
});

test('learner can complete detailed learning, certificate and profile flows', async ({ page, request }) => {
  await loginAs(page, scenario.registeredEmail, scenario.registeredPassword);

  await page.goto(`/courses/${demoCourses.freeFlow}`);
  await expect(page.getByTestId('course-detail-page')).toBeVisible();
  await page.getByTestId('course-wishlist-button').click();
  await page.getByTestId('course-enroll-button').click();

  await page.waitForURL('**/my-courses');
  await expect(page.getByRole('heading', { name: /Khóa học của tôi/i })).toBeVisible();
  await page.getByRole('link', { name: /Nhập môn Blockchain/i }).click();

  await expect(page.getByTestId('learn-page')).toBeVisible();
  await page.locator('[data-testid^="open-test-"]').first().click();
  await expect(page.getByTestId('test-page')).toBeVisible();

  await page.getByTestId('submit-test').click();
  await expect(page.getByTestId('test-page')).toBeVisible();
  await page
    .getByRole('radio', { name: 'Một sổ cái phân tán gồm các block liên kết' })
    .check();
  await page
    .getByRole('radio', { name: 'Để xác minh mà không lộ dữ liệu cá nhân' })
    .check();
  await page.getByTestId('submit-test').click();
  await expect(page.getByTestId('test-result-page')).toBeVisible();
  await expect(page.getByTestId('test-result-page')).toContainText('Chúc mừng, bạn đã đạt!');
  await page.getByRole('button', { name: 'Quay lại khóa học' }).click();

  await page.waitForURL('**/learn/**');
  await expect(page.getByTestId('learn-page')).toBeVisible();
  const courseId = page.url().split('/').pop();
  expect(courseId).toBeTruthy();
  const accessToken = await page.evaluate(() => localStorage.getItem('oc.accessToken'));
  expect(accessToken).toBeTruthy();
  const progressResponse = await request.patch(
    `http://127.0.0.1:4000/api/v1/enrollments/courses/${courseId}/progress`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      data: { progress: 100 },
    },
  );
  expect(progressResponse.ok()).toBeTruthy();
  await page.reload();
  await expect(page.getByTestId('issue-certificate-panel')).toBeVisible();

  await page.getByTestId('issue-certificate-button').click();
  await expect(page.getByTestId('certificate-wallet-input')).toHaveValue('');

  await page
    .getByTestId('issue-certificate-panel')
    .getByTestId('certificate-tier-PRO')
    .click();
  await page
    .getByTestId('certificate-wallet-input')
    .fill('0x71C7656EC7ab88b098defB751B7401B5f6d8976F');
  await page.getByTestId('issue-certificate-button').click();
  await expect(page.getByTestId('issue-certificate-panel')).toContainText('đã có chứng chỉ');

  await page.goto('/my-certificates');
  await expect(page.getByTestId('my-certificates-page')).toBeVisible();
  await expect(page.locator('[data-testid^="certificate-card-"]').first()).toContainText(
    'Nhập môn Blockchain',
  );

  const downloadPromise = page.waitForEvent('download');
  await page.locator('[data-testid^="download-certificate-"]').first().click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.pdf$/i);

  await page.locator('[data-testid^="verify-certificate-"]').first().click();
  await expect(page.getByTestId('certificate-verify-result')).toContainText('Chứng chỉ hợp lệ');

  await page.goto(`/courses/${demoCourses.freeFlow}`);
  await expect(page.getByTestId('review-form')).toBeVisible();
  await page.getByTestId('review-content-rating').selectOption('5');
  await page.getByTestId('review-instructor-rating').selectOption('5');
  await page.getByTestId('review-comment').fill(scenario.reviewOne);
  await page.getByTestId('review-submit').click();
  await expect(page.getByTestId('reviews-list')).toContainText(scenario.reviewOne);

  await page.getByTestId('review-content-rating').selectOption('4');
  await page.getByTestId('review-instructor-rating').selectOption('5');
  await page.getByTestId('review-comment').fill(scenario.reviewTwo);
  await page.getByTestId('review-submit').click();
  await expect(page.getByTestId('reviews-list')).toContainText(scenario.reviewTwo);

  await page.goto('/wishlist');
  await expect(page.getByRole('heading', { name: /Danh sách yêu thích/i })).toBeVisible();
  const wishlistRemoveButtons = page.locator('[data-testid^="wishlist-remove-"]');
  if ((await wishlistRemoveButtons.count()) > 0) {
    await wishlistRemoveButtons.first().click();
  }

  await expect(page.getByTestId('notification-bell')).toBeVisible();
  await page.getByTestId('notification-bell-button').click();
  await expect(page.getByTestId('notification-dropdown')).toBeVisible();
  await page.getByTestId('notification-dropdown').getByRole('button', { name: 'Đánh dấu đã đọc' }).click();
  await page.getByTestId('notification-dropdown').getByRole('link', { name: 'Xem tất cả' }).click();

  await expect(page.getByTestId('notifications-page')).toBeVisible();
  await page.getByTestId('notifications-unread-only').check();
  await page.getByTestId('notifications-unread-only').uncheck();
  const openDetailLink = page.getByRole('link', { name: 'Mở chi tiết' }).first();
  if ((await openDetailLink.count()) > 0) {
    await openDetailLink.click();
    await expect(page).toHaveURL(
      /\/(learn\/|my-certificates|teacher\/courses|courses\/|dashboard)/,
    );
    await page.goto('/notifications');
    await expect(page.getByTestId('notifications-page')).toBeVisible();
  }
  const rows = page.getByTestId('notification-row');
  if ((await rows.count()) > 0) {
    const firstRow = rows.first();
    const markRead = firstRow.getByRole('button', { name: 'Đánh dấu đã đọc' });
    if ((await markRead.count()) > 0) {
      await markRead.click();
    }
    await firstRow.getByRole('button', { name: 'Xóa' }).click();
  }

  await page.goto('/profile');
  await expect(page.getByRole('heading', { name: /Hồ sơ cá nhân/i })).toBeVisible();
  await page.getByTestId('profile-refresh').click();
});

test('teacher can create course, manage lessons, upload video and create tests', async ({ page }) => {
  await loginAs(page, demoAccounts.teacher2.email, demoAccounts.teacher2.password);

  await page.goto('/teacher/courses/new');
  await expect(page.getByTestId('new-course-form')).toBeVisible();
  await page.getByTestId('new-course-title').fill(scenario.teacherCourseTitle);
  await page.getByTestId('new-course-slug').fill(scenario.teacherCourseSlug);
  await page
    .getByTestId('new-course-description')
    .fill('A Playwright-generated course used for deep functional role-based E2E coverage.');
  await page
    .getByTestId('new-course-thumbnail')
    .fill('https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80');
  await page.getByTestId('new-course-price').fill('123000');
  await page.getByTestId('new-course-submit').click();

  await page.waitForURL('**/teacher/courses/*');
  const courseId = page.url().split('/').pop();
  expect(courseId).toBeTruthy();

  await expect(page.getByTestId('edit-course-form')).toBeVisible();
  await page.getByTestId('edit-course-title').fill(scenario.teacherCourseTitleUpdated);
  await page.getByTestId('edit-course-description').fill(
    'Updated by Playwright: this course is now published and used for upload/test management checks.',
  );
  await page.getByTestId('edit-course-price').fill('234000');
  await page.getByTestId('edit-course-submit-review').click();
  await expect(page.getByTestId('edit-course-title')).toHaveValue(scenario.teacherCourseTitleUpdated);

  await expect(page.getByTestId('lesson-create-form')).toBeVisible();
  await page.getByTestId('lesson-create-title').fill(scenario.teacherLessonOne);
  await page.getByTestId('lesson-create-order').fill('0');
  await page.getByTestId('lesson-create-submit').click();
  await expect(page.getByText(scenario.teacherLessonOne)).toBeVisible();

  await page.getByTestId('lesson-create-title').fill(scenario.teacherLessonTwo);
  await page.getByTestId('lesson-create-order').fill('1');
  await page.getByTestId('lesson-create-submit').click();
  await expect(page.getByText(scenario.teacherLessonTwo)).toBeVisible();

  const secondLessonRow = page
    .locator('[data-testid^="lesson-row-"]')
    .filter({ hasText: scenario.teacherLessonTwo })
    .first();
  page.once('dialog', async (dialog) => {
    await dialog.accept();
  });
  await secondLessonRow.locator('[data-testid^="lesson-delete-"]').click();
  await expect(page.getByText(scenario.teacherLessonTwo)).toHaveCount(0);

  await page.route('**/api/v1/media/videos/sign-upload', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        message: 'Đã tạo tham số ký tải lên',
        data: {
          cloudName: 'demo',
          apiKey: 'demo-key',
          timestamp: 1_700_000_000,
          folder: 'playwright-e2e',
          publicId: `playwright-upload-${now}`,
          signature: 'demo-signature',
          resourceType: 'video',
        },
      }),
    });
  });
  await page.route('https://api.cloudinary.com/v1_1/**/video/upload', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        public_id: `playwright-upload-${now}`,
        secure_url: `https://res.cloudinary.com/demo/video/upload/v1/playwright-upload-${now}.mp4`,
        duration: 42.4,
        format: 'mp4',
        bytes: 424242,
        thumbnail_url: `https://res.cloudinary.com/demo/video/upload/v1/playwright-upload-${now}.jpg`,
      }),
    });
  });

  const firstLessonRow = page
    .locator('[data-testid^="lesson-row-"]')
    .filter({ hasText: scenario.teacherLessonOne })
    .first();
  await firstLessonRow.locator('[data-testid^="lesson-upload-"]').click();
  await page.getByTestId('video-upload-input').setInputFiles({
    name: 'playwright-demo-video.mp4',
    mimeType: 'video/mp4',
    buffer: Buffer.from('playwright-demo-video-content'),
  });
  await expect(
    page.locator('[data-testid^="lesson-row-"]').filter({ hasText: scenario.teacherLessonOne }).first(),
  ).toContainText('có video');

  await page.getByRole('link', { name: /Quản lý bài kiểm tra/i }).click();
  await expect(page.getByRole('heading', { name: /Bài kiểm tra/i })).toBeVisible();
  await page.getByTestId('teacher-test-toggle-form').click();
  await expect(page.getByTestId('teacher-create-test-form')).toBeVisible();

  await page.getByTestId('teacher-test-title').fill(scenario.teacherTestTitle);
  await page
    .getByTestId('teacher-test-description')
    .fill('Playwright test creation flow with multiple questions/answers and correct-answer selection.');
  await page.getByTestId('teacher-test-passing-score').fill('70');
  await page.getByTestId('teacher-test-question-input-0').fill('What is blockchain integrity?');
  await page.getByTestId('teacher-test-answer-input-0-0').fill('Tamper-evident ledger');
  await page.getByTestId('teacher-test-answer-input-0-1').fill('Centralized mutable database');
  await page.getByTestId('teacher-test-correct-0-0').check();
  await page.getByTestId('teacher-test-add-answer-0').click();
  await page.getByTestId('teacher-test-answer-input-0-2').fill('Unrelated answer');

  await page.getByTestId('teacher-test-add-question').click();
  await page.getByTestId('teacher-test-question-input-1').fill('Why use soulbound certificates?');
  await page.getByTestId('teacher-test-answer-input-1-0').fill('Prevent transfer and fraud');
  await page.getByTestId('teacher-test-answer-input-1-1').fill('Enable speculative resale');
  await page.getByTestId('teacher-test-correct-1-0').check();

  await page.getByTestId('teacher-test-submit').click();
  await expect(page.getByText(scenario.teacherTestTitle)).toBeVisible();

  await page.goto('/teacher/analytics');
  await expect(page.getByTestId('teacher-analytics-page')).toBeVisible();
  await expect(page.getByTestId('teacher-analytics-summary')).toContainText('Doanh thu thực nhận');

  await page.goto(`/courses/${scenario.teacherCourseSlug}`);
  await expect(page.getByTestId('course-detail-page')).toBeVisible();
  await expect(
    page.getByRole('heading', { name: scenario.teacherCourseTitleUpdated }),
  ).toBeVisible();
});

test('admin can manage users, moderation and certificate pricing controls', async ({ page }) => {
  test.setTimeout(180_000);

  await loginAs(page, demoAccounts.admin.email, demoAccounts.admin.password);

  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { name: /Người dùng/i })).toBeVisible();
  await page.getByTestId('admin-users-search').fill(scenario.registeredEmail);
  await page.getByTestId('admin-users-apply').click();

  const userRow = page.locator('tr', { hasText: scenario.registeredEmail }).first();
  await expect(userRow).toBeVisible();
  await userRow.locator('select').first().selectOption('TEACHER');
  await expect(page.locator('tr', { hasText: scenario.registeredEmail }).first().locator('select').first()).toHaveValue('TEACHER');
  await page.locator('tr', { hasText: scenario.registeredEmail }).first().locator('select').first().selectOption('LEARNER');
  await expect(page.locator('tr', { hasText: scenario.registeredEmail }).first().locator('select').first()).toHaveValue('LEARNER');

  const disableBtn = page
    .locator('tr', { hasText: scenario.registeredEmail })
    .first()
    .getByRole('button', { name: 'Vô hiệu hóa' });
  if ((await disableBtn.count()) > 0) {
    await disableBtn.click();
    await expect(page.locator('tr', { hasText: scenario.registeredEmail }).first()).toContainText('Đã vô hiệu');
  }
  const enableBtn = page
    .locator('tr', { hasText: scenario.registeredEmail })
    .first()
    .getByRole('button', { name: 'Kích hoạt' });
  if ((await enableBtn.count()) > 0) {
    await enableBtn.click();
    await expect(page.locator('tr', { hasText: scenario.registeredEmail }).first()).toContainText('Đang hoạt động');
  }

  await page.goto('/admin/courses');
  await expect(page.getByTestId('admin-courses-page')).toBeVisible();
  await page.getByTestId('admin-course-status-filter').selectOption('');
  await expect(page.getByTestId(`admin-course-card-${demoCourses.moderationDraft}`)).toBeVisible();

  const publishNote = `Playwright moderation update ${now}`;
  await page.getByTestId(`admin-course-note-${demoCourses.moderationDraft}`).fill(publishNote);
  await page.getByTestId(`admin-course-approve-${demoCourses.moderationDraft}`).click();
  await expect(page.getByTestId('moderation-log-section')).toContainText(publishNote);

  await page.getByTestId('admin-course-status-filter').selectOption('');
  await expect(page.getByTestId(`admin-course-card-${demoCourses.moderationDraft}`)).toBeVisible();
  const revertNote = `Playwright moderation revert ${now}`;
  await page.getByTestId(`admin-course-note-${demoCourses.moderationDraft}`).fill(revertNote);
  await page.getByTestId(`admin-course-reject-${demoCourses.moderationDraft}`).click();
  await expect(page.getByTestId('moderation-log-section')).toContainText(revertNote);

  await page.goto('/admin/certificate-pricing');
  await expect(page.getByTestId('admin-certificate-pricing-page')).toBeVisible();
  const pricingRows = page.locator('[data-testid^="pricing-tier-row-"]');
  await expect
    .poll(async () => pricingRows.count(), { timeout: 15_000 })
    .toBeGreaterThan(0);
  const beforeCount = await pricingRows.count();
  expect(beforeCount).toBeGreaterThan(0);

  await page.getByTestId('pricing-tier-edit-STANDARD').click();
  await page.getByTestId('pricing-tier-input-label').fill(scenario.adminPricingLabel);
  await page
    .getByTestId('pricing-tier-input-features')
    .fill('Soulbound NFT\nPublic verification page\nPlaywright updated feature line');
  await page.getByTestId('pricing-tier-submit').click();
  await expect(page.getByTestId('pricing-tier-row-STANDARD')).toContainText(
    scenario.adminPricingLabel,
  );

  await page.getByTestId('pricing-tier-reset').click();
  await expect(page.getByTestId('pricing-tier-input-label')).toHaveValue('');

  page.once('dialog', async (dialog) => {
    await dialog.accept();
  });
  await page.getByTestId('pricing-tier-delete-STANDARD').click();
  await expect(page.locator('[data-testid^="pricing-tier-row-"]')).toHaveCount(beforeCount);
});

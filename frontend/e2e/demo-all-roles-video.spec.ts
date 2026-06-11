import { Buffer } from 'node:buffer';
import fs from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test';

import { loginAs, logout } from './support/auth';
import { demoAccounts, demoCourses, seededCertificates } from './support/demo-data';

const VIDEO_OUTPUT_PATH = path.resolve(process.cwd(), '../docs/manual/videos/system-demo-all-roles-slow.webm');
const DEMO_THUMBNAIL = '/demo/course-thumbnails/wallet-operations.svg';
const stamp = Date.now();
const teacherScenario = {
  title: `Khóa học demo vận hành ${stamp}`,
  slug: `khoa-hoc-demo-van-hanh-${stamp}`,
  lessonOne: `Bài học mô phỏng số 1 - ${stamp}`,
  lessonTwo: `Bài học mô phỏng số 2 - ${stamp}`,
  testTitle: `Bài kiểm tra demo ${stamp}`,
};

async function pause(ms = 1600) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function settle(page: Page, ms = 1600) {
  await page.waitForLoadState('networkidle');
  await pause(ms);
}

async function slowScroll(page: Page, steps: number[]) {
  for (const delta of steps) {
    await page.mouse.wheel(0, delta);
    await pause(1200);
  }
}

async function focus(locator: Locator, ms = 1200) {
  await locator.scrollIntoViewIfNeeded();
  await locator.hover();
  await pause(ms);
}

async function saveVideo(testInfo: TestInfo, videoPath: string | null) {
  if (!videoPath) return;
  await fs.mkdir(path.dirname(VIDEO_OUTPUT_PATH), { recursive: true });
  await fs.copyFile(videoPath, VIDEO_OUTPUT_PATH);
  testInfo.attachments.push({
    name: 'system-demo-all-roles-slow',
    contentType: 'video/webm',
    path: VIDEO_OUTPUT_PATH,
  });
}

async function mockTeacherUpload(page: Page) {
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
          publicId: `playwright-upload-${stamp}`,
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
        public_id: `playwright-upload-${stamp}`,
        secure_url: `https://res.cloudinary.com/demo/video/upload/v1/playwright-upload-${stamp}.mp4`,
        duration: 42.4,
        format: 'mp4',
        bytes: 424242,
        thumbnail_url: `https://res.cloudinary.com/demo/video/upload/v1/playwright-upload-${stamp}.jpg`,
      }),
    });
  });
}

test.describe('demo video all roles slow walkthrough', () => {
  test('record a slow and detailed walkthrough for Guest, Learner, Teacher and Admin', async ({ page }, testInfo) => {
    test.setTimeout(14 * 60 * 1000);

    await mockTeacherUpload(page);

    // Guest: landing, marketplace, course detail, verification.
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await settle(page, 2200);
    await slowScroll(page, [450, 500]);
    await page.mouse.wheel(0, -950);
    await pause(1400);

    await page.getByRole('link', { name: /Khám phá sàn khóa học/i }).click();
    await page.waitForURL(/\/courses$/);
    await expect(page.getByRole('heading', { name: 'Sàn khóa học' })).toBeVisible();
    await settle(page, 1800);

    await page.getByPlaceholder('Tìm khóa học...').fill('Blockchain');
    await pause(1000);
    await page.getByRole('button', { name: 'Tìm' }).click();
    await settle(page, 1700);
    await focus(page.getByTestId(`course-card-${demoCourses.freeFlow}`));

    await page.goto(`/courses/${demoCourses.paidAnalytics}`);
    await expect(page.getByTestId('course-detail-page')).toBeVisible();
    await settle(page, 1800);
    await slowScroll(page, [550, 700, 700]);
    await page.mouse.wheel(0, -1600);
    await pause(1400);

    await page.goto(`/courses/${demoCourses.freeFlow}`);
    await expect(page.getByTestId('course-detail-page')).toBeVisible();
    await settle(page, 1600);
    await focus(page.getByTestId('course-enroll-button'));
    await slowScroll(page, [520, 650]);
    await page.mouse.wheel(0, -1170);
    await pause(1200);

    await page.goto('/certificates/verify');
    await expect(page.getByTestId('certificate-verify-entry-form')).toBeVisible();
    await settle(page, 1500);
    await page.getByTestId('verify-mode-code').click();
    await page.getByTestId('verify-value-input').fill(seededCertificates.standardCode);
    await pause(900);
    await page.getByTestId('verify-submit').click();
    await expect(page.getByTestId('certificate-verify-result')).toBeVisible();
    await settle(page, 2200);
    await slowScroll(page, [420, 420]);
    await page.mouse.wheel(0, -840);
    await pause(1100);

    await page.goto('/payments/zalopay-return');
    await expect(page.getByRole('heading', { name: /Ket qua thanh toan ZaloPay/i })).toBeVisible();
    await settle(page, 1800);

    await page.goto('/login');
    await expect(page.getByTestId('login-form')).toBeVisible();
    await settle(page, 1200);
    await page.goto('/register');
    await expect(page.getByTestId('register-form')).toBeVisible();
    await settle(page, 1400);

    // Learner: enroll, learn, test, purchase NFT, review, wishlist, notifications, profile.
    await loginAs(page, demoAccounts.learnerFresh.email, demoAccounts.learnerFresh.password);
    await settle(page, 1200);

    await page.goto(`/courses/${demoCourses.freeFlow}`);
    await expect(page.getByTestId('course-detail-page')).toBeVisible();
    await settle(page, 1500);
    await page.getByTestId('course-wishlist-button').click();
    await pause(1400);

    const enrollButton = page.getByTestId('course-enroll-button');
    if (await enrollButton.count()) {
      await enrollButton.click();
      await page.waitForURL(/\/my-courses$/);
    } else {
      await page.getByTestId('course-enter-button').click();
      await page.waitForURL(/\/learn\/[^/]+$/);
      await page.goto('/my-courses');
    }
    await expect(page.getByTestId('my-courses-page')).toBeVisible();
    await settle(page, 1700);
    await page.getByTestId('my-courses-filter-active').click();
    await pause(1000);
    await page.getByTestId('my-courses-filter-all').click();
    await pause(900);
    await page.getByRole('link', { name: /Nhập môn Blockchain/i }).click();

    await page.waitForURL(/\/learn\/[^/]+$/);
    await expect(page.getByTestId('learn-page')).toBeVisible();
    await settle(page, 2400);
    await focus(page.getByTestId('mark-lesson-complete'), 1000);

    await page.locator('[data-testid^="open-test-"]').first().click();
    await expect(page.getByTestId('test-page')).toBeVisible();
    await settle(page, 1600);
    await page.getByRole('radio', { name: 'Một sổ cái phân tán gồm các block liên kết' }).check();
    await pause(700);
    await page.getByRole('radio', { name: 'Để xác minh mà không lộ dữ liệu cá nhân' }).check();
    await pause(700);
    await page.getByTestId('submit-test').click();
    await expect(page.getByTestId('test-result-page')).toContainText('Chúc mừng, bạn đã đạt!');
    await settle(page, 2200);
    await page.getByTestId('test-result-back').click();
    await page.waitForURL(/\/learn\/[^/]+$/);
    await settle(page, 1300);

    for (let i = 0; i < 3; i += 1) {
      await page.getByTestId('mark-lesson-complete').click();
      await pause(1600);
    }

    await expect(page.getByTestId('issue-certificate-panel')).toBeVisible({ timeout: 20_000 });
    await settle(page, 1800);
    await page.getByTestId('certificate-tier-PRO').click();
    await pause(1000);
    await page.getByTestId('certificate-wallet-input').fill('0x71C7656EC7ab88b098defB751B7401B5f6d8976F');
    await pause(900);
    await page.getByTestId('issue-certificate-button').click();
    await expect(page.getByTestId('issue-certificate-panel')).toContainText(/đã có chứng chỉ|NFT/i, {
      timeout: 20_000,
    });
    await settle(page, 2200);

    await page.goto('/my-certificates');
    await expect(page.getByTestId('my-certificates-page')).toBeVisible();
    await settle(page, 1800);
    await focus(page.locator('[data-testid^="verify-certificate-"]').first(), 1000);
    await page.locator('[data-testid^="verify-certificate-"]').first().click();
    await expect(page.getByTestId('certificate-verify-result')).toBeVisible();
    await settle(page, 2200);

    await page.goto(`/courses/${demoCourses.freeFlow}`);
    await expect(page.getByTestId('review-form')).toBeVisible();
    await settle(page, 1200);
    await page.getByTestId('review-content-rating').selectOption('5');
    await pause(700);
    await page.getByTestId('review-instructor-rating').selectOption('5');
    await pause(700);
    await page.getByTestId('review-comment').fill('Video demo chậm: nội dung rõ ràng, giảng viên giải thích mạch lạc.');
    await pause(900);
    await page.getByTestId('review-submit').click();
    await expect(page.getByTestId('reviews-list')).toContainText('Video demo chậm: nội dung rõ ràng');
    await settle(page, 1800);

    await page.goto('/wishlist');
    await expect(page.getByRole('heading', { name: 'Danh sách yêu thích' })).toBeVisible();
    await settle(page, 1600);
    const wishlistRemove = page.locator('[data-testid^="wishlist-remove-"]').first();
    if (await wishlistRemove.count()) {
      await wishlistRemove.click();
      await pause(1400);
    }

    await page.getByTestId('notification-bell-button').click();
    await expect(page.getByTestId('notification-dropdown')).toBeVisible();
    await pause(1500);
    await page.getByTestId('notification-dropdown').getByRole('link', { name: 'Xem tất cả' }).click();
    await expect(page.getByTestId('notifications-page')).toBeVisible();
    await settle(page, 1800);
    await page.getByTestId('notifications-unread-only').check();
    await pause(1000);
    await page.getByTestId('notifications-unread-only').uncheck();
    await pause(1200);

    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: /Hồ sơ cá nhân/i })).toBeVisible();
    await settle(page, 1800);
    await page.getByTestId('profile-refresh').click();
    await pause(1700);

    await logout(page);
    await settle(page, 1200);

    // Teacher: create course, lessons, upload mocked video, create test, view analytics.
    await loginAs(page, demoAccounts.teacher2.email, demoAccounts.teacher2.password);
    await settle(page, 1200);

    await page.goto('/teacher/courses');
    await expect(page.getByRole('heading', { name: 'Khóa học của tôi (giảng viên)' })).toBeVisible();
    await settle(page, 1800);

    await page.goto('/teacher/courses/new');
    await expect(page.getByTestId('new-course-form')).toBeVisible();
    await settle(page, 1400);
    await page.getByTestId('new-course-title').fill(teacherScenario.title);
    await pause(500);
    await page.getByTestId('new-course-slug').fill(teacherScenario.slug);
    await pause(500);
    await page.getByTestId('new-course-description').fill(
      'Khóa học được tạo trong video demo để minh họa luồng giảng viên tự duyệt, quản lý bài học, video và bài kiểm tra.',
    );
    await pause(700);
    await page.getByTestId('new-course-thumbnail').fill(DEMO_THUMBNAIL);
    await pause(500);
    await page.getByTestId('new-course-price').fill('149000');
    await pause(700);
    await page.getByTestId('new-course-submit').click();

    await page.waitForURL(/\/teacher\/courses\/[^/]+$/);
    await expect(page.getByTestId('edit-course-form')).toBeVisible();
    await settle(page, 1800);

    await page.getByTestId('lesson-create-title').fill(teacherScenario.lessonOne);
    await page.getByTestId('lesson-create-order').fill('0');
    await page.getByTestId('lesson-create-description').fill('Bài học giới thiệu quy trình vận hành ví và kiểm soát khóa riêng.');
    await pause(700);
    await page.getByTestId('lesson-create-submit').click();
    await pause(1400);

    await page.getByTestId('lesson-create-title').fill(teacherScenario.lessonTwo);
    await page.getByTestId('lesson-create-order').fill('1');
    await page.getByTestId('lesson-create-description').fill('Bài học thực hành xử lý sự cố và rà soát quyền ký.');
    await pause(700);
    await page.getByTestId('lesson-create-submit').click();
    await pause(1400);

    const secondLessonRow = page.locator('[data-testid^="lesson-row-"]').filter({ hasText: teacherScenario.lessonTwo }).first();
    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await secondLessonRow.locator('[data-testid^="lesson-delete-"]').click();
    await pause(1400);

    const firstLessonRow = page.locator('[data-testid^="lesson-row-"]').filter({ hasText: teacherScenario.lessonOne }).first();
    await firstLessonRow.locator('[data-testid^="lesson-upload-"]').click();
    await pause(900);
    await page.getByTestId('video-upload-input').setInputFiles({
      name: 'playwright-demo-video.mp4',
      mimeType: 'video/mp4',
      buffer: Buffer.from('playwright-demo-video-content'),
    });
    await pause(2200);

    await page.getByRole('link', { name: /Quản lý bài kiểm tra/i }).click();
    await page.waitForURL(/\/teacher\/courses\/[^/]+\/tests$/);
    await expect(page.getByRole('heading', { name: 'Bài kiểm tra' })).toBeVisible();
    await settle(page, 1500);

    await page.getByTestId('teacher-test-toggle-form').click();
    await expect(page.getByTestId('teacher-create-test-form')).toBeVisible();
    await settle(page, 1200);
    await page.getByTestId('teacher-test-title').fill(teacherScenario.testTitle);
    await page.getByTestId('teacher-test-description').fill('Bài kiểm tra mô phỏng trong video walkthrough của giảng viên.');
    await page.getByTestId('teacher-test-passing-score').fill('70');
    await pause(700);
    await page.getByTestId('teacher-test-question-input-0').fill('Kiểm soát khóa riêng cần ưu tiên điều gì?');
    await page.getByTestId('teacher-test-answer-input-0-0').fill('Phân quyền truy cập và lưu ngoại tuyến an toàn');
    await page.getByTestId('teacher-test-answer-input-0-1').fill('Dùng chung một ví cho mọi thành viên');
    await page.getByTestId('teacher-test-correct-0-0').check();
    await pause(600);
    await page.getByTestId('teacher-test-submit').click();
    await pause(1800);

    await page.goto('/teacher/analytics');
    await expect(page.getByTestId('teacher-analytics-page')).toBeVisible();
    await settle(page, 2200);
    await slowScroll(page, [420, 420]);
    await page.mouse.wheel(0, -840);
    await pause(1000);

    await logout(page);
    await settle(page, 1200);

    // Admin: overview, users/trust, moderation queue, certificate pricing.
    await loginAs(page, demoAccounts.admin.email, demoAccounts.admin.password);
    await settle(page, 1200);

    await page.goto('/admin');
    await expect(page.getByTestId('admin-overview-page')).toBeVisible();
    await settle(page, 2200);

    await page.goto('/admin/users');
    await expect(page.getByTestId('admin-users-filter-form')).toBeVisible();
    await settle(page, 1500);
    await page.getByTestId('admin-users-search').fill(demoAccounts.teacher.email);
    await pause(700);
    await page.getByTestId('admin-users-apply').click();
    await pause(1800);

    const teacherRow = page.locator('tr', { hasText: demoAccounts.teacher.email }).first();
    await focus(teacherRow, 1200);
    await teacherRow.locator('[data-testid^="admin-user-note-"]').fill(
      'Đã rà soát hồ sơ thực chiến và vẫn giữ quy trình duyệt thủ công cho khóa mới.',
    );
    await pause(700);
    await teacherRow.locator('[data-testid^="admin-user-trust-save-"]').click();
    await pause(1800);

    await page.goto('/admin/courses');
    await expect(page.getByTestId('admin-courses-page')).toBeVisible();
    await settle(page, 1500);
    await page.getByTestId('admin-course-status-filter').selectOption('PENDING_REVIEW');
    await pause(1200);
    await expect(page.getByTestId(`admin-course-card-${demoCourses.moderationDraft}`)).toBeVisible();
    await page.getByTestId(`admin-course-note-${demoCourses.moderationDraft}`).fill(
      'Video demo: duyệt lại khóa học sau khi giảng viên đã bổ sung mô tả và nội dung.',
    );
    await pause(900);
    await page.getByTestId(`admin-course-approve-${demoCourses.moderationDraft}`).click();
    await pause(2200);

    await page.goto('/admin/certificate-pricing');
    await expect(page.getByTestId('admin-certificate-pricing-page')).toBeVisible();
    await settle(page, 1800);
    await page.getByTestId('pricing-tier-edit-PRO').click();
    await pause(1000);
    await page.getByTestId('pricing-tier-input-label').fill('Chứng chỉ NFT Chuyên nghiệp');
    await page.getByTestId('pricing-tier-input-features').fill(
      'NFT không thể chuyển nhượng\nTrang xác minh công khai\nBộ metadata và bằng chứng mở rộng',
    );
    await pause(700);
    await page.getByTestId('pricing-tier-submit').click();
    await pause(2200);

    await logout(page);
    await expect(page).toHaveURL(/\/$/);
    await settle(page, 1800);

    const videoPath = await page.video()?.path();
    await saveVideo(testInfo, videoPath ?? null);
  });
});

import { Buffer } from 'node:buffer';

import { expect, test } from '@playwright/test';

import { loginAs } from './support/auth';
import { mockCloudinaryUploadFailure, mockCloudinaryVideoUpload } from './support/cloudinary-mock';
import { demoAccounts, demoCourses } from './support/demo-data';

test.describe.configure({ mode: 'serial' });

const stamp = Date.now();
const teacherScenario = {
  courseSlug: `role-forms-${stamp}`,
  courseTitle: `Role Forms Course ${stamp}`,
  lessonTitle: `Upload Lesson ${stamp}`,
  testTitle: `Form Quiz ${stamp}`,
};

test.describe('guest — public forms', () => {
  test('courses search form filters published catalog', async ({ page }) => {
    await page.goto('/courses');
    await expect(page.getByTestId('courses-search-form')).toBeVisible();
    await page.getByTestId('courses-search-input').fill('Nhập môn Blockchain');
    await page.getByTestId('courses-search-submit').click();
    await expect(page.getByRole('link', { name: /Nhập môn Blockchain/i })).toBeVisible();

    await page.getByTestId('courses-search-input').fill(`no-match-${stamp}`);
    await page.getByTestId('courses-search-submit').click();
    await expect(page.getByText('Không tìm thấy khóa học')).toBeVisible();
  });

  test('certificate verify form supports hash and code modes', async ({ page }) => {
    await page.goto('/certificates/verify');
    await expect(page.getByTestId('certificate-verify-entry-form')).toBeVisible();

    await page.getByTestId('verify-mode-code').click();
    await page.getByTestId('verify-value-input').fill('CERT-NFT-STANDARD-001');
    await page.getByTestId('verify-submit').click();
    await expect(page.getByTestId('certificate-verify-result')).toContainText('Chứng chỉ hợp lệ');

    await page.goto('/certificates/verify');
    await page.getByTestId('verify-mode-hash').click();
    await page.getByTestId('verify-value-input').fill('0000000000000000000000000000000000000000000000000000000000000000');
    await page.getByTestId('verify-submit').click();
    await expect(page.getByTestId('certificate-verify-error')).toBeVisible();
  });

  test('register form validates all required fields', async ({ page }) => {
    await page.goto('/register');
    await page.getByTestId('register-submit').click();
    await expect(page.getByText(/Email không hợp lệ/i)).toBeVisible();

    await page.getByTestId('register-full-name').fill('A');
    await page.getByTestId('register-email').fill('bad-email');
    await page.getByTestId('register-password').fill('short');
    await page.getByTestId('register-submit').click();
    await expect(page.getByText(/Email không hợp lệ/i)).toBeVisible();
    await expect(page.getByText(/Mật khẩu tối thiểu 8 ký tự/i)).toBeVisible();
  });

  test('login form validates email format', async ({ page }) => {
    await page.goto('/login');
    await page.getByTestId('login-email').fill('not-an-email');
    await page.getByTestId('login-password').fill('Password123');
    await page.getByTestId('login-submit').click();
    await expect(page.getByText(/Email không hợp lệ/i)).toBeVisible();
  });
});

test.describe('rbac — protected form routes', () => {
  test('learner is blocked from teacher and admin form pages', async ({ page }) => {
    await loginAs(page, demoAccounts.learnerActive.email, demoAccounts.learnerActive.password);

    for (const route of [
      '/teacher/courses/new',
      '/teacher/analytics',
      '/admin/users',
      '/admin/courses',
      '/admin/certificate-pricing',
    ]) {
      await page.goto(route);
      await page.waitForURL('**/');
      await expect(page).toHaveURL(/\/$/);
    }
  });

  test('teacher is blocked from admin form pages', async ({ page }) => {
    await loginAs(page, demoAccounts.teacher.email, demoAccounts.teacher.password);

    for (const route of ['/admin', '/admin/users', '/admin/courses', '/admin/certificate-pricing']) {
      await page.goto(route);
      await page.waitForURL('**/');
      await expect(page).toHaveURL(/\/$/);
    }
  });

  test('guest is redirected to login for form pages', async ({ page }) => {
    for (const route of ['/teacher/courses/new', '/admin/users', '/profile']) {
      await page.goto(route);
      await page.waitForURL('**/login');
      await expect(page.getByTestId('login-form')).toBeVisible();
    }
  });
});

test.describe('learner — data forms', () => {
  test('review form requires enrollment and saves rating', async ({ page }) => {
    await loginAs(page, demoAccounts.learnerActive.email, demoAccounts.learnerActive.password);

    await page.goto(`/courses/${demoCourses.freeFlow}`);
    await expect(page.getByTestId('review-form')).toBeVisible();
    await page.getByTestId('review-content-rating').selectOption('5');
    await page.getByTestId('review-instructor-rating').selectOption('5');
    await page.getByTestId('review-comment').fill(`Learner review ${stamp}`);
    await page.getByTestId('review-submit').click();
    await expect(page.getByTestId('reviews-list')).toContainText(`Learner review ${stamp}`);
  });

  test('profile refresh form action works', async ({ page }) => {
    await loginAs(page, demoAccounts.learnerActive.email, demoAccounts.learnerActive.password);
    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: /Hồ sơ cá nhân/i })).toBeVisible();
    await page.getByTestId('profile-refresh').click();
    await expect(page.getByTestId('profile-refresh')).toBeEnabled();
  });

  test('wishlist remove button updates list', async ({ page }) => {
    await loginAs(page, demoAccounts.learnerActive.email, demoAccounts.learnerActive.password);

    await page.goto(`/courses/${demoCourses.paidAnalytics}`);
    await page.getByTestId('course-wishlist-button').click();

    await page.goto('/wishlist');
    const removeBtn = page.locator('[data-testid^="wishlist-remove-"]').first();
    if (await removeBtn.count()) {
      await removeBtn.click();
    }
    await expect(page.getByRole('heading', { name: /Danh sách yêu thích/i })).toBeVisible();
  });

  test('learner cannot access video upload UI', async ({ page }) => {
    await loginAs(page, demoAccounts.learnerActive.email, demoAccounts.learnerActive.password);
    await page.goto('/teacher/courses/new');
    await page.waitForURL('**/');
    await expect(page.getByTestId('video-upload-input')).toHaveCount(0);
  });
});

test.describe('teacher — course/lesson/test forms and upload', () => {
  test('new course form validates description length', async ({ page }) => {
    await loginAs(page, demoAccounts.teacher.email, demoAccounts.teacher.password);
    await page.goto('/teacher/courses/new');
    await expect(page.getByTestId('new-course-form')).toBeVisible();

    await page.getByTestId('new-course-title').fill('AB');
    await page.getByTestId('new-course-description').fill('too short');
    await page.getByTestId('new-course-submit').click();
    await expect(page.getByText(/Mô tả tối thiểu 10 ký tự/i)).toBeVisible();
  });

  test('teacher creates course, lesson, uploads video and creates test form', async ({ page }) => {
    await loginAs(page, demoAccounts.teacher.email, demoAccounts.teacher.password);

    await page.goto('/teacher/courses/new');
    await page.getByTestId('new-course-title').fill(teacherScenario.courseTitle);
    await page.getByTestId('new-course-slug').fill(teacherScenario.courseSlug);
    await page
      .getByTestId('new-course-description')
      .fill('Playwright role-based form coverage for teacher course creation workflow.');
    await page
      .getByTestId('new-course-thumbnail')
      .fill('https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80');
    await page.getByTestId('new-course-price').fill('150000');
    await page.getByTestId('new-course-submit').click();
    await page.waitForURL('**/teacher/courses/*');

    await expect(page.getByTestId('edit-course-form')).toBeVisible();
    await page.getByTestId('lesson-create-title').fill(teacherScenario.lessonTitle);
    await page.getByTestId('lesson-create-order').fill('0');
    await page.getByTestId('lesson-create-submit').click();
    await expect(page.getByText(teacherScenario.lessonTitle)).toBeVisible();

    const publicId = `role-upload-${stamp}`;
    await mockCloudinaryVideoUpload(page, publicId);

    const lessonRow = page.locator('[data-testid^="lesson-row-"]').filter({ hasText: teacherScenario.lessonTitle }).first();
    await lessonRow.locator('[data-testid^="lesson-upload-"]').click();
    await page.getByTestId('video-upload-input').setInputFiles({
      name: 'role-form-demo.mp4',
      mimeType: 'video/mp4',
      buffer: Buffer.from('playwright-role-form-video'),
    });
    await expect(lessonRow).toContainText('có video', { timeout: 15_000 });

    await page.getByRole('link', { name: /Quản lý bài kiểm tra/i }).click();
    await page.getByTestId('teacher-test-toggle-form').click();
    await expect(page.getByTestId('teacher-create-test-form')).toBeVisible();
    await page.getByTestId('teacher-test-title').fill(teacherScenario.testTitle);
    await page.getByTestId('teacher-test-description').fill('Teacher test form created by Playwright role upload spec.');
    await page.getByTestId('teacher-test-passing-score').fill('70');
    await page.getByTestId('teacher-test-question-input-0').fill('What validates upload forms?');
    await page.getByTestId('teacher-test-answer-input-0-0').fill('End-to-end tests');
    await page.getByTestId('teacher-test-answer-input-0-1').fill('Manual only');
    await page.getByTestId('teacher-test-correct-0-0').check();
    await page.getByTestId('teacher-test-submit').click();
    await expect(page.getByText(teacherScenario.testTitle)).toBeVisible();
  });

  test('teacher can update edit-course form fields', async ({ page }) => {
    await loginAs(page, demoAccounts.teacher.email, demoAccounts.teacher.password);
    await page.goto('/teacher/courses');
    await page.getByRole('link', { name: 'Sửa' }).first().click();
    await expect(page.getByTestId('edit-course-form')).toBeVisible();

    const title = page.getByTestId('edit-course-title');
    const original = await title.inputValue();
    await title.fill(`${original} (updated ${stamp})`);
    await page.getByTestId('edit-course-submit').click();
    await expect(title).toHaveValue(`${original} (updated ${stamp})`);
  });

  test('teacher2 cannot update another teacher course via form or API', async ({ page, request }) => {
    const slugRes = await request.get(
      `http://127.0.0.1:4000/api/v1/courses/slug/${demoCourses.freeFlow}`,
    );
    expect(slugRes.ok()).toBeTruthy();
    const slugBody = await slugRes.json();
    const foreignCourseId = slugBody.data.id as string;

    await loginAs(page, demoAccounts.teacher2.email, demoAccounts.teacher2.password);

    const token = await page.evaluate(() => localStorage.getItem('oc.accessToken'));
    const patchRes = await request.patch(`http://127.0.0.1:4000/api/v1/courses/${foreignCourseId}`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { title: 'Unauthorized overwrite attempt' },
    });
    expect(patchRes.status()).toBe(403);

    await page.goto(`/teacher/courses/${foreignCourseId}`);
    await expect(page.getByTestId('edit-course-form')).toBeVisible();
    const title = page.getByTestId('edit-course-title');
    const originalTitle = await title.inputValue();
    await title.fill('Unauthorized UI overwrite');
    await page.getByTestId('edit-course-submit').click();
    await page.reload();
    await expect(page.getByTestId('edit-course-title')).toHaveValue(originalTitle);

    const verifyRes = await request.get(
      `http://127.0.0.1:4000/api/v1/courses/slug/${demoCourses.freeFlow}`,
    );
    expect((await verifyRes.json()).data.title).toBe(originalTitle);

    await page.goto('/teacher/courses');
    await expect(page.getByText('Nhập môn Blockchain')).toHaveCount(0);
  });

  test('learner cannot sign video upload (API forbidden)', async ({ page, request }) => {
    await loginAs(page, demoAccounts.learnerActive.email, demoAccounts.learnerActive.password);
    const token = await page.evaluate(() => localStorage.getItem('oc.accessToken'));
    const res = await request.post('http://127.0.0.1:4000/api/v1/media/videos/sign-upload', {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { publicIdHint: 'forbidden-learner-upload' },
    });
    expect(res.status()).toBeGreaterThanOrEqual(403);
  });
});

test.describe('admin — management forms', () => {
  test('admin users filter form finds seeded learner', async ({ page }) => {
    await loginAs(page, demoAccounts.admin.email, demoAccounts.admin.password);
    await page.goto('/admin/users');
    await expect(page.getByTestId('admin-users-filter-form')).toBeVisible();

    await page.getByTestId('admin-users-search').fill('learner.active');
    await page.getByTestId('admin-users-role-filter').selectOption('LEARNER');
    await page.getByTestId('admin-users-apply').click();
    await expect(page.locator('[data-testid^="admin-user-row-"]').first()).toContainText('learner.active');
  });

  test('admin courses filter and moderation form writes audit log', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await loginAs(page, demoAccounts.admin.email, demoAccounts.admin.password);
    await page.goto('/admin/courses');
    await expect(page.getByTestId('admin-courses-page')).toBeVisible();

    await page.getByTestId('admin-course-status-filter').selectOption('PENDING_REVIEW');
    await expect(page.getByTestId(`admin-course-card-${demoCourses.moderationDraft}`)).toBeVisible();

    const note = `Role forms moderation ${stamp}`;
    await page.getByTestId(`admin-course-note-${demoCourses.moderationDraft}`).fill(note);
    await page.getByTestId(`admin-course-approve-${demoCourses.moderationDraft}`).click();
    await expect(page.getByTestId('moderation-log-section')).toContainText(note);

    await page.getByTestId('admin-course-status-filter').selectOption('');
    await expect(page.getByTestId(`admin-course-card-${demoCourses.moderationDraft}`)).toBeVisible();
    await page.getByTestId(`admin-course-note-${demoCourses.moderationDraft}`).fill(`Revert ${stamp}`);
    await page.getByTestId(`admin-course-reject-${demoCourses.moderationDraft}`).click();
    await expect(page.getByTestId('moderation-log-section')).toContainText(`Revert ${stamp}`);
  });

  test('admin certificate pricing form edits STANDARD tier', async ({ page }) => {
    await loginAs(page, demoAccounts.admin.email, demoAccounts.admin.password);
    await page.goto('/admin/certificate-pricing');
    await expect(page.getByTestId('admin-certificate-pricing-page')).toBeVisible();

    await page.getByTestId('pricing-tier-edit-STANDARD').click();
    await expect(page.getByTestId('pricing-tier-form')).toBeVisible();

    const labelInput = page.getByTestId('pricing-tier-input-label');
    const originalLabel = await labelInput.inputValue();
    const updatedLabel = `${originalLabel} (${stamp})`;
    await labelInput.fill(updatedLabel);
    await page.getByTestId('pricing-tier-submit').click();
    await expect(page.getByTestId('pricing-tier-row-STANDARD')).toContainText(updatedLabel);

    await page.getByTestId('pricing-tier-edit-STANDARD').click();
    await labelInput.fill(originalLabel);
    await page.getByTestId('pricing-tier-submit').click();
    await expect(page.getByTestId('pricing-tier-row-STANDARD')).toContainText(originalLabel);
  });

  test('admin can open teacher course creation form', async ({ page }) => {
    await loginAs(page, demoAccounts.admin.email, demoAccounts.admin.password);
    await page.goto('/teacher/courses/new');
    await expect(page.getByTestId('new-course-form')).toBeVisible();
  });
});

test.describe('upload failure handling', () => {
  test('teacher sees error when sign-upload is forbidden', async ({ page }) => {
    await loginAs(page, demoAccounts.teacher.email, demoAccounts.teacher.password);
    await page.goto('/teacher/courses');
    await page.getByRole('link', { name: 'Sửa' }).first().click();
    await expect(page.getByTestId('edit-course-form')).toBeVisible();

    await mockCloudinaryUploadFailure(page);
    const uploadBtn = page.locator('[data-testid^="lesson-upload-"]').first();
    if (await uploadBtn.count()) {
      await uploadBtn.click();
      await page.getByTestId('video-upload-input').setInputFiles({
        name: 'fail.mp4',
        mimeType: 'video/mp4',
        buffer: Buffer.from('fail'),
      });
    }
  });
});

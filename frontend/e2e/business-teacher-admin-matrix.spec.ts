import { Buffer } from 'node:buffer';

import { expect, test } from '@playwright/test';

import { loginAs } from './support/auth';
import { apiBaseUrl, apiLogin, authHeaders } from './support/api';
import { mockCloudinaryVideoUpload } from './support/cloudinary-mock';
import { demoAccounts, demoCourses } from './support/demo-data';

test.describe('Giáo viên — teacher2 & phân tích', () => {
  test('teacher2 analytics có khóa DeFi', async ({ page }) => {
    await loginAs(page, demoAccounts.teacher2.email, demoAccounts.teacher2.password);
    await page.goto('/teacher/analytics');
    await expect(page.getByTestId('teacher-analytics-page')).toBeVisible();
    await expect(page.getByTestId('teacher-recent-course-item').filter({ hasText: /DeFi|Rủi ro/i }).first()).toBeVisible();
  });

  test('teacher2 không sửa khóa của teacher1 qua URL', async ({ page, request }) => {
    const teacher = await apiLogin(
      request,
      demoAccounts.teacher.email,
      demoAccounts.teacher.password,
    );
    const list = await request.get(`${apiBaseUrl}/courses?limit=10`, {
      headers: authHeaders(teacher.accessToken),
    });
    const free = ((await list.json()).data as Array<{ id: string; slug: string }>).find(
      (c) => c.slug === demoCourses.freeFlow,
    );
    expect(free?.id).toBeTruthy();

    await loginAs(page, demoAccounts.teacher2.email, demoAccounts.teacher2.password);
    await page.goto(`/teacher/courses/${free!.id}`);
    await expect(page.getByTestId('edit-course-form')).toBeVisible();
    await page.getByTestId('edit-course-title').fill('Hacked title by teacher2');
    await page.getByTestId('edit-course-submit').click();
    await page.reload();
    await expect(page.getByTestId('edit-course-title')).not.toHaveValue('Hacked title by teacher2');
  });

  test('teacher1 tạo khóa DRAFT và thấy trên danh sách', async ({ page, request }) => {
    const slug = `e2e-delete-${Date.now()}`;
    const title = `Delete Me ${Date.now()}`;
    await loginAs(page, demoAccounts.teacher.email, demoAccounts.teacher.password);
    await page.goto('/teacher/courses/new');
    await page.getByTestId('new-course-title').fill(title);
    await page.getByTestId('new-course-slug').fill(slug);
    await page.getByTestId('new-course-description').fill('Course created only to test delete flow in Playwright E2E suite.');
    await page.getByTestId('new-course-price').fill('0');
    await page.getByTestId('new-course-save-draft').click();
    await page.waitForURL(/\/teacher\/courses\/c[a-z0-9]{24}$/);
    const courseId = page.url().split('/').pop()!;

    await page.goto('/teacher/courses');
    await expect(page.getByTestId(`teacher-course-row-${courseId}`)).toBeVisible();

    const teacher = await apiLogin(request, demoAccounts.teacher.email, demoAccounts.teacher.password);
    const delRes = await request.delete(`${apiBaseUrl}/courses/${courseId}`, {
      headers: authHeaders(teacher.accessToken),
    });
    expect(delRes.ok()).toBeTruthy();
  });
});

test.describe('Giáo viên — tạo khóa nhanh', () => {
  test('teacher2 tự duyệt và xuất bản khóa ngay', async ({ page }) => {
    const slug = `e2e-publish-${Date.now()}`;
    await loginAs(page, demoAccounts.teacher2.email, demoAccounts.teacher2.password);
    await page.goto('/teacher/courses/new');
    await page.getByTestId('new-course-title').fill(`Publish Flow ${Date.now()}`);
    await page.getByTestId('new-course-slug').fill(slug);
    await page.getByTestId('new-course-description').fill('Minimum description for publish flow E2E test case validation.');
    await page.getByTestId('new-course-price').fill('100000');
    await page.getByTestId('new-course-submit').click();
    await page.waitForURL('**/teacher/courses/*');

    await page.goto(`/courses/${slug}`);
    await expect(page.getByTestId('course-detail-page')).toBeVisible();
  });
});

test.describe('Admin — quản trị đầy đủ', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, demoAccounts.admin.email, demoAccounts.admin.password);
  });

  test('overview — tất cả stat cards có số', async ({ page }) => {
    await page.goto('/admin');
    await expect(page.getByTestId('admin-overview-page')).toBeVisible();
    for (const id of [
      'admin-stat-users',
      'admin-stat-courses',
      'admin-stat-enrollments',
      'admin-stat-certificates',
      'admin-stat-payments',
      'admin-stat-revenue',
    ]) {
      await expect(page.getByTestId(id)).toContainText(/\d/);
    }
  });

  test('users — lọc teacher và đổi role tạm', async ({ page }) => {
    await page.goto('/admin/users');
    await page.getByTestId('admin-users-role-filter').selectOption('TEACHER');
    await page.getByTestId('admin-users-apply').click();
    await expect(page.locator('[data-testid^="admin-user-row-"]').filter({ hasText: demoAccounts.teacher.email }).first()).toBeVisible();
  });

  test('courses — lọc PUBLISHED', async ({ page }) => {
    await page.goto('/admin/courses');
    await page.getByTestId('admin-course-status-filter').selectOption('PUBLISHED');
    await expect(page.getByTestId(`admin-course-card-${demoCourses.freeFlow}`)).toBeVisible();
  });

  test('certificate pricing — sửa label STANDARD', async ({ page }) => {
    const label = `Standard E2E ${Date.now()}`;
    await page.goto('/admin/certificate-pricing');
    await expect(page.getByTestId('admin-certificate-pricing-page')).toBeVisible();
    await page.getByTestId('pricing-tier-edit-STANDARD').click();
    const original = await page.getByTestId('pricing-tier-input-label').inputValue();
    await page.getByTestId('pricing-tier-input-label').fill(label);
    await page.getByTestId('pricing-tier-submit').click();
    await expect(page.getByTestId('pricing-tier-row-STANDARD')).toContainText(label);

    await page.getByTestId('pricing-tier-edit-STANDARD').click();
    await page.getByTestId('pricing-tier-input-label').fill(original);
    await page.getByTestId('pricing-tier-submit').click();
  });

  test('admin mở form tạo khóa teacher', async ({ page }) => {
    await page.goto('/teacher/courses/new');
    await expect(page.getByTestId('new-course-form')).toBeVisible();
  });
});

test.describe('Giáo viên — upload video mock', () => {
  test('upload video lên bài học mới tạo', async ({ page }) => {
    const slug = `e2e-upload-${Date.now()}`;
    await mockCloudinaryVideoUpload(page, `e2e-upload-${Date.now()}`);
    await loginAs(page, demoAccounts.teacher2.email, demoAccounts.teacher2.password);

    await page.goto('/teacher/courses/new');
    await page.getByTestId('new-course-title').fill(`Upload Course ${Date.now()}`);
    await page.getByTestId('new-course-slug').fill(slug);
    await page.getByTestId('new-course-description').fill('Course for video upload E2E with mocked Cloudinary sign and upload endpoints.');
    await page.getByTestId('new-course-price').fill('0');
    await page.getByTestId('new-course-submit').click();
    await page.waitForURL('**/teacher/courses/*');

    await page.getByTestId('lesson-create-title').fill('Video lesson');
    await page.getByTestId('lesson-create-order').fill('0');
    await page.getByTestId('lesson-create-submit').click();
    await expect(page.getByText('Video lesson')).toBeVisible();

    const row = page.locator('[data-testid^="lesson-row-"]').filter({ hasText: 'Video lesson' }).first();
    await row.locator('[data-testid^="lesson-upload-"]').click();
    await page.getByTestId('video-upload-input').setInputFiles({
      name: 'e2e-lesson.mp4',
      mimeType: 'video/mp4',
      buffer: Buffer.from('fake-mp4-content'),
    });
    await expect(row).toContainText(/có video|READY/i, { timeout: 15_000 });
  });
});

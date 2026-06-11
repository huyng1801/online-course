import { expect, test } from '@playwright/test';

import { loginAs } from './support/auth';
import { demoAccounts, demoCourses } from './support/demo-data';

test('teacher can inspect seeded analytics evidence', async ({ page }) => {
  await loginAs(page, demoAccounts.teacher.email, demoAccounts.teacher.password);

  await page.goto('/teacher/analytics');
  await expect(page.getByTestId('teacher-analytics-page')).toBeVisible();
  await expect(page.getByTestId('teacher-analytics-summary')).toContainText('Doanh thu thực nhận');
  await expect(page.getByTestId('teacher-recent-course-item').first()).toBeVisible();
});

test('admin can moderate the draft course and see the audit log', async ({ page }) => {
  await loginAs(page, demoAccounts.admin.email, demoAccounts.admin.password);

  await page.goto('/admin/courses');
  await expect(page.getByTestId('admin-courses-page')).toBeVisible();

  await page
    .getByTestId(`admin-course-note-${demoCourses.moderationDraft}`)
    .fill('Đã xuất bản sau khi kiểm tra kiểm duyệt Playwright.');
  await page.getByTestId(`admin-course-approve-${demoCourses.moderationDraft}`).click();
  await expect(page.getByTestId('moderation-log-section')).toContainText('Quản trị Blockchain doanh nghiệp');
  await expect(page.getByTestId('moderation-log-section')).toContainText('Đã xuất bản sau khi kiểm tra kiểm duyệt Playwright.');

  await page.getByTestId(`admin-course-note-${demoCourses.moderationDraft}`).fill('Trả lại bản nháp sau vòng rà soát.');
  await page.getByTestId(`admin-course-reject-${demoCourses.moderationDraft}`).click();
});

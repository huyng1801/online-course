import { expect, test } from '@playwright/test';

import { loginAs } from './support/auth';
import { apiBaseUrl, apiLogin, authHeaders } from './support/api';
import { demoAccounts, demoCourses } from './support/demo-data';
import { enrollFreeCourse } from './support/flows';

test.describe('Đánh giá khóa học', () => {
  test('learner đã ghi danh — ghi và cập nhật review', async ({ page }) => {
    const comment1 = `Review round 1 ${Date.now()}`;
    const comment2 = `Review round 2 ${Date.now()}`;

    await loginAs(page, demoAccounts.learnerActive.email, demoAccounts.learnerActive.password);
    await page.goto(`/courses/${demoCourses.freeFlow}`);
    await expect(page.getByTestId('review-form')).toBeVisible();
    await page.getByTestId('review-content-rating').selectOption('5');
    await page.getByTestId('review-instructor-rating').selectOption('5');
    await page.getByTestId('review-comment').fill(comment1);
    await page.getByTestId('review-submit').click();
    await expect(page.getByTestId('reviews-list')).toContainText(comment1);

    await page.getByTestId('review-content-rating').selectOption('4');
    await page.getByTestId('review-instructor-rating').selectOption('5');
    await page.getByTestId('review-comment').fill(comment2);
    await page.getByTestId('review-submit').click();
    await expect(page.getByTestId('reviews-list')).toContainText(comment2);
  });

  test('xóa review qua API', async ({ request }) => {
    const learner = await apiLogin(
      request,
      demoAccounts.learnerActive.email,
      demoAccounts.learnerActive.password,
    );
    const slugRes = await request.get(`${apiBaseUrl}/courses/slug/${demoCourses.freeFlow}`);
    const courseId = ((await slugRes.json()).data as { id: string }).id;
    const delRes = await request.delete(`${apiBaseUrl}/courses/${courseId}/reviews/me`, {
      headers: authHeaders(learner.accessToken),
    });
    expect([200, 204, 404]).toContain(delRes.status());
  });

  test('user mới enroll → review', async ({ page }) => {
    const email = `reviewer.${Date.now()}@example.com`;
    await page.goto('/register');
    await page.getByTestId('register-full-name').fill('Reviewer');
    await page.getByTestId('register-email').fill(email);
    await page.getByTestId('register-password').fill('Password123');
    await page.getByTestId('register-submit').click();
    await page.waitForURL('**/dashboard');

    await enrollFreeCourse(page, demoCourses.freeFlow);
    await page.goto(`/courses/${demoCourses.freeFlow}`);
    const text = `First review ${Date.now()}`;
    await page.getByTestId('review-content-rating').selectOption('5');
    await page.getByTestId('review-instructor-rating').selectOption('5');
    await page.getByTestId('review-comment').fill(text);
    await page.getByTestId('review-submit').click();
    await expect(page.getByTestId('reviews-list')).toContainText(text);
  });
});

test.describe('Thông báo — chuông & trang', () => {
  test('learnerCompleted — bell dropdown và trang', async ({ page }) => {
    await loginAs(page, demoAccounts.learnerCompleted.email, demoAccounts.learnerCompleted.password);
    await page.goto('/dashboard');
    await expect(page.getByTestId('notification-bell')).toBeVisible({ timeout: 15_000 });
    await page.getByTestId('notification-bell-button').click();
    await expect(page.getByTestId('notification-dropdown')).toBeVisible();

    const markRead = page.getByTestId('notification-dropdown').getByRole('button', { name: 'Đánh dấu đã đọc' });
    if (await markRead.isVisible() && (await markRead.isEnabled())) {
      await markRead.click();
    }

    await page.getByTestId('notification-dropdown').getByRole('link', { name: 'Xem tất cả' }).click();
    await expect(page.getByTestId('notifications-page')).toBeVisible();
    await expect(page.getByTestId('notification-row').first()).toBeVisible({ timeout: 15_000 });
  });

  test('learnerActive — trang thông báo có dữ liệu', async ({ page }) => {
    await loginAs(page, demoAccounts.learnerActive.email, demoAccounts.learnerActive.password);
    await page.goto('/notifications');
    await expect(page.getByTestId('notifications-page')).toBeVisible();
    await expect(page.getByTestId('notification-row').first()).toBeVisible({ timeout: 15_000 });
  });
});

test.describe('Wishlist — learnerFresh', () => {
  test('wishlist có khóa và xóa một mục', async ({ page }) => {
    await loginAs(page, demoAccounts.learnerFresh.email, demoAccounts.learnerFresh.password);
    await page.goto('/wishlist');
    const removeButtons = page.locator('[data-testid^="wishlist-remove-"]');
    const count = await removeButtons.count();
    if (count === 0) {
      await page.goto(`/courses/${demoCourses.freeFlow}`);
      await page.getByTestId('course-wishlist-button').click();
      await page.goto('/wishlist');
    }
    await expect(removeButtons.first()).toBeVisible();
    const before = await removeButtons.count();
    await removeButtons.first().click();
    await expect(removeButtons).toHaveCount(before - 1);
  });

  test('thêm wishlist từ course detail', async ({ page }) => {
    await loginAs(page, demoAccounts.learnerFresh.email, demoAccounts.learnerFresh.password);
    await page.goto(`/courses/${demoCourses.freeFlow}`);
    await page.getByTestId('course-wishlist-button').click();
    await page.goto('/wishlist');
    await expect(page.getByTestId(`course-card-${demoCourses.freeFlow}`)).toBeVisible();
  });
});

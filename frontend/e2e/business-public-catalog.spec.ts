import { expect, test } from '@playwright/test';

import { demoCourses } from './support/demo-data';

test.describe('Trang chủ & sàn khóa học công khai', () => {
  test('trang chủ hiển thị hero và khóa học nổi bật', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Học giá rẻ hoặc miễn phí/i })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Khám phá sàn khóa học' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Khóa học nổi bật' })).toBeVisible();
    const featuredSection = page.locator('section').filter({ hasText: 'Khóa học nổi bật' });
    const courseLinks = featuredSection.locator('a[href^="/courses/"]');
    const emptyText = featuredSection.getByText('Chưa có khóa học nào được xuất bản');
    await expect(courseLinks.first().or(emptyText)).toBeVisible({ timeout: 20_000 });
  });

  test('click khóa nổi bật đi tới trang chi tiết', async ({ page }) => {
    await page.goto('/');
    const featuredSection = page.locator('section').filter({ hasText: 'Khóa học nổi bật' });
    const firstCourse = featuredSection.locator('a[href^="/courses/"]').first();
    if ((await firstCourse.count()) === 0) {
      await page.goto(`/courses/${demoCourses.freeFlow}`);
    } else {
      await firstCourse.click();
    }
    await expect(page.getByTestId('course-detail-page')).toBeVisible();
    await expect(page).toHaveURL(/\/courses\//);
  });

  test('sàn khóa học — tìm theo tên seed', async ({ page }) => {
    await page.goto('/courses');
    await page.getByTestId('courses-search-input').fill('Nhập môn Blockchain');
    await page.getByTestId('courses-search-submit').click();
    await expect(page.getByTestId(`course-card-${demoCourses.freeFlow}`)).toBeVisible();
  });

  test('sàn khóa học — tìm không có kết quả', async ({ page }) => {
    await page.goto('/courses');
    await page.getByTestId('courses-search-input').fill('khoa-hoc-khong-ton-tai-xyz-999');
    await page.getByTestId('courses-search-submit').click();
    await expect(page.getByText('Không tìm thấy khóa học')).toBeVisible();
  });

  test('sàn khóa học — tìm khóa trả phí DeFi', async ({ page }) => {
    await page.goto('/courses');
    await page.getByTestId('courses-search-input').fill('DeFi');
    await page.getByTestId('courses-search-submit').click();
    await expect(page.getByTestId(`course-card-${demoCourses.proTier}`)).toBeVisible();
  });

  test('chi tiết khóa miễn phí — nội dung bài học và nút đăng ký', async ({ page }) => {
    await page.goto(`/courses/${demoCourses.freeFlow}`);
    await expect(page.getByTestId('course-detail-page')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Nhập môn Blockchain/i })).toBeVisible();
    await expect(page.getByText('Nội dung khóa học')).toBeVisible();
    await expect(page.getByTestId('course-enroll-button')).toBeVisible();
    await expect(page.getByTestId('course-wishlist-button')).toBeVisible();
  });

  test('chi tiết khóa trả phí — hiển thị giá và enroll', async ({ page }) => {
    await page.goto(`/courses/${demoCourses.paidAnalytics}`);
    await expect(page.getByTestId('course-detail-page')).toBeVisible();
    await expect(page.getByText(/499[.,]?000|499\.000/i)).toBeVisible();
    await expect(page.getByTestId('course-enroll-button')).toBeVisible();
  });

  test('guest không thấy form đánh giá trên khóa chưa ghi danh', async ({ page }) => {
    await page.goto(`/courses/${demoCourses.freeFlow}`);
    await expect(page.getByTestId('course-detail-page')).toBeVisible();
    await expect(page.getByTestId('review-form')).toHaveCount(0);
  });

  test('navbar — liên kết xác minh chứng chỉ', async ({ page }) => {
    await page.goto('/');
    await page.locator('header a[href="/certificates/verify"]').first().click();
    await expect(page).toHaveURL(/\/certificates\/verify/);
    await expect(page.getByTestId('certificate-verify-entry-form')).toBeVisible();
  });
});

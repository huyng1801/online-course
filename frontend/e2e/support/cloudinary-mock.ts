import type { Page } from '@playwright/test';

export function mockCloudinaryVideoUpload(page: Page, publicId: string) {
  return Promise.all([
    page.route('**/api/v1/media/videos/sign-upload', async (route) => {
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
            publicId,
            signature: 'demo-signature',
            resourceType: 'video',
          },
        }),
      });
    }),
    page.route('https://api.cloudinary.com/v1_1/**/video/upload', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          public_id: publicId,
          secure_url: `https://res.cloudinary.com/demo/video/upload/v1/${publicId}.mp4`,
          duration: 42.4,
          format: 'mp4',
          bytes: 424242,
          thumbnail_url: `https://res.cloudinary.com/demo/video/upload/v1/${publicId}.jpg`,
        }),
      });
    }),
  ]);
}

export function mockCloudinaryUploadFailure(page: Page) {
  return page.route('**/api/v1/media/videos/sign-upload', async (route) => {
    await route.fulfill({
      status: 403,
      contentType: 'application/json',
      body: JSON.stringify({
        success: false,
        message: 'Forbidden',
      }),
    });
  });
}

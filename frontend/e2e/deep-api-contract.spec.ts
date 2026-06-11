import { expect, test } from '@playwright/test';

import { apiBaseUrl, apiLogin, authHeaders } from './support/api';
import { demoAccounts, demoCourses, seededCertificates } from './support/demo-data';

test.describe('API contract — public & auth', () => {
  test('guest course list excludes DRAFT courses', async ({ request }) => {
    const response = await request.get(`${apiBaseUrl}/courses?limit=50`);
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body.success).toBe(true);
    const courses = body.data as Array<{ slug: string; status?: string }>;
    for (const course of courses) {
      if (course.status) {
        expect(course.status).toBe('PUBLISHED');
      }
    }
    expect(courses.some((c) => c.status === 'DRAFT')).toBe(false);
  });

  test('certificate pricing catalog is public', async ({ request }) => {
    const response = await request.get(`${apiBaseUrl}/certificates/pricing`);
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    const tiers = body.data as Array<{ tier: string; price: number }>;
    expect(tiers.length).toBeGreaterThanOrEqual(3);
    expect(tiers.some((t) => t.tier === 'STANDARD')).toBeTruthy();
  });

  test('verify seeded certificate by code returns valid', async ({ request }) => {
    const response = await request.get(
      `${apiBaseUrl}/certificates/verify/code/${seededCertificates.employerCode}`,
    );
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body.data.valid).toBe(true);
    expect(body.data.certificate?.certificateCode).toBe(seededCertificates.employerCode);
  });

  test('verify unknown hash returns not found', async ({ request }) => {
    const fakeHash = '0'.repeat(64);
    const response = await request.get(`${apiBaseUrl}/certificates/verify/hash/${fakeHash}`);
    expect(response.status()).toBe(404);
    const body = await response.json();
    expect(body.success).toBe(false);
  });

  test('protected enrollments/me requires authentication', async ({ request }) => {
    const response = await request.get(`${apiBaseUrl}/enrollments/me`);
    expect(response.status()).toBe(401);
  });
});

test.describe('API contract — role isolation', () => {
  test('teacher2 cannot PATCH another teacher course', async ({ request }) => {
    const teacher = await apiLogin(
      request,
      demoAccounts.teacher.email,
      demoAccounts.teacher.password,
    );
    const teacher2 = await apiLogin(
      request,
      demoAccounts.teacher2.email,
      demoAccounts.teacher2.password,
    );

    const listRes = await request.get(`${apiBaseUrl}/courses?limit=20`, {
      headers: authHeaders(teacher.accessToken),
    });
    const courses = (await listRes.json()).data as Array<{ id: string; slug: string }>;
    const owned = courses.find((c) => c.slug === demoCourses.freeFlow);
    expect(owned?.id).toBeTruthy();

    const patchRes = await request.patch(`${apiBaseUrl}/courses/${owned!.id}`, {
      headers: authHeaders(teacher2.accessToken),
      data: { title: 'Hacked by teacher2' },
    });
    expect(patchRes.status()).toBe(403);
  });

  test('completed learner has enrollments and certificates via API', async ({ request }) => {
    const { accessToken } = await apiLogin(
      request,
      demoAccounts.learnerCompleted.email,
      demoAccounts.learnerCompleted.password,
    );

    const enrollRes = await request.get(`${apiBaseUrl}/enrollments/me`, {
      headers: authHeaders(accessToken),
    });
    expect(enrollRes.ok()).toBeTruthy();
    const enrollments = (await enrollRes.json()).data as Array<{ progress: number; status: string }>;
    expect(enrollments.some((e) => e.progress === 100 && e.status === 'COMPLETED')).toBeTruthy();

    const certRes = await request.get(`${apiBaseUrl}/certificates/me`, {
      headers: authHeaders(accessToken),
    });
    expect(certRes.ok()).toBeTruthy();
    const certs = (await certRes.json()).data as Array<{ certificateCode: string; tier: string }>;
    expect(certs.some((c) => c.certificateCode === seededCertificates.employerCode)).toBeTruthy();
    expect(certs.some((c) => c.tier === 'EMPLOYER_VERIFY')).toBeTruthy();
  });

  test('learner cannot sign Cloudinary upload', async ({ request }) => {
    const { accessToken } = await apiLogin(
      request,
      demoAccounts.learnerFresh.email,
      demoAccounts.learnerFresh.password,
    );
    const response = await request.post(`${apiBaseUrl}/media/videos/sign-upload`, {
      headers: authHeaders(accessToken),
      data: { publicIdHint: 'forbidden-learner-upload' },
    });
    expect(response.status()).toBeGreaterThanOrEqual(403);
  });
});

import { expect, test } from '@playwright/test';

import { apiBaseUrl, apiLogin, authHeaders } from './support/api';
import { demoAccounts, demoCourses, seededCertificates } from './support/demo-data';

test.describe('API — Auth & Users', () => {
  test('login + profile + refresh token', async ({ request }) => {
    const session = await apiLogin(request, demoAccounts.learnerActive.email, demoAccounts.learnerActive.password);

    const profileRes = await request.get(`${apiBaseUrl}/auth/profile`, {
      headers: authHeaders(session.accessToken),
    });
    expect(profileRes.ok()).toBeTruthy();
    const profile = (await profileRes.json()).data as { email: string };
    expect(profile.email).toBe(demoAccounts.learnerActive.email);

    const refreshRes = await request.post(`${apiBaseUrl}/auth/refresh`, {
      data: { refreshToken: session.refreshToken },
    });
    expect(refreshRes.ok()).toBeTruthy();
    const refreshed = (await refreshRes.json()).data as { tokens: { accessToken: string } };
    expect(refreshed.tokens.accessToken).toBeTruthy();
  });

  test('admin list users', async ({ request }) => {
    const admin = await apiLogin(request, demoAccounts.admin.email, demoAccounts.admin.password);
    const res = await request.get(`${apiBaseUrl}/users?limit=5`, {
      headers: authHeaders(admin.accessToken),
    });
    expect(res.ok()).toBeTruthy();
    expect(((await res.json()).data as unknown[]).length).toBeGreaterThan(0);
  });

  test('learner không list users', async ({ request }) => {
    const learner = await apiLogin(
      request,
      demoAccounts.learnerFresh.email,
      demoAccounts.learnerFresh.password,
    );
    const res = await request.get(`${apiBaseUrl}/users`, {
      headers: authHeaders(learner.accessToken),
    });
    expect(res.status()).toBe(403);
  });
});

test.describe('API — Courses & Lessons', () => {
  test('slug public + lessons public', async ({ request }) => {
    const slugRes = await request.get(`${apiBaseUrl}/courses/slug/${demoCourses.freeFlow}`);
    expect(slugRes.ok()).toBeTruthy();
    const course = (await slugRes.json()).data as { id: string };
    const lessonsRes = await request.get(`${apiBaseUrl}/lessons?courseId=${course.id}`);
    expect(lessonsRes.ok()).toBeTruthy();
    const lessons = (await lessonsRes.json()).data as Array<{ title: string; videoUrl?: string }>;
    expect(lessons.length).toBeGreaterThan(0);
    expect(lessons.some((l) => l.videoUrl)).toBe(true);
  });

  test('learner không POST lesson', async ({ request }) => {
    const learner = await apiLogin(
      request,
      demoAccounts.learnerFresh.email,
      demoAccounts.learnerFresh.password,
    );
    const slugRes = await request.get(`${apiBaseUrl}/courses/slug/${demoCourses.freeFlow}`);
    const courseId = ((await slugRes.json()).data as { id: string }).id;
    const res = await request.post(`${apiBaseUrl}/lessons`, {
      headers: authHeaders(learner.accessToken),
      data: { courseId, title: 'Hack lesson', orderIndex: 99 },
    });
    expect(res.status()).toBeGreaterThanOrEqual(403);
  });
});

test.describe('API — Tests & Reviews & Wishlist', () => {
  test('tests by course + submit history', async ({ request }) => {
    const learner = await apiLogin(
      request,
      demoAccounts.learnerActive.email,
      demoAccounts.learnerActive.password,
    );
    const slugRes = await request.get(`${apiBaseUrl}/courses/slug/${demoCourses.freeFlow}`);
    const courseId = ((await slugRes.json()).data as { id: string }).id;
    const testsRes = await request.get(`${apiBaseUrl}/tests?courseId=${courseId}`, {
      headers: authHeaders(learner.accessToken),
    });
    expect(testsRes.ok()).toBeTruthy();
    const tests = (await testsRes.json()).data as Array<{ id: string }>;
    expect(tests.length).toBeGreaterThan(0);

    const subRes = await request.get(`${apiBaseUrl}/tests/${tests[0].id}/submissions/me`, {
      headers: authHeaders(learner.accessToken),
    });
    expect(subRes.ok()).toBeTruthy();
  });

  test('reviews public list + wishlist CRUD', async ({ request }) => {
    const slugRes = await request.get(`${apiBaseUrl}/courses/slug/${demoCourses.freeFlow}`);
    const courseId = ((await slugRes.json()).data as { id: string }).id;
    const reviewsRes = await request.get(`${apiBaseUrl}/courses/${courseId}/reviews`);
    expect(reviewsRes.ok()).toBeTruthy();

    const learner = await apiLogin(
      request,
      demoAccounts.learnerFresh.email,
      demoAccounts.learnerFresh.password,
    );
    const wishRes = await request.get(`${apiBaseUrl}/wishlist/me`, {
      headers: authHeaders(learner.accessToken),
    });
    expect(wishRes.ok()).toBeTruthy();
    const items = (await wishRes.json()).data as Array<{ courseId: string }>;
    expect(items.length).toBeGreaterThanOrEqual(1);
  });
});

test.describe('API — Notifications & Admin & Analytics', () => {
  test('notifications unread count', async ({ request }) => {
    const learner = await apiLogin(
      request,
      demoAccounts.learnerCompleted.email,
      demoAccounts.learnerCompleted.password,
    );
    const res = await request.get(`${apiBaseUrl}/notifications/me/unread-count`, {
      headers: authHeaders(learner.accessToken),
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(typeof body.data).toBe('object');
  });

  test('admin overview', async ({ request }) => {
    const admin = await apiLogin(request, demoAccounts.admin.email, demoAccounts.admin.password);
    const res = await request.get(`${apiBaseUrl}/admin/overview`, {
      headers: authHeaders(admin.accessToken),
    });
    expect(res.ok()).toBeTruthy();
    const data = (await res.json()).data as { users: { total: number }; courses: { total: number } };
    expect(data.users.total).toBeGreaterThan(0);
    expect(data.courses.total).toBeGreaterThan(0);
  });

  test('teacher analytics + per-course', async ({ request }) => {
    const teacher = await apiLogin(
      request,
      demoAccounts.teacher.email,
      demoAccounts.teacher.password,
    );
    const analyticsRes = await request.get(`${apiBaseUrl}/teacher/analytics`, {
      headers: authHeaders(teacher.accessToken),
    });
    expect(analyticsRes.ok()).toBeTruthy();

    const slugRes = await request.get(`${apiBaseUrl}/courses/slug/${demoCourses.freeFlow}`);
    const courseId = ((await slugRes.json()).data as { id: string }).id;
    const courseAnalytics = await request.get(`${apiBaseUrl}/teacher/analytics/courses/${courseId}`, {
      headers: authHeaders(teacher.accessToken),
    });
    expect(courseAnalytics.ok()).toBeTruthy();
  });

  test('verify employer cert API', async ({ request }) => {
    const res = await request.get(
      `${apiBaseUrl}/certificates/verify/code/${seededCertificates.employerCode}`,
    );
    const body = await res.json();
    expect(body.data.valid).toBe(true);
    expect(body.data.employerProof).toBeTruthy();
  });
});

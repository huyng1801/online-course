'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

import { coursesApi } from '@/lib/api/courses';
import { lessonsApi } from '@/lib/api/lessons';
import { enrollmentsApi } from '@/lib/api/enrollments';
import { paymentsApi } from '@/lib/api/payments';
import { reviewsApi } from '@/lib/api/reviews';
import { wishlistApi } from '@/lib/api/wishlist';
import { certificatesApi } from '@/lib/api/certificates';
import { useAuthStore } from '@/lib/auth/store';
import { LoadingState } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import type {
  CertificateTierPricing,
  Course,
  CourseReviewsResponse,
  Lesson,
} from '@/types/api';
import { formatDuration, formatPrice } from '@/lib/utils';

export default function CourseDetailPage({ params }: { params: { slug: string } }) {
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [enrolled, setEnrolled] = useState(false);
  const [reviews, setReviews] = useState<CourseReviewsResponse | null>(null);
  const [pricing, setPricing] = useState<CertificateTierPricing[]>([]);
  const [contentRating, setContentRating] = useState(5);
  const [instructorRating, setInstructorRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [loadState, setLoadState] = useState<'loading' | 'error' | 'ready'>('loading');
  const user = useAuthStore((s) => s.user);
  const router = useRouter();

  const loadCourse = useCallback(async () => {
    setLoadState('loading');
    try {
      const c = await coursesApi.getBySlug(params.slug);
      setCourse(c);
      const [ls, tiers] = await Promise.all([
        lessonsApi.listByCourse(c.id),
        certificatesApi.pricing().catch(() => []),
      ]);
      setLessons(ls);
      setPricing(tiers);
      reviewsApi.list(c.id).then(setReviews).catch(() => setReviews(null));
      if (user) {
        const mine = await enrollmentsApi.myEnrollments();
        setEnrolled(mine.some((e) => e.courseId === c.id));
      }
      setLoadState('ready');
    } catch (err) {
      setLoadState('error');
      toast.error(err instanceof Error ? err.message : 'Không tải được khóa học');
    }
  }, [params.slug, user]);

  useEffect(() => {
    void loadCourse();
  }, [loadCourse]);

  const cheapestCertificate = useMemo(
    () => pricing.reduce((min, tier) => (tier.price < min ? tier.price : min), Number.POSITIVE_INFINITY),
    [pricing],
  );

  async function handleEnroll() {
    if (!user) {
      router.push('/login');
      return;
    }
    if (!course) return;

    const price = Number(course.price);
    if (price > 0 && process.env.NEXT_PUBLIC_E2E_FAKE_PAYMENTS !== 'true') {
      setBusy(true);
      try {
        const order = await paymentsApi.createOrder({ courseId: course.id });
        const { paymentUrl } = await paymentsApi.createZaloPayUrl(order.id);
        window.location.href = paymentUrl;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Không tạo được liên kết thanh toán ZaloPay');
        setBusy(false);
      }
      return;
    }

    setBusy(true);
    try {
      if (price > 0) {
        const order = await paymentsApi.createOrder({ courseId: course.id });
        await paymentsApi.pay(order.id);
        setEnrolled(true);
        toast.success('Thanh toán và đăng ký khóa học thành công');
        router.push('/my-courses');
        return;
      }
      await enrollmentsApi.enroll(course.id);
      setEnrolled(true);
      toast.success('Đăng ký khóa học thành công');
      router.push('/my-courses');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Đăng ký thất bại');
    } finally {
      setBusy(false);
    }
  }

  async function addToWishlist() {
    if (!user) {
      router.push('/login');
      return;
    }
    if (!course) return;
    try {
      await wishlistApi.add(course.id);
      toast.success('Đã thêm vào danh sách yêu thích');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể thêm vào danh sách yêu thích');
    }
  }

  async function submitReview() {
    if (!course) return;
    setReviewBusy(true);
    try {
      await reviewsApi.save(course.id, {
        contentRating,
        instructorRating,
        comment: comment.trim() || undefined,
      });
      const updated = await reviewsApi.list(course.id);
      setReviews(updated);
      setComment('');
      toast.success('Đã lưu đánh giá');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không lưu được đánh giá');
    } finally {
      setReviewBusy(false);
    }
  }

  if (loadState === 'loading') {
    return (
      <div className="section-shell py-10" data-testid="course-detail-loading">
        <LoadingState label="Đang tải khóa học…" />
      </div>
    );
  }

  if (loadState === 'error' || !course) {
    return (
      <div className="section-shell py-10" data-testid="course-detail-error">
        <ErrorState
          title="Không tìm thấy khóa học"
          hint="Khóa học có thể đã bị gỡ hoặc đường dẫn không đúng."
          onRetry={() => void loadCourse()}
        />
      </div>
    );
  }

  return (
    <div className="section-shell py-10" data-testid="course-detail-page">
      <div className="grid gap-8 lg:grid-cols-[1.55fr_0.95fr]">
        <div className="space-y-8">
          <div className="glass-card p-7">
            <p className="text-xs uppercase tracking-[0.18em] text-brand-700">Khóa học trên sàn</p>
            <h1 className="mt-2 font-[var(--font-display)] text-3xl font-bold text-slate-900">{course.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
              <p>Giảng viên: {course.teacher?.fullName ?? 'Đang cập nhật'}</p>
              {course.teacher?.isInstructorVerified ? (
                <span className="badge-green">Giảng viên đã xác thực</span>
              ) : null}
            </div>
            <div className="prose prose-slate mt-5 max-w-none whitespace-pre-wrap">{course.description}</div>
          </div>

          <section className="card p-6">
            <h2 className="text-xl font-semibold text-slate-900">Nội dung khóa học</h2>
            <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-100 bg-white">
              {lessons.length === 0 && <li className="px-4 py-6 text-sm text-slate-500">Chưa có bài học nào.</li>}
              {lessons.map((lesson, index) => (
                <li key={lesson.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {index + 1}. {lesson.title}
                    </p>
                    {lesson.description && <p className="text-xs text-slate-500">{lesson.description}</p>}
                  </div>
                  <span className="text-xs text-slate-500">{formatDuration(lesson.durationSeconds)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-6">
            <h2 className="text-xl font-semibold text-slate-900">Đánh giá khóa học</h2>
            {reviews ? (
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <SummaryMetric label="Điểm tổng" value={`${reviews.summary.averageRating.toFixed(1)}/5`} />
                <SummaryMetric
                  label="Nội dung"
                  value={`${reviews.summary.averageContentRating.toFixed(1)}/5`}
                />
                <SummaryMetric
                  label="Giảng viên"
                  value={`${reviews.summary.averageInstructorRating.toFixed(1)}/5`}
                />
              </div>
            ) : (
              <p className="mt-1 text-sm text-slate-500">Chưa có dữ liệu đánh giá</p>
            )}
            <p className="mt-3 text-sm text-slate-500">
              {reviews ? `${reviews.summary.totalReviews} lượt đánh giá đã được ghi nhận.` : ''}
            </p>

            {enrolled && (
              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4" data-testid="review-form">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label>
                    <span className="label">Đánh giá nội dung</span>
                    <select
                      className="input"
                      data-testid="review-content-rating"
                      value={contentRating}
                      onChange={(e) => setContentRating(Number(e.target.value))}
                    >
                      {[5, 4, 3, 2, 1].map((value) => (
                        <option key={value} value={value}>
                          {value} sao
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="label">Đánh giá giảng viên</span>
                    <select
                      className="input"
                      data-testid="review-instructor-rating"
                      value={instructorRating}
                      onChange={(e) => setInstructorRating(Number(e.target.value))}
                    >
                      {[5, 4, 3, 2, 1].map((value) => (
                        <option key={value} value={value}>
                          {value} sao
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="mt-3 block">
                    <span className="label">Nhận xét</span>
                    <input
                      className="input"
                      data-testid="review-comment"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Chia sẻ trải nghiệm học của bạn"
                    />
                </label>
                <button className="btn-secondary mt-3" data-testid="review-submit" onClick={submitReview} disabled={reviewBusy}>
                  {reviewBusy ? 'Đang gửi…' : 'Gửi đánh giá'}
                </button>
              </div>
            )}

            <div className="mt-4 space-y-3" data-testid="reviews-list">
              {reviews?.items.length === 0 && <p className="text-sm text-slate-500">Chưa có đánh giá nào.</p>}
              {reviews?.items.map((review) => (
                <div key={review.id} className="rounded-xl border border-slate-100 bg-white p-4" data-testid={`review-item-${review.id}`}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">{review.user?.fullName ?? 'Học viên'}</p>
                    <span className="badge-yellow">{review.rating}/5</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                    <span>Nội dung: {review.contentRating}/5</span>
                    <span>Giảng viên: {review.instructorRating}/5</span>
                  </div>
                  {review.comment && <p className="mt-2 text-sm text-slate-600">{review.comment}</p>}
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="card sticky top-20 p-6">
            {course.thumbnailUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={course.thumbnailUrl} alt={course.title} className="mb-4 aspect-video w-full rounded-xl object-cover" />
            )}

            <p className="text-xs uppercase tracking-wide text-slate-500">Giá khóa học</p>
            <p className="mt-1 text-3xl font-bold text-brand-700">{formatPrice(course.price)}</p>

            {enrolled ? (
              <button className="btn-primary mt-4 w-full" data-testid="course-enter-button" onClick={() => router.push(`/learn/${course.id}`)}>
                Vào học ngay
              </button>
            ) : (
              <button
                className="btn-primary mt-4 w-full"
                data-testid="course-enroll-button"
                disabled={busy}
                onClick={handleEnroll}
              >
                {busy ? 'Đang xử lý…' : Number(course.price) > 0 ? 'Mua khóa học' : 'Đăng ký miễn phí'}
              </button>
            )}

            <button className="btn-secondary mt-3 w-full" data-testid="course-wishlist-button" onClick={addToWishlist}>
              Lưu vào danh sách yêu thích
            </button>

            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-500">Luồng nhận chứng chỉ</p>
              <ol className="mt-2 space-y-1 text-xs text-slate-600">
                <li>1. Đăng ký hoặc mua khóa học trên sàn.</li>
                <li>2. Hoàn thành bài học và bài kiểm tra.</li>
                <li>3. Chỉ sau khi hoàn thành, bạn mới mở quyền mua chứng chỉ NFT.</li>
                <li>4. Chọn gói NFT, nhập ví EVM và thanh toán.</li>
              </ol>
            </div>

            <div className="mt-5 rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
              <p className="text-xs uppercase tracking-wide text-brand-700">Chứng chỉ NFT</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                Từ {Number.isFinite(cheapestCertificate) ? formatPrice(cheapestCertificate) : '99.000đ'}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Hoàn thành khóa học không tự cấp NFT miễn phí. Bạn cần chọn gói và thanh toán riêng để được mint chứng chỉ.
              </p>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold text-slate-900">Gói chứng chỉ NFT</h3>
            <div className="mt-3 space-y-3">
              {pricing.map((tier) => (
                <div key={tier.tier} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">{tier.label}</p>
                    <span className="text-sm font-bold text-brand-700">{formatPrice(tier.price)}</span>
                  </div>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600">
                    {tier.features.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

    </div>
  );
}

function SummaryMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-slate-900">{value}</p>
    </div>
  );
}

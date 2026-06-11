'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';

import { AuthGuard } from '@/components/auth-guard';
import { ProgressBar } from '@/components/progress-bar';
import { VideoPlayer } from '@/components/video-player';
import { certificatesApi } from '@/lib/api/certificates';
import { coursesApi } from '@/lib/api/courses';
import { enrollmentsApi } from '@/lib/api/enrollments';
import { lessonsApi } from '@/lib/api/lessons';
import { paymentsApi } from '@/lib/api/payments';
import { testsApi } from '@/lib/api/tests';
import type {
  Certificate,
  CertificateTier,
  CertificateTierPricing,
  Course,
  Lesson,
  Test,
} from '@/types/api';
import { LoadingState } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { cn, formatDuration, formatPrice } from '@/lib/utils';

export default function LearnPage({ params }: { params: { courseId: string } }) {
  return (
    <AuthGuard>
      <LearnContent courseId={params.courseId} />
    </AuthGuard>
  );
}

function LearnContent({ courseId }: { courseId: string }) {
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [pricing, setPricing] = useState<CertificateTierPricing[]>([]);
  const [myCertificate, setMyCertificate] = useState<Certificate | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [selectedTier, setSelectedTier] = useState<CertificateTier>('STANDARD');
  const [walletAddress, setWalletAddress] = useState('');
  const [issuing, setIssuing] = useState(false);
  const [loadState, setLoadState] = useState<'loading' | 'error' | 'ready'>('loading');

  const loadLearnData = useCallback(async () => {
    setLoadState('loading');
    try {
      const c = await coursesApi.getById(courseId);
      setCourse(c);
      const [ls, ts, mine, tiers, certs] = await Promise.all([
        lessonsApi.listByCourse(courseId),
        testsApi.listByCourse(courseId).catch(() => []),
        enrollmentsApi.myEnrollments(),
        certificatesApi.pricing().catch(() => []),
        certificatesApi.myCertificates().catch(() => []),
      ]);

      setLessons(ls);
      setTests(ts);
      setPricing(tiers);
      setMyCertificate(certs.find((item) => item.courseId === courseId) ?? null);

      const enrollment = mine.find((x) => x.courseId === courseId);
      if (enrollment) setProgress(enrollment.progress);
      if (ls.length > 0) setActiveId(ls[0].id);
      setLoadState('ready');
    } catch (err) {
      setLoadState('error');
      toast.error(err instanceof Error ? err.message : 'Không tải được khóa học');
    }
  }, [courseId]);

  useEffect(() => {
    void loadLearnData();
  }, [loadLearnData]);

  const active = useMemo(() => lessons.find((lesson) => lesson.id === activeId) ?? null, [lessons, activeId]);

  async function markComplete() {
    if (!active) return;

    const idx = lessons.findIndex((lesson) => lesson.id === active.id);
    const nextProgress = Math.round(((idx + 1) / Math.max(lessons.length, 1)) * 100);
    if (nextProgress > progress) {
      try {
        const updated = await enrollmentsApi.updateProgress(courseId, nextProgress);
        setProgress(updated.progress);
        toast.success(`Tiến độ: ${updated.progress}%`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Không cập nhật được tiến độ');
        return;
      }
    }

    if (idx >= 0 && idx < lessons.length - 1) {
      setActiveId(lessons[idx + 1].id);
    }
  }

  async function handleBuyCertificate() {
    if (!walletAddress.trim()) {
      toast.error('Vui lòng nhập địa chỉ ví EVM');
      return;
    }

    if (process.env.NEXT_PUBLIC_E2E_FAKE_PAYMENTS !== 'true') {
      setIssuing(true);
      try {
        const order = await certificatesApi.createOrder({
          courseId,
          tier: selectedTier,
          walletAddress: walletAddress.trim(),
        });
        const { paymentUrl } = await paymentsApi.createZaloPayUrl(order.id);
        window.location.href = paymentUrl;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Không tạo được đơn chứng chỉ NFT');
        setIssuing(false);
      }
      return;
    }

    setIssuing(true);
    try {
      const order = await certificatesApi.createOrder({
        courseId,
        tier: selectedTier,
        walletAddress: walletAddress.trim(),
      });
      await paymentsApi.pay(order.id);
      const certs = await certificatesApi.myCertificates().catch(() => []);
      setMyCertificate(certs.find((item) => item.courseId === courseId) ?? null);
      toast.success('Đã thanh toán và cấp chứng chỉ NFT (chế độ thanh toán mô phỏng)');
      setIssuing(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tạo được đơn chứng chỉ NFT');
      setIssuing(false);
    }
  }

  if (loadState === 'loading') {
    return (
      <div className="section-shell py-10" data-testid="learn-loading">
        <LoadingState label="Đang tải nội dung khóa học…" />
      </div>
    );
  }

  if (loadState === 'error' || !course) {
    return (
      <div className="section-shell py-10" data-testid="learn-error">
        <ErrorState hint="Bạn cần đăng ký khóa học trước khi vào trang học." onRetry={() => void loadLearnData()} />
      </div>
    );
  }

  return (
    <div className="section-shell py-6" data-testid="learn-page">
      <div className="mb-5 flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white/80 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Đang học</p>
          <h1 className="font-[var(--font-display)] text-2xl font-bold text-slate-900">{course.title}</h1>
          <p className="mt-1 text-xs text-slate-500">Lộ trình: Học bài → Làm bài kiểm tra → Mua gói chứng chỉ NFT</p>
        </div>
        <div className="w-full sm:w-72">
          <ProgressBar value={progress} />
          <p className="mt-1 text-right text-xs text-slate-500">{progress}%</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr,1fr]">
        <div>
          <VideoPlayer src={active?.videoUrl} poster={active?.thumbnailUrl} onComplete={markComplete} />
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold">{active?.title ?? '—'}</h2>
            <button onClick={markComplete} className="btn-secondary" data-testid="mark-lesson-complete">
              Đánh dấu hoàn thành
            </button>
          </div>
          {active?.description && (
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{active.description}</p>
          )}

          <div className="mt-6 lg:hidden">
            <LessonSidebar lessons={lessons} activeId={activeId} onSelect={setActiveId} testId="lesson-sidebar-mobile" />
          </div>

          {tests.length > 0 && (
            <div className="card mt-8 p-5" data-testid="course-tests-section">
              <h3 className="text-base font-semibold">Bài kiểm tra</h3>
              <ul className="mt-3 space-y-2">
                {tests.map((test) => (
                  <li key={test.id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2">
                    <span className="text-sm">{test.title}</span>
                    <Link href={`/tests/${test.id}`} className="btn-secondary" data-testid={`open-test-${test.id}`}>
                      Làm bài
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {progress >= 100 && (
            <div className="card mt-6 border-brand-200 p-5" data-testid="issue-certificate-panel">
              {myCertificate ? (
                <>
                  <p className="font-semibold text-brand-700">Bạn đã có chứng chỉ NFT cho khóa học này.</p>
                  <p className="mt-1 text-sm text-slate-600">Mã: {myCertificate.certificateCode}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link className="btn-secondary" href={`/certificates/verify/hash/${myCertificate.hash}`}>
                      Xác minh công khai
                    </Link>
                    <Link className="btn-primary" href="/my-certificates">
                      Xem chứng chỉ của tôi
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <p className="font-semibold text-brand-700">Khóa học đã hoàn thành. Chọn gói chứng chỉ NFT để xác minh công khai.</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Sau khi thanh toán thành công, hệ thống sẽ cấp chứng chỉ và mint Soulbound NFT vào ví bạn đã nhập.
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Chọn gói chứng chỉ NFT">
                    {pricing.map((tier) => (
                      <button
                        key={tier.tier}
                        type="button"
                        role="radio"
                        aria-checked={selectedTier === tier.tier}
                        data-testid={`certificate-tier-${tier.tier}`}
                        onClick={() => setSelectedTier(tier.tier)}
                        className={cn(
                          'rounded-xl border p-3 text-left transition focus:outline-none focus:ring-2 focus:ring-brand-300',
                          selectedTier === tier.tier
                            ? 'border-brand-400 bg-brand-50'
                            : 'border-slate-200 bg-white hover:border-brand-200',
                        )}
                      >
                        <p className="text-sm font-semibold text-slate-900">{tier.label}</p>
                        <p className="mt-1 text-sm font-bold text-brand-700">{formatPrice(tier.price)}</p>
                      </button>
                    ))}
                  </div>
                  {pricing.length === 0 && (
                    <p className="mt-3 rounded-xl border border-dashed border-slate-200 px-3 py-2 text-sm text-slate-500">
                      Chưa có cấu hình gói chứng chỉ. Vui lòng liên hệ quản trị viên.
                    </p>
                  )}
                  <label className="mt-4 block">
                    <span className="label">Ví nhận NFT (EVM)</span>
                    <input
                      className="input"
                      placeholder="0x..."
                      data-testid="certificate-wallet-input"
                      value={walletAddress}
                      onChange={(e) => setWalletAddress(e.target.value)}
                    />
                  </label>
                  <button
                    onClick={handleBuyCertificate}
                    disabled={issuing}
                    data-testid="issue-certificate-button"
                    className="btn-primary mt-3"
                  >
                    {issuing ? 'Đang tạo thanh toán...' : 'Thanh toán chứng chỉ NFT'}
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <aside className="hidden lg:block">
          <LessonSidebar lessons={lessons} activeId={activeId} onSelect={setActiveId} testId="lesson-sidebar" />
        </aside>
      </div>

    </div>
  );
}

function LessonSidebar({
  lessons,
  activeId,
  onSelect,
  testId,
}: {
  lessons: Lesson[];
  activeId: string | null;
  onSelect: (lessonId: string) => void;
  testId: string;
}) {
  return (
    <div className="card h-fit p-3" data-testid={testId}>
      <p className="px-2 py-2 text-sm font-semibold">Danh sách bài học</p>
      <ol className="space-y-1">
        {lessons.map((lesson, index) => (
          <li key={lesson.id}>
            <button
              onClick={() => onSelect(lesson.id)}
              className={cn(
                'w-full rounded-lg px-3 py-2 text-left text-sm transition',
                lesson.id === activeId ? 'bg-brand-50 text-brand-700' : 'hover:bg-slate-50',
              )}
            >
              <p className="font-medium">
                {index + 1}. {lesson.title}
              </p>
              <p className="text-xs text-slate-500">{formatDuration(lesson.durationSeconds)}</p>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

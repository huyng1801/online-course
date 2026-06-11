'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { AuthGuard } from '@/components/auth-guard';
import { testsApi } from '@/lib/api/tests';
import { LoadingState } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { PageShell } from '@/components/page-shell';
import type { Test, TestSubmissionResult } from '@/types/api';

export default function TestPage({ params }: { params: { id: string } }) {
  return (
    <AuthGuard>
      <TestRunner id={params.id} />
    </AuthGuard>
  );
}

function TestRunner({ id }: { id: string }) {
  const router = useRouter();
  const mountedRef = useRef(true);
  const [test, setTest] = useState<Test | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<TestSubmissionResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadState, setLoadState] = useState<'loading' | 'error' | 'ready'>('loading');

  const loadTest = useCallback(async () => {
    setLoadState('loading');
    try {
      const payload = await testsApi.getById(id);
      if (!mountedRef.current) return;
      setTest(payload);
      setLoadState('ready');
    } catch (err) {
      if (!mountedRef.current) return;
      setLoadState('error');
      if (err instanceof Error) {
        const message = err.message.toLowerCase();
        if (message.includes('canceled') || message.includes('aborted')) return;
      }
      toast.error(err instanceof Error ? err.message : 'Không tải được bài kiểm tra');
    }
  }, [id]);

  useEffect(() => {
    mountedRef.current = true;
    void loadTest();
    return () => {
      mountedRef.current = false;
    };
  }, [loadTest]);

  async function submit() {
    if (!test) return;
    if (Object.keys(answers).length < test.questions.length) {
      toast.error('Vui lòng trả lời tất cả câu hỏi');
      return;
    }
    setBusy(true);
    try {
      const res = await testsApi.submit(id, answers);
      setResult(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Nộp bài thất bại');
    } finally {
      setBusy(false);
    }
  }

  if (loadState === 'loading') {
    return (
      <PageShell title="Bài kiểm tra" testId="test-loading">
        <LoadingState />
      </PageShell>
    );
  }

  if (loadState === 'error' || !test) {
    return (
      <PageShell title="Bài kiểm tra" testId="test-error">
        <ErrorState onRetry={() => void loadTest()} />
      </PageShell>
    );
  }

  if (result) {
    return (
      <PageShell title={result.passed ? 'Chúc mừng, bạn đã đạt!' : 'Chưa đạt yêu cầu'} testId="test-result-page">
        <div
          className={`card max-w-2xl p-8 ${result.passed ? 'border-emerald-200 bg-emerald-50/40' : 'border-rose-200 bg-rose-50/40'}`}
        >
          <p className="text-lg font-semibold text-slate-900">Điểm số: {result.score}/100</p>
          {!result.passed && (
            <p className="mt-2 text-sm text-slate-600">Bạn có thể quay lại và làm lại bài kiểm tra.</p>
          )}
          <button onClick={() => router.back()} className="btn-primary mt-6" data-testid="test-result-back">
            Quay lại khóa học
          </button>
        </div>
      </PageShell>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const progressPct = test.questions.length
    ? Math.round((answeredCount / test.questions.length) * 100)
    : 0;

  return (
    <PageShell
      title={test.title}
      subtitle={test.description ?? undefined}
      className="pb-28 sm:pb-10"
      testId="test-page"
    >
      <div className="mb-6 max-w-3xl rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
          <span>
            Điểm đạt yêu cầu: <strong className="text-slate-900">{test.passingScore}/100</strong>
          </span>
          <span>
            Đã trả lời:{' '}
            <strong className="text-slate-900">
              {answeredCount}/{test.questions.length}
            </strong>
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-brand-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
            role="progressbar"
            aria-valuenow={answeredCount}
            aria-valuemin={0}
            aria-valuemax={test.questions.length}
            aria-label="Tiến độ trả lời"
          />
        </div>
      </div>

      <div className="max-w-3xl space-y-5">
        {test.questions.map((q, i) => (
          <article key={q.id} className="card p-5 sm:p-6" data-testid={`question-${q.id}`}>
            <h2 className="text-base font-semibold leading-snug text-slate-900 sm:text-lg">
              <span className="mr-1 text-brand-700">{i + 1}.</span>
              {q.content}
            </h2>
            <ul className="mt-4 space-y-2" role="radiogroup" aria-label={`Câu hỏi ${i + 1}`}>
              {q.answers.map((a) => {
                const selected = answers[q.id] === a.id;
                return (
                  <li key={a.id}>
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition ${
                        selected
                          ? 'border-brand-400 bg-brand-50 ring-1 ring-brand-200'
                          : 'border-slate-200 bg-slate-50/80 hover:border-brand-200 hover:bg-brand-50/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={a.id}
                        data-testid={`answer-${a.id}`}
                        checked={selected}
                        onChange={() => setAnswers((s) => ({ ...s, [q.id]: a.id }))}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
                      />
                      <span className="text-sm font-medium leading-relaxed text-slate-800 sm:text-base">
                        {a.content}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </article>
        ))}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:static sm:mt-8 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none">
        <div className="mx-auto flex max-w-3xl justify-end">
          <button
            onClick={submit}
            disabled={busy}
            data-testid="submit-test"
            className="btn-primary w-full sm:w-auto"
          >
            {busy ? 'Đang nộp…' : `Nộp bài (${answeredCount}/${test.questions.length})`}
          </button>
        </div>
      </div>
    </PageShell>
  );
}

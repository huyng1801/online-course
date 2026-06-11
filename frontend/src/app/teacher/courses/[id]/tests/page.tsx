'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { AuthGuard } from '@/components/auth-guard';
import { testsApi, type CreateQuestionInput } from '@/lib/api/tests';
import type { Test } from '@/types/api';

export default function TeacherTestsPage({ params }: { params: { id: string } }) {
  return (
    <AuthGuard roles={['TEACHER', 'ADMIN']}>
      <TestsContent courseId={params.id} />
    </AuthGuard>
  );
}

function TestsContent({ courseId }: { courseId: string }) {
  const mountedRef = useRef(true);
  const [tests, setTests] = useState<Test[]>([]);
  const [showForm, setShowForm] = useState(false);

  async function load() {
    const t = await testsApi.listByCourse(courseId);
    if (!mountedRef.current) return;
    setTests(t);
  }
  useEffect(() => {
    mountedRef.current = true;
    load().catch((e) => {
      const message = e instanceof Error ? e.message.toLowerCase() : '';
      if (message.includes('canceled') || message.includes('aborted')) return;
      toast.error(e instanceof Error ? e.message : 'Không tải được bài kiểm tra');
    });
    return () => {
      mountedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Bài kiểm tra</h1>
          <p className="mt-1 text-sm text-slate-500">
            Thiết kế bài kiểm tra chốt khóa để học viên hoàn thành trước khi mua gói chứng chỉ NFT.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/teacher/courses/${courseId}`} className="btn-secondary">
            ← Khóa học
          </Link>
          <button onClick={() => setShowForm((v) => !v)} className="btn-primary" data-testid="teacher-test-toggle-form">
            {showForm ? 'Đóng' : '+ Thêm bài kiểm tra'}
          </button>
        </div>
      </div>

      {showForm && (
        <CreateTestForm
          courseId={courseId}
          onCreated={() => {
            setShowForm(false);
            load();
          }}
        />
      )}

      {tests.length === 0 ? (
        <div className="card mt-6 border-dashed p-8 text-center">
          <p className="text-base font-semibold text-slate-700">Khóa học chưa có bài kiểm tra nào</p>
          <p className="mt-1 text-sm text-slate-500">Tạo bài kiểm tra đầu tiên để chốt điều kiện hoàn thành khóa học.</p>
          {!showForm && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="btn-primary mt-4"
              data-testid="teacher-test-empty-create"
            >
              + Tạo bài kiểm tra
            </button>
          )}
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {tests.map((t) => (
            <li key={t.id} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-slate-900">{t.title}</p>
                <span className="badge-blue">Đạt từ {t.passingScore}%</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{t.questions?.length ?? 0} câu hỏi trắc nghiệm</p>
            </li>
          ))}
        </ul>
      )}

      <section className="card mt-6 p-5">
        <h2 className="text-base font-semibold text-slate-900">Checklist chất lượng</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
          <li>Mỗi bài kiểm tra nên có tối thiểu 5 câu hỏi để đủ độ tin cậy.</li>
          <li>Nên đặt điểm đạt từ 70% trở lên cho khóa có chứng chỉ NFT.</li>
          <li>Câu hỏi cần bám sát nội dung bài học và tình huống thực tế.</li>
        </ul>
      </section>
    </div>
  );
}

function CreateTestForm({ courseId, onCreated }: { courseId: string; onCreated: () => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [passingScore, setPassingScore] = useState(70);
  const [questions, setQuestions] = useState<CreateQuestionInput[]>([
    { text: '', orderIndex: 0, answers: [{ text: '', isCorrect: true }, { text: '', isCorrect: false }] },
  ]);
  const [busy, setBusy] = useState(false);

  function updateQ(i: number, patch: Partial<CreateQuestionInput>) {
    setQuestions((arr) => arr.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));
  }
  function addQ() {
    setQuestions((arr) => [
      ...arr,
      { text: '', orderIndex: arr.length, answers: [{ text: '', isCorrect: true }, { text: '', isCorrect: false }] },
    ]);
  }
  function addA(qi: number) {
    setQuestions((arr) =>
      arr.map((q, i) => (i === qi ? { ...q, answers: [...q.answers, { text: '', isCorrect: false }] } : q)),
    );
  }
  function setCorrect(qi: number, ai: number) {
    setQuestions((arr) =>
      arr.map((q, i) =>
        i === qi ? { ...q, answers: q.answers.map((a, j) => ({ ...a, isCorrect: j === ai })) } : q,
      ),
    );
  }
  function setAText(qi: number, ai: number, text: string) {
    setQuestions((arr) =>
      arr.map((q, i) =>
        i === qi ? { ...q, answers: q.answers.map((a, j) => (j === ai ? { ...a, text } : a)) } : q,
      ),
    );
  }

  async function submit() {
    if (!title || questions.some((q) => !q.text || q.answers.some((a) => !a.text))) {
      toast.error('Vui lòng điền đủ tiêu đề, câu hỏi và đáp án');
      return;
    }
    setBusy(true);
    try {
      await testsApi.create({ courseId, title, description, passingScore, questions });
      toast.success('Đã tạo bài kiểm tra');
      onCreated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card mt-6 space-y-4 p-6" data-testid="teacher-create-test-form">
      <div>
        <label className="label">Tiêu đề</label>
        <input className="input" data-testid="teacher-test-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div>
        <label className="label">Mô tả</label>
        <textarea className="input" data-testid="teacher-test-description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="w-32">
        <label className="label">Điểm đạt</label>
        <input
          type="number"
          className="input"
          data-testid="teacher-test-passing-score"
          value={passingScore}
          min={0}
          max={100}
          onChange={(e) => setPassingScore(Number(e.target.value))}
        />
      </div>

      <div className="space-y-4">
        {questions.map((q, qi) => (
          <div key={qi} className="rounded-xl border border-slate-100 p-4" data-testid={`teacher-test-question-${qi}`}>
            <label className="label">Câu hỏi {qi + 1}</label>
            <input
              className="input"
              data-testid={`teacher-test-question-input-${qi}`}
              value={q.text}
              onChange={(e) => updateQ(qi, { text: e.target.value })}
            />
            <div className="mt-3 space-y-2">
              {q.answers.map((a, ai) => (
                <div key={ai} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`correct-${qi}`}
                    data-testid={`teacher-test-correct-${qi}-${ai}`}
                    checked={a.isCorrect}
                    onChange={() => setCorrect(qi, ai)}
                  />
                  <input
                    className="input flex-1"
                    placeholder={`Đáp án ${ai + 1}`}
                    data-testid={`teacher-test-answer-input-${qi}-${ai}`}
                    value={a.text}
                    onChange={(e) => setAText(qi, ai, e.target.value)}
                  />
                </div>
              ))}
              <button type="button" className="btn-ghost" data-testid={`teacher-test-add-answer-${qi}`} onClick={() => addA(qi)}>
                + Thêm đáp án
              </button>
            </div>
          </div>
        ))}
        <button type="button" className="btn-secondary" data-testid="teacher-test-add-question" onClick={addQ}>
          + Thêm câu hỏi
        </button>
      </div>

      <button onClick={submit} disabled={busy} className="btn-primary" data-testid="teacher-test-submit">
        {busy ? 'Đang tạo…' : 'Tạo bài kiểm tra'}
      </button>
    </div>
  );
}

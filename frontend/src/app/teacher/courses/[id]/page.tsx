'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { AuthGuard } from '@/components/auth-guard';
import { VideoUploader } from '@/components/video-uploader';
import { coursesApi } from '@/lib/api/courses';
import { lessonsApi } from '@/lib/api/lessons';
import { useAuthStore } from '@/lib/auth/store';
import { labelCourseStatus, labelLessonAssetStatus } from '@/lib/enum-labels';
import type { Course, Lesson } from '@/types/api';
import { courseSchema, type CourseInput, lessonSchema, type LessonInput } from '@/lib/validations';

export default function EditCoursePage({ params }: { params: { id: string } }) {
  return (
    <AuthGuard roles={['TEACHER', 'ADMIN']}>
      <EditContent id={params.id} />
    </AuthGuard>
  );
}

function EditContent({ id }: { id: string }) {
  const mountedRef = useRef(true);
  const user = useAuthStore((state) => state.user);
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const canAutoApprove = Boolean(user?.role === 'ADMIN' || user?.autoApproveCourses);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CourseInput>({
    resolver: zodResolver(courseSchema),
  });

  async function load() {
    const c = await coursesApi.getById(id);
    if (!mountedRef.current) return;
    setCourse(c);
    reset({
      title: c.title,
      slug: c.slug,
      description: c.description,
      thumbnailUrl: c.thumbnailUrl ?? '',
      price: Number(c.price),
    });
    const ls = await lessonsApi.listByCourse(id);
    if (!mountedRef.current) return;
    setLessons(ls);
  }

  useEffect(() => {
    mountedRef.current = true;
    load().catch((e) => {
      const message = e instanceof Error ? e.message.toLowerCase() : '';
      if (message.includes('canceled') || message.includes('aborted')) return;
      toast.error(e instanceof Error ? e.message : 'Không tải được khóa học');
    });
    return () => {
      mountedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function persist(values: CourseInput) {
    return coursesApi.update(id, {
      title: values.title,
      slug: values.slug || undefined,
      description: values.description,
      thumbnailUrl: values.thumbnailUrl || undefined,
      price: values.price,
    });
  }

  async function onSave(values: CourseInput) {
    setSaving(true);
    try {
      const updated = await persist(values);
      setCourse(updated);
      toast.success('Đã lưu thay đổi khóa học');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  }

  async function onSubmitForReview(values: CourseInput) {
    setSubmitting(true);
    try {
      await persist(values);
      const updated = await coursesApi.submitForReview(id);
      setCourse(updated);
      toast.success(canAutoApprove ? 'Đã xuất bản khóa học ngay lập tức' : 'Đã gửi khóa học vào hàng chờ duyệt');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể gửi duyệt khóa học');
    } finally {
      setSubmitting(false);
    }
  }

  if (!course) return <div className="p-10">Đang tải…</div>;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Sửa khóa học</h1>
          <p className="mt-1 text-sm text-slate-500">
            Trạng thái hiện tại: <span className="font-medium text-slate-900">{labelCourseStatus(course.status)}</span>
          </p>
        </div>
        <Link href={`/teacher/courses/${id}/tests`} className="btn-secondary">
          Quản lý bài kiểm tra
        </Link>
      </div>

      <TrustBanner courseStatus={course.status} canAutoApprove={canAutoApprove} />

      <form onSubmit={handleSubmit(onSave)} className="card mt-6 space-y-4 p-6" data-testid="edit-course-form">
        <Field label="Tiêu đề" error={errors.title?.message}>
          <input className="input" data-testid="edit-course-title" {...register('title')} />
        </Field>
        <Field label="Đường dẫn tĩnh (slug)" error={errors.slug?.message}>
          <input className="input" data-testid="edit-course-slug" {...register('slug')} />
        </Field>
        <Field label="Mô tả" error={errors.description?.message}>
          <textarea rows={6} className="input" data-testid="edit-course-description" {...register('description')} />
        </Field>
        <Field label="Ảnh đại diện (URL hoặc đường dẫn /demo/...)" error={errors.thumbnailUrl?.message}>
          <input
            className="input"
            placeholder="Ví dụ: /demo/course-thumbnails/blockchain-foundation.svg"
            data-testid="edit-course-thumbnail"
            {...register('thumbnailUrl')}
          />
        </Field>
        <Field label="Giá (VND)" error={errors.price?.message}>
          <input type="number" min={0} step="0.01" className="input" data-testid="edit-course-price" {...register('price')} />
        </Field>
        <div className="flex flex-wrap gap-3">
          <button className="btn-secondary" data-testid="edit-course-submit" disabled={saving || submitting}>
            {saving ? 'Đang lưu…' : 'Lưu thay đổi'}
          </button>
          <button
            type="button"
            className="btn-primary"
            data-testid="edit-course-submit-review"
            disabled={saving || submitting}
            onClick={() => void handleSubmit(onSubmitForReview)()}
          >
            {submitting
              ? 'Đang xử lý…'
              : canAutoApprove
                ? 'Xuất bản ngay'
                : 'Gửi duyệt'}
          </button>
        </div>
      </form>

      <h2 className="mt-10 text-xl font-semibold">Bài học</h2>
      <LessonsManager course={course} lessons={lessons} onChanged={load} />
    </div>
  );
}

function LessonsManager({
  course,
  lessons,
  onChanged,
}: {
  course: Course;
  lessons: Lesson[];
  onChanged: () => void;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LessonInput>({
    resolver: zodResolver(lessonSchema),
  });
  const [editing, setEditing] = useState<Lesson | null>(null);

  async function onSubmit(values: LessonInput) {
    try {
      await lessonsApi.create({
        courseId: course.id,
        title: values.title,
        description: values.description || undefined,
        orderIndex: values.orderIndex ?? lessons.length,
      });
      toast.success('Đã thêm bài học');
      reset({ title: '', description: '', orderIndex: undefined });
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi');
    }
  }

  async function onDelete(id: string) {
    if (!confirm('Xóa bài học này?')) return;
    await lessonsApi.remove(id);
    onChanged();
  }

  async function attachVideo(id: string, result: import('@/lib/api/media').CloudinaryUploadResult) {
    await lessonsApi.attachVideo(id, {
      publicId: result.public_id,
      secureUrl: result.secure_url,
      thumbnailUrl: result.thumbnail_url,
      durationSeconds: result.duration ? Math.round(result.duration) : undefined,
      format: result.format,
      bytes: result.bytes,
    });
    toast.success('Đã gắn video vào bài học');
    setEditing(null);
    onChanged();
  }

  return (
    <div className="mt-4 space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
        Nếu khóa học đang xuất bản và tài khoản chưa bật tự duyệt, việc thay đổi mô tả bài học hoặc video sẽ đưa khóa về trạng thái chờ duyệt.
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-3 p-4" data-testid="lesson-create-form">
        <div className="grid gap-3 sm:grid-cols-[1.4fr,0.6fr]">
          <div>
            <label className="label">Tiêu đề bài học</label>
            <input className="input" data-testid="lesson-create-title" {...register('title')} />
            {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>}
          </div>
          <div>
            <label className="label">Thứ tự</label>
            <input type="number" min={0} className="input" data-testid="lesson-create-order" {...register('orderIndex')} />
          </div>
        </div>
        <div>
          <label className="label">Mô tả bài học</label>
          <textarea rows={3} className="input" data-testid="lesson-create-description" {...register('description')} />
        </div>
        <button className="btn-primary w-full sm:w-auto" data-testid="lesson-create-submit">
          + Thêm bài
        </button>
      </form>

      <ul className="space-y-2">
        {lessons.map((lesson) => (
          <li key={lesson.id} className="card p-4" data-testid={`lesson-row-${lesson.id}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">
                  {lesson.orderIndex}. {lesson.title}
                </p>
                <p className="text-xs text-slate-500">
                  {labelLessonAssetStatus(lesson.assetStatus)} {lesson.videoUrl ? '· có video' : '· chưa có video'}
                </p>
                {lesson.description ? (
                  <p className="mt-2 text-sm text-slate-600">{lesson.description}</p>
                ) : null}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setEditing(editing?.id === lesson.id ? null : lesson)}
                  className="btn-secondary"
                  data-testid={`lesson-upload-${lesson.id}`}
                >
                  {editing?.id === lesson.id ? 'Đóng' : 'Tải video'}
                </button>
                <button onClick={() => onDelete(lesson.id)} className="btn-danger" data-testid={`lesson-delete-${lesson.id}`}>
                  Xóa
                </button>
              </div>
            </div>
            {editing?.id === lesson.id && (
              <div className="mt-4">
                <VideoUploader
                  publicIdHint={`${course.id}-${lesson.id}`}
                  onUploaded={(result) => attachVideo(lesson.id, result)}
                />
              </div>
            )}
            {lesson.videoUrl && (
              <p className="mt-3 break-all text-xs text-slate-500">Liên kết video: {lesson.videoUrl}</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function TrustBanner({
  courseStatus,
  canAutoApprove,
}: {
  courseStatus: Course['status'];
  canAutoApprove: boolean;
}) {
  const user = useAuthStore((state) => state.user);

  if (!user) return null;

  const baseClass =
    courseStatus === 'PENDING_REVIEW'
      ? 'border-amber-200 bg-amber-50 text-amber-900'
      : canAutoApprove
        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
        : 'border-sky-200 bg-sky-50 text-sky-900';

  return (
    <div className={`mt-4 rounded-2xl border p-4 text-sm ${baseClass}`}>
      {courseStatus === 'PENDING_REVIEW'
        ? 'Khóa học đang ở hàng chờ duyệt nên chưa hiển thị công khai. Hãy hoàn thiện nội dung rồi đợi quản trị viên phê duyệt.'
        : canAutoApprove
          ? 'Tài khoản của bạn đang bật tự duyệt. Khi cần, bạn có thể xuất bản hoặc xuất bản lại khóa học ngay.'
          : 'Tài khoản của bạn vẫn dùng quy trình kiểm duyệt thủ công. Thay đổi mô tả khóa học hoặc video có thể đưa khóa về trạng thái chờ duyệt.'}
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}

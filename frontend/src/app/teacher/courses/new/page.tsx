'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';

import { AuthGuard } from '@/components/auth-guard';
import { coursesApi } from '@/lib/api/courses';
import { useAuthStore } from '@/lib/auth/store';
import { courseSchema, type CourseInput } from '@/lib/validations';

type SubmitMode = 'draft' | 'submit';

export default function NewCoursePage() {
  return (
    <AuthGuard roles={['TEACHER', 'ADMIN']}>
      <NewCourseForm />
    </AuthGuard>
  );
}

function NewCourseForm() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [busy, setBusy] = useState(false);
  const [submitMode, setSubmitMode] = useState<SubmitMode>('draft');
  const canAutoApprove = Boolean(user?.role === 'ADMIN' || user?.autoApproveCourses);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CourseInput>({
    resolver: zodResolver(courseSchema),
    defaultValues: { price: 0 },
  });

  async function onSubmit(values: CourseInput) {
    setBusy(true);
    try {
      const created = await coursesApi.create({
        title: values.title,
        slug: values.slug || undefined,
        description: values.description,
        thumbnailUrl: values.thumbnailUrl || undefined,
        price: values.price,
      });

      if (submitMode === 'submit') {
        await coursesApi.submitForReview(created.id);
      }

      toast.success(
        submitMode === 'submit'
          ? canAutoApprove
            ? 'Đã tạo khóa học và xuất bản ngay'
            : 'Đã tạo khóa học và gửi vào hàng chờ duyệt'
          : 'Đã tạo khóa học ở dạng bản nháp',
      );
      router.push(`/teacher/courses/${created.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Tạo thất bại');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Tạo khóa học mới</h1>
      <TrustBanner canAutoApprove={canAutoApprove} />
      <form onSubmit={handleSubmit(onSubmit)} className="card mt-6 space-y-4 p-6" data-testid="new-course-form">
        <Field label="Tiêu đề" error={errors.title?.message}>
          <input className="input" data-testid="new-course-title" {...register('title')} />
        </Field>
        <Field label="Đường dẫn tĩnh (slug, tùy chọn)" error={errors.slug?.message}>
          <input className="input" data-testid="new-course-slug" {...register('slug')} />
        </Field>
        <Field label="Mô tả" error={errors.description?.message}>
          <textarea rows={6} className="input" data-testid="new-course-description" {...register('description')} />
        </Field>
        <Field label="Ảnh đại diện (URL hoặc đường dẫn /demo/...)" error={errors.thumbnailUrl?.message}>
          <input
            className="input"
            placeholder="Ví dụ: /demo/course-thumbnails/blockchain-foundation.svg"
            data-testid="new-course-thumbnail"
            {...register('thumbnailUrl')}
          />
        </Field>
        <Field label="Giá khóa học (VND)" error={errors.price?.message}>
          <input type="number" min={0} step="0.01" className="input" data-testid="new-course-price" {...register('price')} />
        </Field>

        <div className="flex flex-wrap gap-3">
          <button
            className="btn-secondary"
            type="submit"
            data-testid="new-course-save-draft"
            disabled={busy}
            onClick={() => setSubmitMode('draft')}
          >
            {busy && submitMode === 'draft' ? 'Đang lưu…' : 'Lưu nháp'}
          </button>
          <button
            className="btn-primary"
            type="submit"
            data-testid="new-course-submit"
            disabled={busy}
            onClick={() => setSubmitMode('submit')}
          >
            {busy && submitMode === 'submit'
              ? 'Đang xử lý…'
              : canAutoApprove
                ? 'Xuất bản ngay'
                : 'Gửi duyệt'}
          </button>
        </div>
      </form>
    </div>
  );
}

function TrustBanner({ canAutoApprove }: { canAutoApprove: boolean }) {
  const user = useAuthStore((state) => state.user);

  if (!user) return null;

  if (!user.isInstructorVerified && user.role !== 'ADMIN') {
    return (
      <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Tài khoản giảng viên của bạn chưa được xác thực. Khóa học mới sẽ luôn đi vào hàng chờ duyệt trước khi hiển thị công khai.
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
      {canAutoApprove
        ? 'Tài khoản của bạn đang bật tự duyệt. Sau khi hoàn tất nội dung, bạn có thể xuất bản khóa học ngay.'
        : 'Tài khoản đã được xác thực. Bạn vẫn cần gửi khóa học cho quản trị viên kiểm duyệt trước khi xuất bản.'}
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

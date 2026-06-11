'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';

import { AuthGuard } from '@/components/auth-guard';
import { authApi } from '@/lib/api/auth';
import { useAuthStore } from '@/lib/auth/store';
import { labelUserRole } from '@/lib/enum-labels';

export default function ProfilePage() {
  return (
    <AuthGuard>
      <ProfileContent />
    </AuthGuard>
  );
}

function ProfileContent() {
  const user = useAuthStore((state) => state.user)!;
  const setUser = useAuthStore((state) => state.setUser);
  const [refreshing, setRefreshing] = useState(false);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const me = await authApi.me();
      setUser(me);
      toast.success('Đã làm mới hồ sơ');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không tải lại được hồ sơ');
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900">Hồ sơ cá nhân</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Xem nhanh thông tin tài khoản, quyền truy cập và các lối tắt đến khu vực học tập của bạn.
          </p>
        </div>
        <button onClick={handleRefresh} disabled={refreshing} className="btn-secondary" data-testid="profile-refresh">
          {refreshing ? 'Đang làm mới...' : 'Làm mới hồ sơ'}
        </button>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="card p-6">
          <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Tài khoản</p>
              <h2 className="mt-1 text-2xl font-semibold text-slate-900">{user.fullName}</h2>
              <p className="mt-1 text-sm text-slate-500">{user.email}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="badge-blue">{labelUserRole(user.role)}</span>
              <span className={user.isActive ? 'badge-green' : 'badge-red'}>
                {user.isActive ? 'Đang hoạt động' : 'Tạm khóa'}
              </span>
              {user.role === 'TEACHER' && user.isInstructorVerified ? (
                <span className="badge-green">Giảng viên đã xác thực</span>
              ) : null}
              {user.role === 'TEACHER' && user.autoApproveCourses ? (
                <span className="badge-blue">Tự duyệt</span>
              ) : null}
            </div>
          </div>

          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <ProfileField
              label="Mã người dùng"
              value={user.id}
              mono
            />
            <ProfileField label="Vai trò hệ thống" value={labelUserRole(user.role)} />
            {user.role === 'TEACHER' ? (
              <ProfileField
                label="Trạng thái xác thực"
                value={
                  user.isInstructorVerified
                    ? user.autoApproveCourses
                      ? 'Đã xác thực, đang bật tự duyệt'
                      : 'Đã xác thực, duyệt thủ công'
                    : 'Chưa xác thực'
                }
              />
            ) : null}
            <ProfileField label="Ngày tạo" value={formatDate(user.createdAt)} />
            <ProfileField label="Cập nhật gần nhất" value={formatDate(user.updatedAt)} />
            {user.role === 'TEACHER' && user.instructorVerificationNote ? (
              <ProfileField label="Ghi chú xác thực" value={user.instructorVerificationNote} />
            ) : null}
          </dl>
        </section>

        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="text-lg font-semibold text-slate-900">Lối tắt</h2>
            <div className="mt-4 grid gap-3">
              <QuickLink href="/dashboard" title="Tổng quan" hint="Theo dõi tiến độ học tập và chứng chỉ." />
              <QuickLink href="/my-courses" title="Khóa học của tôi" hint="Tiếp tục các khóa bạn đã đăng ký." />
              <QuickLink href="/wishlist" title="Danh sách yêu thích" hint="Các khóa học bạn muốn học hoặc mua sau." />
              <QuickLink href="/my-certificates" title="Chứng chỉ" hint="Xem mã chứng chỉ và trạng thái on-chain." />
              {user.role === 'TEACHER' ? (
                <QuickLink href="/teacher/courses" title="Khu vực giảng viên" hint="Quản lý khóa học, bài học và bài kiểm tra." />
              ) : null}
              {user.role === 'TEACHER' ? (
                <QuickLink href="/teacher/analytics" title="Phân tích giảng viên" hint="Theo dõi doanh thu, tiến độ học viên, rating và điểm test." />
              ) : null}
              {user.role === 'ADMIN' ? (
                <QuickLink href="/admin" title="Quản trị hệ thống" hint="Theo dõi người dùng, khóa học và thống kê." />
              ) : null}
            </div>
          </section>

          <section className="card p-6">
            <h2 className="text-lg font-semibold text-slate-900">Quyền hiện tại</h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li>Truy cập khu vực học tập cá nhân, khóa học và chứng chỉ của riêng bạn.</li>
              <li>
                {user.role === 'TEACHER' || user.role === 'ADMIN'
                  ? 'Có quyền tạo, cập nhật khóa học và quản lý bài học kèm video Cloudinary.'
                  : 'Có thể mua hoặc đăng ký khóa học, học bài và làm bài kiểm tra.'}
              </li>
              <li>
                {user.role === 'ADMIN'
                  ? 'Có quyền quản trị người dùng, duyệt khóa học và xem tổng quan toàn hệ thống.'
                  : 'Các thao tác quản trị chỉ khả dụng với tài khoản quản trị viên.'}
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function ProfileField({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className={`mt-2 text-sm text-slate-900 ${mono ? 'font-mono break-all' : ''}`}>{value}</dd>
    </div>
  );
}

function QuickLink({ href, title, hint }: { href: string; title: string; hint: string }) {
  return (
    <Link href={href} className="rounded-2xl border border-slate-100 px-4 py-4 transition hover:border-brand-200 hover:bg-brand-50/40">
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{hint}</p>
    </Link>
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleString('vi-VN');
}

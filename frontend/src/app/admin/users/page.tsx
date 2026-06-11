'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { AuthGuard } from '@/components/auth-guard';
import { adminApi } from '@/lib/api/admin';
import type { User, UserRole } from '@/types/api';

type TrustDraft = {
  isInstructorVerified: boolean;
  autoApproveCourses: boolean;
  verificationNote: string;
};

export default function AdminUsersPage() {
  return (
    <AuthGuard roles={['ADMIN']}>
      <Content />
    </AuthGuard>
  );
}

function Content() {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [role, setRole] = useState<UserRole | ''>('');
  const [trustDrafts, setTrustDrafts] = useState<Record<string, TrustDraft>>({});
  const [savingTrustId, setSavingTrustId] = useState<string | null>(null);

  async function load() {
    const { data } = await adminApi.listUsers({
      limit: 50,
      search: submitted || undefined,
      role: (role || undefined) as UserRole | undefined,
    });
    setUsers(data);
    setTrustDrafts(
      Object.fromEntries(
        data.map((user) => [
          user.id,
          {
            isInstructorVerified: Boolean(user.isInstructorVerified),
            autoApproveCourses: Boolean(user.autoApproveCourses),
            verificationNote: user.instructorVerificationNote ?? '',
          },
        ]),
      ),
    );
  }
  useEffect(() => {
    load().catch(() => setUsers([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted, role]);

  async function setUserRole(id: string, nextRole: UserRole) {
    try {
      await adminApi.setUserRole(id, nextRole);
      toast.success('Đã cập nhật vai trò');
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi');
    }
  }

  async function toggleActive(user: User) {
    try {
      if (user.isActive) await adminApi.deactivate(user.id);
      else await adminApi.activate(user.id);
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi');
    }
  }

  async function saveTrust(user: User) {
    if (user.role !== 'TEACHER') return;
    const draft = trustDrafts[user.id];
    if (!draft) return;
    setSavingTrustId(user.id);
    try {
      await adminApi.updateInstructorTrust(user.id, draft);
      toast.success('Đã cập nhật xác thực giảng viên');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi');
    } finally {
      setSavingTrustId(null);
    }
  }

  function updateTrustDraft(userId: string, patch: Partial<TrustDraft>) {
    setTrustDrafts((current) => {
      const base = current[userId] ?? {
        isInstructorVerified: false,
        autoApproveCourses: false,
        verificationNote: '',
      };
      const next = { ...base, ...patch };
      if (!next.isInstructorVerified) {
        next.autoApproveCourses = false;
      }
      return { ...current, [userId]: next };
    });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Người dùng</h1>
      <p className="mt-2 text-sm text-slate-500">
        Tìm kiếm, lọc theo vai trò, cập nhật quyền truy cập, trạng thái tài khoản và độ tin cậy giảng viên.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(search.trim());
        }}
        className="mt-4 flex flex-wrap gap-2"
        data-testid="admin-users-filter-form"
      >
        <input className="input w-full sm:w-64" data-testid="admin-users-search" placeholder="Tìm kiếm…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input w-full sm:w-40" data-testid="admin-users-role-filter" value={role} onChange={(e) => setRole(e.target.value as UserRole | '')}>
          <option value="">Tất cả vai trò</option>
          <option value="LEARNER">Học viên</option>
          <option value="TEACHER">Giảng viên</option>
          <option value="ADMIN">Quản trị viên</option>
        </select>
        <button className="btn-primary" data-testid="admin-users-apply">Áp dụng</button>
      </form>

      <div className="mt-6 space-y-3 md:hidden">
        {users.map((user) => (
          <article key={user.id} className="card p-4" data-testid={`admin-user-card-${user.id}`}>
            <p className="text-base font-semibold text-slate-900">{user.fullName}</p>
            <p className="mt-1 break-all text-xs text-slate-500">{user.email}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className={user.isActive ? 'badge-green' : 'badge-red'}>
                {user.isActive ? 'Đang hoạt động' : 'Đã vô hiệu'}
              </span>
              {user.role === 'TEACHER' && user.isInstructorVerified ? <span className="badge-green">Đã xác thực</span> : null}
              {user.role === 'TEACHER' && user.autoApproveCourses ? <span className="badge-blue">Tự duyệt</span> : null}
            </div>
            <label className="mt-3 block">
              <span className="label">Vai trò</span>
              <select
                className="input"
                data-testid={`admin-user-role-mobile-${user.id}`}
                value={user.role}
                onChange={(e) => setUserRole(user.id, e.target.value as UserRole)}
              >
                <option value="LEARNER">Học viên</option>
                <option value="TEACHER">Giảng viên</option>
                <option value="ADMIN">Quản trị viên</option>
              </select>
            </label>
            <button
              onClick={() => toggleActive(user)}
              className="btn-secondary mt-3 w-full"
              data-testid={`admin-user-toggle-mobile-${user.id}`}
            >
              {user.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}
            </button>
            {user.role === 'TEACHER' ? (
              <TrustEditor
                user={user}
                draft={trustDrafts[user.id]}
                saving={savingTrustId === user.id}
                onChange={updateTrustDraft}
                onSave={saveTrust}
                mobile
              />
            ) : null}
          </article>
        ))}
      </div>

      <div className="card mt-6 hidden overflow-hidden md:block">
        <table className="min-w-full divide-y divide-slate-100 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Tên</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Vai trò</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Độ tin cậy giảng viên</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user.id} data-testid={`admin-user-row-${user.id}`}>
                <td className="px-4 py-3 font-medium">{user.fullName}</td>
                <td className="px-4 py-3">{user.email}</td>
                <td className="px-4 py-3">
                  <select
                    className="input w-32"
                    data-testid={`admin-user-role-${user.id}`}
                    value={user.role}
                    onChange={(e) => setUserRole(user.id, e.target.value as UserRole)}
                  >
                    <option value="LEARNER">Học viên</option>
                    <option value="TEACHER">Giảng viên</option>
                    <option value="ADMIN">Quản trị viên</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  <span className={user.isActive ? 'badge-green' : 'badge-red'}>
                    {user.isActive ? 'Đang hoạt động' : 'Đã vô hiệu'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {user.role === 'TEACHER' ? (
                    <TrustEditor
                      user={user}
                      draft={trustDrafts[user.id]}
                      saving={savingTrustId === user.id}
                      onChange={updateTrustDraft}
                      onSave={saveTrust}
                    />
                  ) : (
                    <span className="text-xs text-slate-400">Chỉ áp dụng cho giảng viên</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => toggleActive(user)} className="btn-secondary" data-testid={`admin-user-toggle-${user.id}`}>
                    {user.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TrustEditor({
  user,
  draft,
  saving,
  onChange,
  onSave,
  mobile = false,
}: {
  user: User;
  draft?: TrustDraft;
  saving: boolean;
  onChange: (userId: string, patch: Partial<TrustDraft>) => void;
  onSave: (user: User) => Promise<void>;
  mobile?: boolean;
}) {
  const current = draft ?? {
    isInstructorVerified: Boolean(user.isInstructorVerified),
    autoApproveCourses: Boolean(user.autoApproveCourses),
    verificationNote: user.instructorVerificationNote ?? '',
  };

  return (
    <div className={mobile ? 'mt-4 rounded-2xl border border-slate-200 p-3' : 'min-w-[320px] rounded-2xl border border-slate-200 p-3'}>
      <div className="flex flex-wrap gap-2">
        {current.isInstructorVerified ? <span className="badge-green">Đã xác thực</span> : <span className="badge-slate">Chưa xác thực</span>}
        {current.autoApproveCourses ? <span className="badge-blue">Tự duyệt</span> : <span className="badge-slate">Duyệt thủ công</span>}
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={current.isInstructorVerified}
          data-testid={`admin-user-verified-${user.id}`}
          onChange={(e) => onChange(user.id, { isInstructorVerified: e.target.checked })}
        />
        Xác thực giảng viên
      </label>
      <label className="mt-2 flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={current.autoApproveCourses}
          disabled={!current.isInstructorVerified}
          data-testid={`admin-user-auto-approve-${user.id}`}
          onChange={(e) => onChange(user.id, { autoApproveCourses: e.target.checked })}
        />
        Bật tự duyệt khóa học
      </label>
      <label className="mt-3 block">
        <span className="label">Ghi chú xác thực</span>
        <textarea
          rows={3}
          className="input"
          value={current.verificationNote}
          data-testid={`admin-user-note-${user.id}`}
          onChange={(e) => onChange(user.id, { verificationNote: e.target.value })}
          placeholder="Nêu rõ căn cứ xác thực, phạm vi tự duyệt hoặc lưu ý kiểm duyệt."
        />
      </label>
      <button
        className="btn-primary mt-3 w-full"
        data-testid={`admin-user-trust-save-${user.id}`}
        disabled={saving}
        onClick={() => void onSave(user)}
      >
        {saving ? 'Đang lưu…' : 'Lưu xác thực'}
      </button>
    </div>
  );
}

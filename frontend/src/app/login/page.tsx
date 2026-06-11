'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';

import { authApi } from '@/lib/api/auth';
import { useAuthStore } from '@/lib/auth/store';
import { loginSchema, type LoginInput } from '@/lib/validations';

export default function LoginPage() {
  const setSession = useAuthStore((s) => s.setSession);
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginInput) {
    setLoading(true);
    try {
      const res = await authApi.login(values);
      setSession(res.user, res.tokens);
      toast.success('Đăng nhập thành công');
      router.push('/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-8">
        <h1 className="text-2xl font-semibold text-slate-900">Đăng nhập</h1>
        <p className="mt-1 text-sm text-slate-500">Truy cập khóa học và chứng chỉ của bạn.</p>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" data-testid="login-form">
          <div>
            <label className="label">Email</label>
            <input className="input" data-testid="login-email" {...register('email')} />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>
          <div>
            <label className="label">Mật khẩu</label>
            <input type="password" className="input" data-testid="login-password" {...register('password')} />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
            )}
          </div>
          <button type="submit" className="btn-primary w-full" data-testid="login-submit" disabled={loading}>
            {loading ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-500">
          Chưa có tài khoản?{' '}
          <Link href="/register" className="font-medium text-brand-600 hover:underline">
            Đăng ký
          </Link>
        </p>
      </div>
    </div>
  );
}

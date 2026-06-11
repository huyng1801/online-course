'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';

import { authApi } from '@/lib/api/auth';
import { useAuthStore } from '@/lib/auth/store';
import { registerSchema, type RegisterInput } from '@/lib/validations';

export default function RegisterPage() {
  const setSession = useAuthStore((s) => s.setSession);
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  });

  async function onSubmit(values: RegisterInput) {
    setLoading(true);
    try {
      const res = await authApi.register(values);
      setSession(res.user, res.tokens);
      toast.success('Tạo tài khoản thành công');
      router.push('/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Đăng ký thất bại');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-8">
        <h1 className="text-2xl font-semibold text-slate-900">Tạo tài khoản</h1>
        <p className="mt-1 text-sm text-slate-500">Đăng ký để bắt đầu học và nhận chứng chỉ.</p>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" data-testid="register-form">
          <div>
            <label className="label">Họ và tên</label>
            <input className="input" data-testid="register-full-name" {...register('fullName')} />
            {errors.fullName && (
              <p className="mt-1 text-xs text-rose-600">{errors.fullName.message}</p>
            )}
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input" data-testid="register-email" {...register('email')} />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>
          <div>
            <label className="label">Mật khẩu</label>
            <input type="password" className="input" data-testid="register-password" {...register('password')} />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
            )}
          </div>
          <button type="submit" className="btn-primary w-full" data-testid="register-submit" disabled={loading}>
            {loading ? 'Đang tạo…' : 'Đăng ký'}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-500">
          Đã có tài khoản?{' '}
          <Link href="/login" className="font-medium text-brand-600 hover:underline">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}

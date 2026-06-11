'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function CertificateVerifyEntry() {
  const [value, setValue] = useState('');
  const [mode, setMode] = useState<'hash' | 'code'>('hash');
  const router = useRouter();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = value.trim();
    if (!v) return;
    router.push(`/certificates/verify/${mode}/${encodeURIComponent(v)}`);
  }

  return (
    <div className="section-shell py-12">
      <div className="glass-card mx-auto max-w-2xl p-8 sm:p-10">
        <p className="text-xs uppercase tracking-[0.18em] text-brand-700">Xác minh công khai</p>
        <h1 className="mt-2 font-[var(--font-display)] text-3xl font-bold text-slate-900">Xác minh chứng chỉ NFT</h1>
        <p className="mt-2 text-sm text-slate-600">
          Nhập mã chứng chỉ hoặc hash blockchain để kiểm tra tính xác thực, dữ liệu on-chain và bằng chứng cho nhà tuyển dụng.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4" data-testid="certificate-verify-entry-form">
          <div className="flex flex-wrap gap-2 text-sm">
            <button
              type="button"
              onClick={() => setMode('hash')}
              className={mode === 'hash' ? 'btn-primary' : 'btn-secondary'}
              data-testid="verify-mode-hash"
            >
              Theo hash
            </button>
            <button
              type="button"
              onClick={() => setMode('code')}
              className={mode === 'code' ? 'btn-primary' : 'btn-secondary'}
              data-testid="verify-mode-code"
            >
              Theo mã chứng chỉ
            </button>
          </div>
          <input
            className="input"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={mode === 'hash' ? '0x… (64 ký tự hex)' : 'CERT-NFT-...'}
            data-testid="verify-value-input"
          />
          <button type="submit" className="btn-primary w-full" data-testid="verify-submit">
            Xác minh ngay
          </button>
        </form>
      </div>
    </div>
  );
}

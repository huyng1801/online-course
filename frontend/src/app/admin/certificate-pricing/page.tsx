'use client';

import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { AuthGuard } from '@/components/auth-guard';
import { adminApi } from '@/lib/api/admin';
import { CERTIFICATE_TIER_LABELS, labelCertificateTier } from '@/lib/enum-labels';
import type { CertificateTier, CertificateTierPricing } from '@/types/api';
import { formatPrice } from '@/lib/utils';

const TIER_OPTIONS: CertificateTier[] = ['STANDARD', 'PRO', 'EMPLOYER_VERIFY'];

const emptyForm = {
  tier: 'STANDARD' as CertificateTier,
  label: '',
  price: 99000,
  currency: 'VND',
  featuresText: '',
  sortOrder: 1,
  isActive: true,
};

export default function AdminCertificatePricingPage() {
  return (
    <AuthGuard roles={['ADMIN']}>
      <Content />
    </AuthGuard>
  );
}

function Content() {
  const [items, setItems] = useState<CertificateTierPricing[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const usedTiers = useMemo(() => new Set(items.map((item) => item.tier)), [items]);

  async function load() {
    setLoading(true);
    try {
      const data = await adminApi.listCertificatePricing({ includeInactive: true });
      setItems(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được gói giá');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  function startEdit(item: CertificateTierPricing) {
    setEditingId(item.id ?? null);
    setForm({
      tier: item.tier,
      label: item.label,
      price: Number(item.price),
      currency: item.currency || 'VND',
      featuresText: item.features.join('\n'),
      sortOrder: item.sortOrder ?? 0,
      isActive: item.isActive ?? true,
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const features = form.featuresText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (!form.label.trim()) {
      toast.error('Vui lòng nhập tên gói');
      return;
    }
    if (features.length === 0) {
      toast.error('Vui lòng nhập ít nhất một tính năng');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await adminApi.updateCertificatePricing(editingId, {
          tier: form.tier,
          label: form.label.trim(),
          price: Number(form.price),
          currency: form.currency.trim().toUpperCase(),
          features,
          sortOrder: Number(form.sortOrder),
          isActive: form.isActive,
        });
        toast.success('Đã cập nhật gói');
      } else {
        await adminApi.createCertificatePricing({
          tier: form.tier,
          label: form.label.trim(),
          price: Number(form.price),
          currency: form.currency.trim().toUpperCase(),
          features,
          sortOrder: Number(form.sortOrder),
          isActive: form.isActive,
        });
        toast.success('Đã tạo gói');
      }

      await load();
      resetForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu gói thất bại');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: CertificateTierPricing) {
    if (!item.id) {
      toast.error('Gói này không có ID hợp lệ để xóa');
      return;
    }
    if (!confirm(`Xóa gói giá ${labelCertificateTier(item.tier)}?`)) return;

    try {
      await adminApi.deleteCertificatePricing(item.id);
      toast.success('Đã xóa gói');
      await load();
      if (editingId === item.id) resetForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không xóa được gói');
    }
  }

  return (
    <div className="section-shell py-10" data-testid="admin-certificate-pricing-page">
      <div className="mb-6">
        <h1 className="font-[var(--font-display)] text-3xl font-bold text-slate-900">Quản trị gói giá chứng chỉ</h1>
        <p className="mt-1 text-sm text-slate-500">Quản lý cấu hình giá chứng chỉ NFT theo từng gói.</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr,0.8fr]">
        <section className="card overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">Danh sách gói</h2>
          </div>
          {loading ? (
            <p className="px-5 py-6 text-sm text-slate-500">Đang tải...</p>
          ) : items.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">Chưa có gói nào.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((item) => (
                <div key={item.id ?? item.tier} className="px-5 py-4" data-testid={`pricing-tier-row-${item.tier}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {labelCertificateTier(item.tier)} · {item.label}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatPrice(item.price, item.currency)} · {item.currency} · thứ tự {item.sortOrder ?? 0}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Trạng thái: {item.isActive ? 'Đang kích hoạt' : 'Tạm tắt'}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button className="btn-secondary" data-testid={`pricing-tier-edit-${item.tier}`} onClick={() => startEdit(item)}>
                        Sửa
                      </button>
                      <button className="btn-danger" data-testid={`pricing-tier-delete-${item.tier}`} onClick={() => handleDelete(item)}>
                        Xóa
                      </button>
                    </div>
                  </div>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">
                    {item.features.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card p-5">
          <h2 className="text-lg font-semibold text-slate-900">{editingId ? 'Cập nhật gói' : 'Tạo gói mới'}</h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4" data-testid="pricing-tier-form">
            <label>
              <span className="label">Mã gói</span>
              <select
                className="input"
                value={form.tier}
                onChange={(e) => setForm((prev) => ({ ...prev, tier: e.target.value as CertificateTier }))}
                disabled={Boolean(editingId)}
                data-testid="pricing-tier-input-tier"
              >
                {TIER_OPTIONS.map((tier) => (
                  <option key={tier} value={tier} disabled={!editingId && usedTiers.has(tier)}>
                    {CERTIFICATE_TIER_LABELS[tier]}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="label">Tên gói hiển thị</span>
              <input
                className="input"
                value={form.label}
                onChange={(e) => setForm((prev) => ({ ...prev, label: e.target.value }))}
                placeholder="Chứng chỉ NFT tiêu chuẩn"
                data-testid="pricing-tier-input-label"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className="label">Giá</span>
                <input
                  type="number"
                  min={0}
                  className="input"
                  value={form.price}
                  onChange={(e) => setForm((prev) => ({ ...prev, price: Number(e.target.value) }))}
                  data-testid="pricing-tier-input-price"
                />
              </label>
              <label>
                <span className="label">Tiền tệ</span>
                <input
                  className="input"
                  value={form.currency}
                  onChange={(e) => setForm((prev) => ({ ...prev, currency: e.target.value }))}
                  data-testid="pricing-tier-input-currency"
                />
              </label>
            </div>

            <label>
              <span className="label">Tính năng (mỗi dòng một mục)</span>
              <textarea
                rows={5}
                className="input"
                value={form.featuresText}
                onChange={(e) => setForm((prev) => ({ ...prev, featuresText: e.target.value }))}
                data-testid="pricing-tier-input-features"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
              <label>
                <span className="label">Thứ tự hiển thị</span>
                <input
                  type="number"
                  className="input"
                  value={form.sortOrder}
                  onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: Number(e.target.value) }))}
                  data-testid="pricing-tier-input-sort-order"
                />
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                  data-testid="pricing-tier-input-is-active"
                />
                Đang kích hoạt
              </label>
            </div>

            <div className="flex gap-2">
              <button className="btn-primary" disabled={saving} type="submit" data-testid="pricing-tier-submit">
                {saving ? 'Đang lưu...' : editingId ? 'Lưu cập nhật' : 'Tạo gói'}
              </button>
              <button className="btn-secondary" type="button" data-testid="pricing-tier-reset" onClick={resetForm}>
                Làm mới form
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

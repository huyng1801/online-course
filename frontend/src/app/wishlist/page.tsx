'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { AuthGuard } from '@/components/auth-guard';
import { CourseCard } from '@/components/course-card';
import { EmptyState } from '@/components/empty-state';
import { wishlistApi } from '@/lib/api/wishlist';
import type { WishlistItem } from '@/types/api';

export default function WishlistPage() {
  return (
    <AuthGuard>
      <WishlistContent />
    </AuthGuard>
  );
}

function WishlistContent() {
  const [items, setItems] = useState<WishlistItem[]>([]);

  async function load() {
    setItems(await wishlistApi.mine().catch(() => []));
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(courseId: string) {
    try {
      await wishlistApi.remove(courseId);
      toast.success('Đã xóa khỏi danh sách yêu thích');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không xóa được');
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-semibold text-slate-900">Danh sách yêu thích</h1>
      <p className="mt-2 text-sm text-slate-500">Các khóa học bạn muốn quay lại xem hoặc mua sau.</p>
      {items.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="Danh sách yêu thích đang trống"
            hint="Lưu khóa học yêu thích để theo dõi hoặc mua sau."
            actionHref="/courses"
            actionLabel="Xem sàn khóa học"
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.id} className="space-y-3">
              <CourseCard course={item.course} />
              <button className="btn-secondary w-full" data-testid={`wishlist-remove-${item.courseId}`} onClick={() => remove(item.courseId)}>
                Xóa khỏi danh sách yêu thích
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

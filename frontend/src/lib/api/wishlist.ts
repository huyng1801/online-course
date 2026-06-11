import { api } from './client';
import type { WishlistItem } from '@/types/api';

export const wishlistApi = {
  mine() {
    return api.get<WishlistItem[]>('/wishlist/me');
  },
  add(courseId: string) {
    return api.post<WishlistItem>('/wishlist', { courseId });
  },
  remove(courseId: string) {
    return api.delete<void>(`/wishlist/${courseId}`);
  },
};
import { api } from './client';
import type { Notification, NotificationListMeta } from '@/types/api';

export interface ListNotificationsParams {
  unreadOnly?: boolean;
  take?: number;
  skip?: number;
}

export const notificationsApi = {
  mine(params: ListNotificationsParams = {}) {
    const search = new URLSearchParams();
    if (params.unreadOnly) search.set('unreadOnly', 'true');
    if (params.take !== undefined) search.set('take', String(params.take));
    if (params.skip !== undefined) search.set('skip', String(params.skip));
    const qs = search.toString();
    return api.getWithMeta<Notification[]>(`/notifications/me${qs ? `?${qs}` : ''}`) as Promise<{
      data: Notification[];
      meta?: NotificationListMeta;
    }>;
  },
  unreadCount() {
    return api.get<{ unread: number }>('/notifications/me/unread-count');
  },
  markRead(id: string) {
    return api.patch<Notification>(`/notifications/${id}/read`);
  },
  markAllRead() {
    return api.post<{ updated: number }>('/notifications/read-all');
  },
  remove(id: string) {
    return api.delete<void>(`/notifications/${id}`);
  },
};

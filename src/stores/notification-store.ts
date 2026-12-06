import { create } from 'zustand';
import type { Notification, NotificationKind } from '@/types';
import { createId } from '@/utils/id';

interface NotificationState {
  notifications: Notification[];
  notify: (kind: NotificationKind, message: string) => void;
  dismiss: (id: string) => void;
}

const MAX_NOTIFICATIONS = 4;

export const useNotificationStore = create<NotificationState>()((set) => ({
  notifications: [],
  notify: (kind, message) => {
    const id = createId('toast');
    set((state) => ({
      notifications: [...state.notifications, { id, kind, message }].slice(-MAX_NOTIFICATIONS),
    }));
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        useNotificationStore.getState().dismiss(id);
      }, kind === 'error' ? 6000 : 3600);
    }
  },
  dismiss: (id) =>
    set((state) => ({ notifications: state.notifications.filter((item) => item.id !== id) })),
}));

export function notify(kind: NotificationKind, message: string): void {
  useNotificationStore.getState().notify(kind, message);
}

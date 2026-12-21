import { create } from 'zustand';
import type { Notification, NotificationKind } from '@/types';
import { createId } from '@/utils/id';

export interface NotificationAction {
  label: string;
  run: () => void;
}

interface NotificationState {
  notifications: Notification[];
  actions: Record<string, NotificationAction>;
  notify: (kind: NotificationKind, message: string, action?: NotificationAction) => void;
  dismiss: (id: string) => void;
}

const MAX_NOTIFICATIONS = 4;

export const useNotificationStore = create<NotificationState>()((set) => ({
  notifications: [],
  actions: {},
  notify: (kind, message, action) => {
    const id = createId('toast');
    set((state) => ({
      notifications: [...state.notifications, { id, kind, message }].slice(-MAX_NOTIFICATIONS),
      actions: action ? { ...state.actions, [id]: action } : state.actions,
    }));
    if (typeof window !== 'undefined') {
      window.setTimeout(
        () => {
          useNotificationStore.getState().dismiss(id);
        },
        action ? 8000 : kind === 'error' ? 6000 : 3600,
      );
    }
  },
  dismiss: (id) =>
    set((state) => {
      const nextActions = { ...state.actions };
      delete nextActions[id];
      return {
        notifications: state.notifications.filter((item) => item.id !== id),
        actions: nextActions,
      };
    }),
}));

export function notify(
  kind: NotificationKind,
  message: string,
  action?: NotificationAction,
): void {
  useNotificationStore.getState().notify(kind, message, action);
}

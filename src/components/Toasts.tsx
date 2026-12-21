import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { NotificationKind } from '@/types';
import { useNotificationStore } from '@/stores/notification-store';

const ICONS: Record<NotificationKind, typeof Info> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
};

export function Toasts() {
  const notifications = useNotificationStore((state) => state.notifications);
  const actions = useNotificationStore((state) => state.actions);
  const dismiss = useNotificationStore((state) => state.dismiss);

  if (notifications.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {notifications.map((notification) => {
        const Icon = ICONS[notification.kind];
        const action = actions[notification.id];
        return (
          <div key={notification.id} className="toast" data-kind={notification.kind} role="status">
            <span className="toast__icon" aria-hidden="true">
              <Icon size={13} strokeWidth={1.8} />
            </span>
            <span className="toast__message">{notification.message}</span>
            {action ? (
              <button
                type="button"
                className="toast__action"
                onClick={() => {
                  action.run();
                  dismiss(notification.id);
                }}
              >
                {action.label}
              </button>
            ) : null}
            <button
              type="button"
              className="toast__dismiss"
              aria-label="Dismiss notification"
              onClick={() => dismiss(notification.id)}
            >
              <X size={11} strokeWidth={2} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

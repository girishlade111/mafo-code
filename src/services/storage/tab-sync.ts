import { createId } from '@/utils/id';

export type TabSyncMessage =
  | { type: 'project-deleted'; projectId: string; senderId: string }
  | { type: 'all-projects-deleted'; senderId: string }
  | { type: 'project-saved'; projectId: string; updatedAt: number; senderId: string };

const CHANNEL_NAME = 'code-compiler-sync';
const TAB_ID = createId('tab');

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!channel) {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
    } catch {
      return null;
    }
  }
  return channel;
}

export function broadcastTabSync(
  event:
    | { type: 'project-deleted'; projectId: string }
    | { type: 'all-projects-deleted' }
    | { type: 'project-saved'; projectId: string; updatedAt: number },
): void {
  const ch = getChannel();
  if (!ch) return;
  try {
    ch.postMessage({ ...event, senderId: TAB_ID } satisfies TabSyncMessage);
  } catch {
    // Ignore closed channel or sandbox postMessage failures.
  }
}

export function subscribeTabSync(handler: (message: TabSyncMessage) => void): () => void {
  const ch = getChannel();
  if (!ch) return () => undefined;
  const listener = (event: MessageEvent<unknown>) => {
    const data = event.data as Partial<TabSyncMessage> | null;
    if (!data || typeof data !== 'object' || data.senderId === TAB_ID) return;
    if (data.type === 'project-deleted' && typeof data.projectId === 'string') {
      handler({ type: 'project-deleted', projectId: data.projectId, senderId: String(data.senderId) });
    } else if (data.type === 'all-projects-deleted') {
      handler({ type: 'all-projects-deleted', senderId: String(data.senderId) });
    } else if (
      data.type === 'project-saved' &&
      typeof data.projectId === 'string' &&
      typeof data.updatedAt === 'number'
    ) {
      handler({
        type: 'project-saved',
        projectId: data.projectId,
        updatedAt: data.updatedAt,
        senderId: String(data.senderId),
      });
    }
  };
  ch.addEventListener('message', listener);
  return () => ch.removeEventListener('message', listener);
}

import { type RealtimeNotification } from '@/services/NotificationService';

/**
 * Estados de Notificaciones Realtime (`src/bloc/notification/NotificationState.ts`)
 */

export interface NotificationState {
  connected: boolean;
  latestBanner: RealtimeNotification | null;
  history: RealtimeNotification[];
  unreadCount: number;
}

export const initialNotificationState: NotificationState = {
  connected: false,
  latestBanner: null,
  history: [],
  unreadCount: 0,
};

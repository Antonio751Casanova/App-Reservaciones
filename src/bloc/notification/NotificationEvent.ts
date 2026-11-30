import { type UserRole } from '@/models/UserModel';
import { type RealtimeNotification } from '@/services/NotificationService';

/**
 * Eventos de Notificaciones Realtime (`src/bloc/notification/NotificationEvent.ts`)
 */

export type NotificationEvent =
  | {
      type: 'CONNECT_REALTIME';
      payload: {
        userId: string;
        role: UserRole;
        establishmentId?: string | null;
      };
    }
  | { type: 'DISCONNECT_REALTIME' }
  | { type: 'INCOMING_NOTIFICATION'; payload: RealtimeNotification }
  | { type: 'CONNECTION_STATUS_CHANGED'; payload: boolean }
  | { type: 'DISMISS_BANNER' }
  | { type: 'MARK_ALL_READ' }
  | { type: 'CLEAR_NOTIFICATIONS' };

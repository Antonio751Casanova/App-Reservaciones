import { type Subscription } from 'rxjs';

import { Bloc } from '@/bloc/Bloc';
import { type NotificationEvent } from '@/bloc/notification/NotificationEvent';
import {
  initialNotificationState,
  type NotificationState,
} from '@/bloc/notification/NotificationState';
import { NotificationService } from '@/services/NotificationService';

/**
 * BLoC de Notificaciones en Tiempo Real (`src/bloc/notification/NotificationBloc.ts`)
 *
 * Conecta el stream RxJS de `NotificationService` (Supabase Realtime) con el
 * ciclo de eventos y estados del patrón BLoC para mostrar alertas visuales en vivo
 * cuando cambia el estado de una cita.
 */

export class NotificationBloc extends Bloc<NotificationEvent, NotificationState> {
  private readonly serviceSubscriptions: Subscription[] = [];

  constructor(private readonly notificationService: NotificationService) {
    super(initialNotificationState);

    this.serviceSubscriptions.push(
      this.notificationService.notifications$.subscribe((notification) => {
        this.add({ type: 'INCOMING_NOTIFICATION', payload: notification });
      }),
      this.notificationService.isConnected$.subscribe((connected) => {
        this.add({ type: 'CONNECTION_STATUS_CHANGED', payload: connected });
      }),
    );
  }

  protected onEvent(event: NotificationEvent): void {
    switch (event.type) {
      case 'CONNECT_REALTIME':
        this.notificationService.connect(event.payload);
        return;
      case 'DISCONNECT_REALTIME':
        this.notificationService.disconnect();
        this.emit(initialNotificationState);
        return;
      case 'INCOMING_NOTIFICATION':
        this.emit({
          ...this.currentState,
          latestBanner: event.payload,
          history: [event.payload, ...this.currentState.history].slice(0, 20),
          unreadCount: this.currentState.unreadCount + 1,
        });
        return;
      case 'CONNECTION_STATUS_CHANGED':
        this.emit({
          ...this.currentState,
          connected: event.payload,
        });
        return;
      case 'DISMISS_BANNER':
        this.emit({
          ...this.currentState,
          latestBanner: null,
        });
        return;
      case 'MARK_ALL_READ':
        this.emit({
          ...this.currentState,
          unreadCount: 0,
        });
        return;
      case 'CLEAR_NOTIFICATIONS':
        this.emit({
          ...this.currentState,
          latestBanner: null,
          history: [],
          unreadCount: 0,
        });
        return;
    }
  }

  public override dispose(): void {
    for (const sub of this.serviceSubscriptions) {
      sub.unsubscribe();
    }
    this.notificationService.disconnect();
    super.dispose();
  }
}

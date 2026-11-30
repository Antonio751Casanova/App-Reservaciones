import type { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

import { supabase } from '@/config/supabase';
import {
  ReservationModel,
  type ReservationJson,
  type ReservationStatus,
} from '@/models/ReservationModel';
import { type UserRole } from '@/models/UserModel';

/**
 * Servicio Singleton de Notificaciones Realtime (`src/services/NotificationService.ts`)
 *
 * Inspirado en `GetxService` + RxJS:
 * Se conecta a los canales Realtime de Supabase (`postgres_changes` sobre la tabla
 * `reservations`) y expone un `Observable` (`notifications$`) consumido por
 * `NotificationBloc` para emitir alertas visuales en tiempo real cuando cambie el
 * estado de una cita o llegue una nueva reservación.
 */

export interface RealtimeNotification {
  id: string;
  reservationId: string;
  title: string;
  message: string;
  status: ReservationStatus;
  reservationDate: string;
  startTime: string;
  createdAt: string;
  source: 'realtime' | 'local';
}

export class NotificationService {
  private static instance: NotificationService | null = null;

  private readonly notificationSubject = new Subject<RealtimeNotification>();
  private readonly connectedSubject = new BehaviorSubject<boolean>(false);

  private channel: RealtimeChannel | null = null;
  private activeUserId: string | null = null;
  private activeRole: UserRole | null = null;
  private activeEstablishmentId: string | null = null;
  private readonly recentFingerprints = new Map<string, number>();

  private constructor() {}

  /**
   * Obtiene la instancia única (Singleton) del servicio de notificaciones.
   */
  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  public get notifications$(): Observable<RealtimeNotification> {
    return this.notificationSubject.asObservable();
  }

  public get isConnected$(): Observable<boolean> {
    return this.connectedSubject.asObservable();
  }

  /**
   * Inicia la suscripción al canal Realtime de Supabase para el usuario actual.
   * Para `cliente` escucha cambios en sus citas; para `admin` escucha eventos de su negocio.
   */
  public connect(params: {
    userId: string;
    role: UserRole;
    establishmentId?: string | null;
  }): void {
    const sameConfig =
      this.channel &&
      this.activeUserId === params.userId &&
      this.activeRole === params.role &&
      this.activeEstablishmentId === (params.establishmentId ?? null);

    if (sameConfig) {
      return;
    }

    this.disconnect();

    this.activeUserId = params.userId;
    this.activeRole = params.role;
    this.activeEstablishmentId = params.establishmentId ?? null;

    const channelName = `reservations-realtime-${params.role}-${params.userId}`;
    const filter =
      params.role === 'cliente'
        ? `client_id=eq.${params.userId}`
        : params.establishmentId
          ? `establishment_id=eq.${params.establishmentId}`
          : undefined;

    this.channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'reservations',
          ...(filter ? { filter } : {}),
        },
        (payload) => this.handlePostgresChange(payload),
      )
      .subscribe((status) => {
        this.connectedSubject.next(status === 'SUBSCRIBED');
      });
  }

  /**
   * Cierra y limpia el canal Realtime activo.
   */
  public disconnect(): void {
    if (this.channel) {
      void supabase.removeChannel(this.channel);
      this.channel = null;
    }
    this.activeUserId = null;
    this.activeRole = null;
    this.activeEstablishmentId = null;
    this.connectedSubject.next(false);
  }

  /**
   * Emite una notificación local inmediata (respaldo y feedback instantáneo de acciones)
   * evitando duplicados con eventos Realtime que lleguen en los siguientes segundos.
   */
  public emitNotification(notification: Omit<RealtimeNotification, 'id' | 'createdAt'>): void {
    const fingerprint = `${notification.reservationId}:${notification.status}`;
    const now = Date.now();
    const lastSeen = this.recentFingerprints.get(fingerprint);

    if (lastSeen && now - lastSeen < 4000) {
      return;
    }

    this.recentFingerprints.set(fingerprint, now);

    this.notificationSubject.next({
      ...notification,
      id: `${notification.reservationId}-${notification.status}-${now}`,
      createdAt: new Date().toISOString(),
    });
  }

  private handlePostgresChange(
    payload: RealtimePostgresChangesPayload<Record<string, unknown>>,
  ): void {
    const newRow = payload.new as ReservationJson | undefined;
    const oldRow = payload.old as Partial<ReservationJson> | undefined;

    if (!newRow || !newRow.id) {
      return;
    }

    const reservation = ReservationModel.fromJson(newRow);

    if (this.activeRole === 'cliente' && reservation.client_id !== this.activeUserId) {
      return;
    }
    if (
      this.activeRole === 'admin' &&
      this.activeEstablishmentId &&
      reservation.establishment_id !== this.activeEstablishmentId
    ) {
      return;
    }

    if (payload.eventType === 'INSERT') {
      if (this.activeRole === 'admin') {
        this.emitNotification({
          reservationId: reservation.id,
          title: 'Nueva reservación recibida',
          message: `Se solicitó una cita para el ${reservation.reservation_date} a las ${reservation.start_time}.`,
          status: reservation.status,
          reservationDate: reservation.reservation_date,
          startTime: reservation.start_time,
          source: 'realtime',
        });
      }
      return;
    }

    if (payload.eventType === 'UPDATE') {
      const previousStatus = oldRow?.status?.toLowerCase().trim();
      if (previousStatus && previousStatus === reservation.status) {
        return;
      }

      const statusMessages: Record<ReservationStatus, string> = {
        pendiente: 'Tu reservación volvió a estado pendiente.',
        confirmada: `Tu cita del ${reservation.reservation_date} a las ${reservation.start_time} fue confirmada.`,
        cancelada: `La cita del ${reservation.reservation_date} a las ${reservation.start_time} fue cancelada.`,
        finalizada: `Tu cita del ${reservation.reservation_date} a las ${reservation.start_time} ha sido finalizada.`,
      };

      this.emitNotification({
        reservationId: reservation.id,
        title: `Cita ${reservation.getStatusLabel().toLowerCase()}`,
        message: statusMessages[reservation.status],
        status: reservation.status,
        reservationDate: reservation.reservation_date,
        startTime: reservation.start_time,
        source: 'realtime',
      });
    }
  }
}

import { useCallback } from 'react';

import { useBloc } from '@/bloc/useBloc';
import { AppBindings } from '@/bindings/AppBindings';

/**
 * Controller Flaco del Cliente (`src/hooks/useClientController.ts`)
 *
 * Puente limpio entre las pantallas del rol `cliente` y los BLoCs de
 * Establecimientos, Servicios, Reservaciones y Notificaciones.
 * Todas las reglas de horarios, traslapes y fechas pasadas residen en los modelos y BLoCs.
 */

export function useClientController() {
  const authState = useBloc(AppBindings.authBloc);
  const establishmentState = useBloc(AppBindings.establishmentBloc);
  const serviceState = useBloc(AppBindings.serviceBloc);
  const reservationState = useBloc(AppBindings.reservationBloc);
  const notificationState = useBloc(AppBindings.notificationBloc);

  const loadExploreData = useCallback(() => {
    AppBindings.establishmentBloc.add({ type: 'LOAD_ESTABLISHMENTS' });
    AppBindings.serviceBloc.add({ type: 'LOAD_ALL_SERVICES' });
  }, []);

  const searchServices = useCallback((query: string, establishmentId?: string) => {
    AppBindings.serviceBloc.add({
      type: 'SEARCH_SERVICES',
      payload: { query, establishmentId },
    });
  }, []);

  const loadEstablishmentDetail = useCallback((establishmentId: string) => {
    AppBindings.establishmentBloc.add({
      type: 'LOAD_ESTABLISHMENT_BY_ID',
      payload: { establishmentId },
    });
    AppBindings.serviceBloc.add({
      type: 'LOAD_SERVICES_BY_ESTABLISHMENT',
      payload: { establishmentId },
    });
  }, []);

  const loadAvailableSlots = useCallback(
    (params: { establishmentId: string; serviceId: string; reservationDate: string }) => {
      AppBindings.reservationBloc.add({
        type: 'LOAD_AVAILABLE_SLOTS',
        payload: params,
      });
    },
    [],
  );

  const createReservation = useCallback(
    (params: {
      establishmentId: string;
      serviceId: string;
      reservationDate: string;
      startTime: string;
    }) => {
      const clientId = authState.user?.id;
      if (!clientId) {
        return;
      }
      AppBindings.reservationBloc.add({
        type: 'CREATE_RESERVATION',
        payload: {
          clientId,
          ...params,
        },
      });
    },
    [authState.user?.id],
  );

  const loadMyReservations = useCallback(() => {
    const clientId = authState.user?.id;
    if (!clientId) {
      return;
    }
    AppBindings.reservationBloc.add({
      type: 'LOAD_CLIENT_RESERVATIONS',
      payload: { clientId },
    });
  }, [authState.user?.id]);

  const cancelReservation = useCallback((reservationId: string) => {
    AppBindings.reservationBloc.add({
      type: 'CANCEL_RESERVATION',
      payload: { reservationId, actorRole: 'cliente' },
    });
  }, []);

  const clearReservationFeedback = useCallback(() => {
    AppBindings.reservationBloc.add({ type: 'CLEAR_RESERVATION_FEEDBACK' });
  }, []);

  const dismissNotificationBanner = useCallback(() => {
    AppBindings.notificationBloc.add({ type: 'DISMISS_BANNER' });
  }, []);

  const markNotificationsRead = useCallback(() => {
    AppBindings.notificationBloc.add({ type: 'MARK_ALL_READ' });
  }, []);

  return {
    user: authState.user,
    establishmentState,
    serviceState,
    reservationState,
    notificationState,
    loadExploreData,
    searchServices,
    loadEstablishmentDetail,
    loadAvailableSlots,
    createReservation,
    loadMyReservations,
    cancelReservation,
    clearReservationFeedback,
    dismissNotificationBanner,
    markNotificationsRead,
  };
}

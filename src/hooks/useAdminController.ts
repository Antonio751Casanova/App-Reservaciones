import { useCallback } from 'react';

import { useBloc } from '@/bloc/useBloc';
import { AppBindings } from '@/bindings/AppBindings';

/**
 * Controller Flaco del Administrador (`src/hooks/useAdminController.ts`)
 *
 * Puente limpio entre las pantallas del rol `admin` y los BLoCs de
 * Establecimientos, Servicios, Reservaciones y Notificaciones.
 */

export function useAdminController() {
  const authState = useBloc(AppBindings.authBloc);
  const establishmentState = useBloc(AppBindings.establishmentBloc);
  const serviceState = useBloc(AppBindings.serviceBloc);
  const reservationState = useBloc(AppBindings.reservationBloc);
  const notificationState = useBloc(AppBindings.notificationBloc);

  const loadAdminEstablishment = useCallback(() => {
    const adminId = authState.user?.id;
    if (!adminId) {
      return;
    }
    AppBindings.establishmentBloc.add({
      type: 'LOAD_ADMIN_ESTABLISHMENT',
      payload: { adminId },
    });
  }, [authState.user?.id]);

  const saveEstablishment = useCallback(
    (params: {
      id?: string;
      name: string;
      description: string;
      address: string;
      openTime: string;
      closeTime: string;
    }) => {
      const adminId = authState.user?.id;
      if (!adminId) {
        return;
      }

      if (params.id) {
        AppBindings.establishmentBloc.add({
          type: 'UPDATE_ESTABLISHMENT',
          payload: {
            id: params.id,
            adminId,
            name: params.name,
            description: params.description,
            address: params.address,
            openTime: params.openTime,
            closeTime: params.closeTime,
          },
        });
        return;
      }

      AppBindings.establishmentBloc.add({
        type: 'CREATE_ESTABLISHMENT',
        payload: {
          adminId,
          name: params.name,
          description: params.description,
          address: params.address,
          openTime: params.openTime,
          closeTime: params.closeTime,
        },
      });
    },
    [authState.user?.id],
  );

  const loadServices = useCallback((establishmentId: string) => {
    AppBindings.serviceBloc.add({
      type: 'LOAD_SERVICES_BY_ESTABLISHMENT',
      payload: { establishmentId },
    });
  }, []);

  const createService = useCallback(
    (params: {
      establishmentId: string;
      name: string;
      description: string;
      price: number;
      durationMinutes: number;
    }) => {
      AppBindings.serviceBloc.add({
        type: 'CREATE_SERVICE',
        payload: params,
      });
    },
    [],
  );

  const updateService = useCallback(
    (params: {
      id: string;
      establishmentId: string;
      name: string;
      description: string;
      price: number;
      durationMinutes: number;
    }) => {
      AppBindings.serviceBloc.add({
        type: 'UPDATE_SERVICE',
        payload: params,
      });
    },
    [],
  );

  const deleteService = useCallback((serviceId: string) => {
    AppBindings.serviceBloc.add({
      type: 'DELETE_SERVICE',
      payload: { serviceId },
    });
  }, []);

  const loadEstablishmentReservations = useCallback((establishmentId: string) => {
    AppBindings.reservationBloc.add({
      type: 'LOAD_ESTABLISHMENT_RESERVATIONS',
      payload: { establishmentId },
    });
  }, []);

  const confirmReservation = useCallback((reservationId: string) => {
    AppBindings.reservationBloc.add({
      type: 'CONFIRM_RESERVATION',
      payload: { reservationId },
    });
  }, []);

  const cancelReservation = useCallback((reservationId: string) => {
    AppBindings.reservationBloc.add({
      type: 'CANCEL_RESERVATION',
      payload: { reservationId, actorRole: 'admin' },
    });
  }, []);

  const finalizeReservation = useCallback((reservationId: string) => {
    AppBindings.reservationBloc.add({
      type: 'FINALIZE_RESERVATION',
      payload: { reservationId },
    });
  }, []);

  const connectEstablishmentRealtime = useCallback(
    (establishmentId: string) => {
      const userId = authState.user?.id;
      if (!userId) {
        return;
      }
      AppBindings.notificationBloc.add({
        type: 'CONNECT_REALTIME',
        payload: {
          userId,
          role: 'admin',
          establishmentId,
        },
      });
    },
    [authState.user?.id],
  );

  const clearEstablishmentMessages = useCallback(() => {
    AppBindings.establishmentBloc.add({ type: 'CLEAR_ESTABLISHMENT_MESSAGES' });
  }, []);

  const clearServiceMessages = useCallback(() => {
    AppBindings.serviceBloc.add({ type: 'CLEAR_SERVICE_MESSAGES' });
  }, []);

  const clearReservationFeedback = useCallback(() => {
    AppBindings.reservationBloc.add({ type: 'CLEAR_RESERVATION_FEEDBACK' });
  }, []);

  const dismissNotificationBanner = useCallback(() => {
    AppBindings.notificationBloc.add({ type: 'DISMISS_BANNER' });
  }, []);

  return {
    user: authState.user,
    establishmentState,
    serviceState,
    reservationState,
    notificationState,
    loadAdminEstablishment,
    saveEstablishment,
    loadServices,
    createService,
    updateService,
    deleteService,
    loadEstablishmentReservations,
    confirmReservation,
    cancelReservation,
    finalizeReservation,
    connectEstablishmentRealtime,
    clearEstablishmentMessages,
    clearServiceMessages,
    clearReservationFeedback,
    dismissNotificationBanner,
  };
}

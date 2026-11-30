import { type UserRole } from '@/models/UserModel';

/**
 * Eventos de Reservaciones (`src/bloc/reservation/ReservationEvent.ts`)
 */

export type ReservationEvent =
  | {
      type: 'LOAD_AVAILABLE_SLOTS';
      payload: {
        establishmentId: string;
        serviceId: string;
        reservationDate: string;
      };
    }
  | {
      type: 'CREATE_RESERVATION';
      payload: {
        clientId: string;
        establishmentId: string;
        serviceId: string;
        reservationDate: string;
        startTime: string;
      };
    }
  | { type: 'LOAD_CLIENT_RESERVATIONS'; payload: { clientId: string } }
  | { type: 'LOAD_ESTABLISHMENT_RESERVATIONS'; payload: { establishmentId: string } }
  | {
      type: 'CANCEL_RESERVATION';
      payload: { reservationId: string; actorRole: UserRole };
    }
  | { type: 'CONFIRM_RESERVATION'; payload: { reservationId: string } }
  | { type: 'FINALIZE_RESERVATION'; payload: { reservationId: string } }
  | { type: 'CLEAR_RESERVATION_FEEDBACK' }
  | { type: 'RESET_RESERVATIONS' };

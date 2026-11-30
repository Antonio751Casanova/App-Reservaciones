import { EstablishmentModel } from '@/models/EstablishmentModel';
import { ReservationModel, type TimeSlot } from '@/models/ReservationModel';
import { ServiceModel } from '@/models/ServiceModel';

/**
 * Estados de Reservaciones (`src/bloc/reservation/ReservationState.ts`)
 *
 * Maneja explícitamente los estados solicitados:
 * - `initial`: estado inicial.
 * - `loading`: petición en curso (`Loading`).
 * - `success`: operación completada exitosamente (`Success`).
 * - `error`: fallo de validación o red (`Error`).
 */

export type ReservationBlocStatus = 'initial' | 'loading' | 'success' | 'error';

export interface ReservationState {
  status: ReservationBlocStatus;
  slots: TimeSlot[];
  reservations: ReservationModel[];
  selectedEstablishment: EstablishmentModel | null;
  selectedService: ServiceModel | null;
  lastCreatedReservation: ReservationModel | null;
  actionMessage: string | null;
  errorMessage: string | null;
}

export const initialReservationState: ReservationState = {
  status: 'initial',
  slots: [],
  reservations: [],
  selectedEstablishment: null,
  selectedService: null,
  lastCreatedReservation: null,
  actionMessage: null,
  errorMessage: null,
};

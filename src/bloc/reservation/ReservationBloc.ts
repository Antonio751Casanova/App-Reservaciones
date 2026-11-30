import { Bloc } from '@/bloc/Bloc';
import { type ReservationEvent } from '@/bloc/reservation/ReservationEvent';
import {
  initialReservationState,
  type ReservationState,
} from '@/bloc/reservation/ReservationState';
import { extractApiErrorMessage } from '@/config/supabase';
import { type ReservationStatus } from '@/models/ReservationModel';
import { type UserRole } from '@/models/UserModel';
import { ReservationRepository } from '@/repositories/ReservationRepository';

/**
 * BLoC de Reservaciones (`src/bloc/reservation/ReservationBloc.ts`)
 *
 * Orquesta toda la gestión de citas:
 * - Consulta dinámica de horarios disponibles según establecimiento, servicio y fecha.
 * - Creación de citas aplicando las validaciones del Modelo Gordo `ReservationModel`.
 * - Cancelación, confirmación y finalización de citas con estados `loading`, `success` y `error`.
 */

export class ReservationBloc extends Bloc<ReservationEvent, ReservationState> {
  constructor(private readonly reservationRepository: ReservationRepository) {
    super(initialReservationState);
  }

  protected async onEvent(event: ReservationEvent): Promise<void> {
    switch (event.type) {
      case 'LOAD_AVAILABLE_SLOTS':
        await this.handleLoadAvailableSlots(event.payload);
        return;
      case 'CREATE_RESERVATION':
        await this.handleCreateReservation(event.payload);
        return;
      case 'LOAD_CLIENT_RESERVATIONS':
        await this.handleLoadClientReservations(event.payload.clientId);
        return;
      case 'LOAD_ESTABLISHMENT_RESERVATIONS':
        await this.handleLoadEstablishmentReservations(event.payload.establishmentId);
        return;
      case 'CANCEL_RESERVATION':
        await this.handleStatusChange(
          event.payload.reservationId,
          'cancelada',
          event.payload.actorRole,
        );
        return;
      case 'CONFIRM_RESERVATION':
        await this.handleStatusChange(event.payload.reservationId, 'confirmada', 'admin');
        return;
      case 'FINALIZE_RESERVATION':
        await this.handleStatusChange(event.payload.reservationId, 'finalizada', 'admin');
        return;
      case 'CLEAR_RESERVATION_FEEDBACK':
        this.emit({
          ...this.currentState,
          actionMessage: null,
          errorMessage: null,
          lastCreatedReservation: null,
        });
        return;
      case 'RESET_RESERVATIONS':
        this.emit(initialReservationState);
        return;
    }
  }

  private async handleLoadAvailableSlots(payload: {
    establishmentId: string;
    serviceId: string;
    reservationDate: string;
  }): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'loading',
      errorMessage: null,
      actionMessage: null,
    });

    try {
      const result = await this.reservationRepository.getAvailableSlots(payload);
      this.emit({
        ...this.currentState,
        status: 'success',
        slots: result.slots,
        selectedEstablishment: result.establishment,
        selectedService: result.service,
        errorMessage: null,
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        slots: [],
        errorMessage: extractApiErrorMessage(error, 'Error al consultar disponibilidad.'),
      });
    }
  }

  private async handleCreateReservation(payload: {
    clientId: string;
    establishmentId: string;
    serviceId: string;
    reservationDate: string;
    startTime: string;
  }): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'loading',
      errorMessage: null,
      actionMessage: null,
      lastCreatedReservation: null,
    });

    try {
      const created = await this.reservationRepository.createReservation(payload);
      const updatedAvailability = await this.reservationRepository
        .getAvailableSlots({
          establishmentId: payload.establishmentId,
          serviceId: payload.serviceId,
          reservationDate: payload.reservationDate,
        })
        .catch(() => null);

      this.emit({
        ...this.currentState,
        status: 'success',
        reservations: [created, ...this.currentState.reservations],
        slots: updatedAvailability?.slots ?? this.currentState.slots,
        lastCreatedReservation: created,
        actionMessage: `Reservación agendada para el ${created.reservation_date} de ${created.start_time} a ${created.end_time}.`,
        errorMessage: null,
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(error, 'No se pudo crear la reservación.'),
        actionMessage: null,
      });
    }
  }

  private async handleLoadClientReservations(clientId: string): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'loading',
      errorMessage: null,
    });

    try {
      const reservations = await this.reservationRepository.getClientReservations(clientId);
      this.emit({
        ...this.currentState,
        status: 'success',
        reservations,
        errorMessage: null,
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(error, 'Error al cargar tus reservaciones.'),
      });
    }
  }

  private async handleLoadEstablishmentReservations(establishmentId: string): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'loading',
      errorMessage: null,
    });

    try {
      const reservations =
        await this.reservationRepository.getEstablishmentReservations(establishmentId);
      this.emit({
        ...this.currentState,
        status: 'success',
        reservations,
        errorMessage: null,
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(
          error,
          'Error al cargar las reservaciones recibidas.',
        ),
      });
    }
  }

  private async handleStatusChange(
    reservationId: string,
    newStatus: ReservationStatus,
    actorRole: UserRole,
  ): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'loading',
      errorMessage: null,
      actionMessage: null,
    });

    try {
      const updated = await this.reservationRepository.updateStatus({
        reservationId,
        newStatus,
        actorRole,
      });

      const updatedList = this.currentState.reservations.map((item) =>
        item.id === updated.id ? updated : item,
      );

      this.emit({
        ...this.currentState,
        status: 'success',
        reservations: updatedList,
        actionMessage: `La cita fue marcada como ${updated.getStatusLabel().toLowerCase()}.`,
        errorMessage: null,
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(error, 'No se pudo actualizar la reservación.'),
      });
    }
  }
}

import { extractApiErrorMessage } from '@/config/supabase';
import { EstablishmentModel } from '@/models/EstablishmentModel';
import {
  ReservationModel,
  type ReservationStatus,
  type TimeSlot,
} from '@/models/ReservationModel';
import { ServiceModel } from '@/models/ServiceModel';
import { UserModel, type UserRole } from '@/models/UserModel';
import { AuthProvider } from '@/providers/AuthProvider';
import { EstablishmentProvider } from '@/providers/EstablishmentProvider';
import { ReservationProvider } from '@/providers/ReservationProvider';
import { ServiceProvider } from '@/providers/ServiceProvider';
import { NotificationService } from '@/services/NotificationService';

/**
 * Repositorio de Reservaciones (`src/repositories/ReservationRepository.ts`)
 *
 * Responsabilidad (Patrón Repository):
 * Coordinar `ReservationProvider`, `EstablishmentProvider`, `ServiceProvider` y
 * `AuthProvider`, delegando TODAS las reglas de negocio (validación de fechas pasadas,
 * cálculo de `end_time`, horario de atención y traslapes) al modelo gordo `ReservationModel`.
 */

export interface AvailabilityResult {
  slots: TimeSlot[];
  establishment: EstablishmentModel;
  service: ServiceModel;
}

export class ReservationRepository {
  constructor(
    private readonly reservationProvider: ReservationProvider,
    private readonly establishmentProvider: EstablishmentProvider,
    private readonly serviceProvider: ServiceProvider,
    private readonly authProvider: AuthProvider,
    private readonly notificationService: NotificationService,
  ) {}

  /**
   * Calcula los horarios disponibles para un servicio, establecimiento y fecha.
   */
  public async getAvailableSlots(params: {
    establishmentId: string;
    serviceId: string;
    reservationDate: string;
  }): Promise<AvailabilityResult> {
    try {
      const [estJson, serviceJson, existingJson] = await Promise.all([
        this.establishmentProvider.getById(params.establishmentId),
        this.serviceProvider.getById(params.serviceId),
        this.reservationProvider.getByEstablishmentAndDate(
          params.establishmentId,
          params.reservationDate,
        ),
      ]);

      if (!estJson) {
        throw new Error('No se encontró el establecimiento seleccionado.');
      }
      if (!serviceJson) {
        throw new Error('No se encontró el servicio seleccionado.');
      }

      const establishment = EstablishmentModel.fromJson(estJson);
      const service = ServiceModel.fromJson(serviceJson);
      const existingReservations = existingJson.map((item) => ReservationModel.fromJson(item));

      const slots = ReservationModel.generateAvailableSlots({
        establishment,
        service,
        reservationDate: params.reservationDate,
        existingReservationsForDate: existingReservations,
      });

      return { slots, establishment, service };
    } catch (error) {
      throw new Error(
        extractApiErrorMessage(error, 'No se pudieron consultar los horarios disponibles.'),
      );
    }
  }

  /**
   * Valida reglas de negocio en `ReservationModel` y crea la reservación vía Axios POST.
   */
  public async createReservation(params: {
    clientId: string;
    establishmentId: string;
    serviceId: string;
    reservationDate: string;
    startTime: string;
  }): Promise<ReservationModel> {
    try {
      const [estJson, serviceJson, existingJson] = await Promise.all([
        this.establishmentProvider.getById(params.establishmentId),
        this.serviceProvider.getById(params.serviceId),
        this.reservationProvider.getByEstablishmentAndDate(
          params.establishmentId,
          params.reservationDate,
        ),
      ]);

      if (!estJson) {
        throw new Error('El establecimiento seleccionado no existe.');
      }
      if (!serviceJson) {
        throw new Error('El servicio seleccionado no existe.');
      }

      const establishment = EstablishmentModel.fromJson(estJson);
      const service = ServiceModel.fromJson(serviceJson);
      const existingReservations = existingJson.map((row) => ReservationModel.fromJson(row));

      const validation = ReservationModel.validateAndBuildNew({
        clientId: params.clientId,
        establishment,
        service,
        reservationDate: params.reservationDate,
        startTime: params.startTime,
        existingReservationsForDate: existingReservations,
      });

      if (validation.error || !validation.reservation) {
        throw new Error(validation.error ?? 'No se pudo validar la reservación.');
      }

      const createdJson = await this.reservationProvider.create(
        validation.reservation.toJson(false),
      );

      return ReservationModel.fromJson(createdJson).withDetails({
        establishment_name: establishment.name,
        establishment_address: establishment.address,
        service_name: service.name,
        service_price: service.price,
        service_duration: service.duration_minutes,
      });
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'No se pudo crear la reservación.'));
    }
  }

  /**
   * Obtiene el historial completo de reservaciones de un cliente con datos enriquecidos.
   */
  public async getClientReservations(clientId: string): Promise<ReservationModel[]> {
    try {
      const rows = await this.reservationProvider.getByClientId(clientId);
      const models = rows.map((row) => ReservationModel.fromJson(row));
      return this.hydrateReservations(models, false);
    } catch (error) {
      throw new Error(
        extractApiErrorMessage(error, 'No se pudieron cargar tus reservaciones.'),
      );
    }
  }

  /**
   * Obtiene las reservaciones recibidas por un establecimiento para el panel del administrador.
   */
  public async getEstablishmentReservations(
    establishmentId: string,
  ): Promise<ReservationModel[]> {
    try {
      const rows = await this.reservationProvider.getByEstablishmentId(establishmentId);
      const models = rows.map((row) => ReservationModel.fromJson(row));
      return this.hydrateReservations(models, true);
    } catch (error) {
      throw new Error(
        extractApiErrorMessage(
          error,
          'No se pudieron cargar las reservaciones del establecimiento.',
        ),
      );
    }
  }

  /**
   * Cambia el estado de una reservación validando primero si el rol tiene permiso
   * para ejecutar dicha transición en `ReservationModel`.
   */
  public async updateStatus(params: {
    reservationId: string;
    newStatus: ReservationStatus;
    actorRole: UserRole;
  }): Promise<ReservationModel> {
    try {
      const currentJson = await this.reservationProvider.getById(params.reservationId);
      if (!currentJson) {
        throw new Error('La reservación no existe.');
      }

      const currentModel = ReservationModel.fromJson(currentJson);

      if (params.actorRole === 'cliente') {
        if (params.newStatus !== 'cancelada' || !currentModel.canBeCancelledByClient()) {
          throw new Error('Esta cita ya no puede ser cancelada por el cliente.');
        }
      } else {
        if (params.newStatus === 'confirmada' && !currentModel.canBeConfirmedByAdmin()) {
          throw new Error('Solo se pueden confirmar reservaciones pendientes.');
        }
        if (params.newStatus === 'cancelada' && !currentModel.canBeCancelledByAdmin()) {
          throw new Error('Esta reservación ya no se puede cancelar.');
        }
        if (params.newStatus === 'finalizada' && !currentModel.canBeFinalizedByAdmin()) {
          throw new Error('Solo se pueden finalizar citas pendientes o confirmadas.');
        }
      }

      const updatedJson = await this.reservationProvider.updateStatus(
        params.reservationId,
        params.newStatus,
      );
      const updatedModel = ReservationModel.fromJson(updatedJson);
      const [hydrated] = await this.hydrateReservations([updatedModel], params.actorRole === 'admin');

      const actionTitleMap: Record<ReservationStatus, string> = {
        pendiente: 'Cita en estado pendiente',
        confirmada: 'Cita confirmada',
        cancelada: 'Cita cancelada',
        finalizada: 'Cita finalizada',
      };

      this.notificationService.emitNotification({
        reservationId: hydrated.id,
        title: actionTitleMap[params.newStatus],
        message: `La cita del ${hydrated.reservation_date} a las ${hydrated.start_time} pasó a ${hydrated.getStatusLabel().toLowerCase()}.`,
        status: params.newStatus,
        reservationDate: hydrated.reservation_date,
        startTime: hydrated.start_time,
        source: 'local',
      });

      return hydrated;
    } catch (error) {
      throw new Error(
        extractApiErrorMessage(error, 'No fue posible actualizar el estado de la cita.'),
      );
    }
  }

  /**
   * Hidrata cada `ReservationModel` con nombre del establecimiento, servicio y cliente
   * mediante consultas paralelas seguras sobre REST API.
   */
  private async hydrateReservations(
    reservations: ReservationModel[],
    includeClients: boolean,
  ): Promise<ReservationModel[]> {
    if (reservations.length === 0) {
      return [];
    }

    const [establishmentsJson, servicesJson, profilesJson] = await Promise.all([
      this.establishmentProvider.getAll().catch(() => []),
      this.serviceProvider.getAll().catch(() => []),
      includeClients
        ? this.authProvider
            .getProfilesByIds(reservations.map((item) => item.client_id))
            .catch(() => [])
        : Promise.resolve([]),
    ]);

    const establishmentMap = new Map<string, EstablishmentModel>();
    for (const est of establishmentsJson) {
      const model = EstablishmentModel.fromJson(est);
      establishmentMap.set(model.id, model);
    }

    const serviceMap = new Map<string, ServiceModel>();
    for (const svc of servicesJson) {
      const model = ServiceModel.fromJson(svc);
      serviceMap.set(model.id, model);
    }

    const profileMap = new Map<string, UserModel>();
    for (const prof of profilesJson) {
      const model = UserModel.fromJson(prof);
      profileMap.set(model.id, model);
    }

    return reservations.map((reservation) => {
      const est = establishmentMap.get(reservation.establishment_id);
      const svc = serviceMap.get(reservation.service_id);
      const client = profileMap.get(reservation.client_id);

      return reservation.withDetails({
        establishment_name: est?.name,
        establishment_address: est?.address,
        service_name: svc?.name,
        service_price: svc?.price,
        service_duration: svc?.duration_minutes,
        client_name: client?.full_name,
        client_email: client?.email,
      });
    });
  }
}

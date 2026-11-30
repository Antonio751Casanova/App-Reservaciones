import { EstablishmentModel } from '@/models/EstablishmentModel';
import { ServiceModel } from '@/models/ServiceModel';

/**
 * Modelo Gordo: Reservación (`src/models/ReservationModel.ts`)
 *
 * Concentra TODA la lógica de negocio crítica de las citas:
 * 1. Cálculo automático de `end_time` sumando `duration_minutes` a `start_time`.
 * 2. Validación de fecha y hora para impedir citas en fechas u horas pasadas.
 * 3. Verificación estricta de que el rango `[start_time, end_time]` permanezca
 *    dentro del horario operativo (`open_time` - `close_time`) del negocio.
 * 4. Detección de traslapes horarios frente a reservaciones activas (`pendiente` o `confirmada`).
 * 5. Generación dinámica de bloques horarios disponibles y bloqueados para la UI.
 * 6. Reglas de transición de estados según el rol (`cliente` vs `admin`).
 */

export type ReservationStatus = 'pendiente' | 'confirmada' | 'cancelada' | 'finalizada';

export interface TimeSlot {
  startTime: string;
  endTime: string;
  available: boolean;
  reason?: 'pasado' | 'ocupado' | 'fuera_horario';
}

export interface ReservationJson {
  id?: string;
  client_id?: string;
  user_id?: string;
  establishment_id?: string;
  service_id?: string;
  reservation_date?: string;
  date?: string;
  start_time?: string;
  end_time?: string;
  status?: string;
  created_at?: string;
  service_name?: string;
  service_price?: number;
  service_duration?: number;
  establishment_name?: string;
  establishment_address?: string;
  client_name?: string;
  client_email?: string;
}

const VALID_STATUSES: ReservationStatus[] = [
  'pendiente',
  'confirmada',
  'cancelada',
  'finalizada',
];

export class ReservationModel {
  public readonly id: string;
  public readonly client_id: string;
  public readonly establishment_id: string;
  public readonly service_id: string;
  public readonly reservation_date: string;
  public readonly start_time: string;
  public readonly end_time: string;
  public readonly status: ReservationStatus;
  public readonly created_at: string;

  // Datos hidratados opcionales para presentación limpia en vistas
  public readonly service_name?: string;
  public readonly service_price?: number;
  public readonly service_duration?: number;
  public readonly establishment_name?: string;
  public readonly establishment_address?: string;
  public readonly client_name?: string;
  public readonly client_email?: string;

  constructor(params: {
    id: string;
    client_id: string;
    establishment_id: string;
    service_id: string;
    reservation_date: string;
    start_time: string;
    end_time: string;
    status: ReservationStatus;
    created_at?: string;
    service_name?: string;
    service_price?: number;
    service_duration?: number;
    establishment_name?: string;
    establishment_address?: string;
    client_name?: string;
    client_email?: string;
  }) {
    this.id = params.id;
    this.client_id = params.client_id;
    this.establishment_id = params.establishment_id;
    this.service_id = params.service_id;
    this.reservation_date = params.reservation_date.trim();
    this.start_time = EstablishmentModel.normalizeTime(params.start_time);
    this.end_time = EstablishmentModel.normalizeTime(params.end_time);
    this.status = params.status;
    this.created_at = params.created_at ?? new Date().toISOString();
    this.service_name = params.service_name;
    this.service_price = params.service_price;
    this.service_duration = params.service_duration;
    this.establishment_name = params.establishment_name;
    this.establishment_address = params.establishment_address;
    this.client_name = params.client_name;
    this.client_email = params.client_email;
  }

  /**
   * Deserializa un registro JSON de Supabase a una instancia de `ReservationModel`.
   */
  public static fromJson(json: ReservationJson): ReservationModel {
    const rawStatus = (json.status ?? 'pendiente').toLowerCase().trim() as ReservationStatus;
    const status: ReservationStatus = VALID_STATUSES.includes(rawStatus)
      ? rawStatus
      : 'pendiente';

    return new ReservationModel({
      id: String(json.id ?? ''),
      client_id: String(json.client_id ?? json.user_id ?? ''),
      establishment_id: String(json.establishment_id ?? ''),
      service_id: String(json.service_id ?? ''),
      reservation_date: String(json.reservation_date ?? json.date ?? ''),
      start_time: EstablishmentModel.normalizeTime(json.start_time ?? '09:00'),
      end_time: EstablishmentModel.normalizeTime(json.end_time ?? '09:30'),
      status,
      created_at: json.created_at ?? new Date().toISOString(),
      service_name: json.service_name,
      service_price: json.service_price,
      service_duration: json.service_duration,
      establishment_name: json.establishment_name,
      establishment_address: json.establishment_address,
      client_name: json.client_name,
      client_email: json.client_email,
    });
  }

  /**
   * Serializa el modelo para enviarlo a `/rest/v1/reservations`.
   */
  public toJson(includeId = false): Record<string, unknown> {
    const payload: Record<string, unknown> = {
      client_id: this.client_id,
      establishment_id: this.establishment_id,
      service_id: this.service_id,
      reservation_date: this.reservation_date,
      start_time: this.start_time,
      end_time: this.end_time,
      status: this.status,
    };

    if (includeId && this.id) {
      payload.id = this.id;
    }

    return payload;
  }

  /**
   * Retorna una nueva instancia enriquecida con los datos relacionados del negocio, servicio y cliente.
   */
  public withDetails(details: {
    service_name?: string;
    service_price?: number;
    service_duration?: number;
    establishment_name?: string;
    establishment_address?: string;
    client_name?: string;
    client_email?: string;
  }): ReservationModel {
    return new ReservationModel({
      id: this.id,
      client_id: this.client_id,
      establishment_id: this.establishment_id,
      service_id: this.service_id,
      reservation_date: this.reservation_date,
      start_time: this.start_time,
      end_time: this.end_time,
      status: this.status,
      created_at: this.created_at,
      service_name: details.service_name ?? this.service_name,
      service_price: details.service_price ?? this.service_price,
      service_duration: details.service_duration ?? this.service_duration,
      establishment_name: details.establishment_name ?? this.establishment_name,
      establishment_address: details.establishment_address ?? this.establishment_address,
      client_name: details.client_name ?? this.client_name,
      client_email: details.client_email ?? this.client_email,
    });
  }

  /**
   * Formatea la fecha actual local en formato `YYYY-MM-DD`.
   */
  public static getTodayDateString(now: Date = new Date()): string {
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Valida formato de fecha `YYYY-MM-DD`.
   */
  public static isValidDateFormat(dateStr: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
      return false;
    }
    const [year, month, day] = dateStr.split('-').map(Number);
    const parsed = new Date(year, month - 1, day);
    return (
      parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day
    );
  }

  /**
   * Regla de negocio: calcula `end_time` sumando `durationMinutes` a `startTime`.
   */
  public static calculateEndTime(startTime: string, durationMinutes: number): string {
    const startMinutes = EstablishmentModel.timeToMinutes(startTime);
    if (startMinutes < 0) {
      throw new Error('La hora de inicio no tiene formato HH:MM válido.');
    }
    if (durationMinutes <= 0) {
      throw new Error('La duración del servicio debe ser mayor a 0 minutos.');
    }
    const endMinutes = startMinutes + Math.round(durationMinutes);
    if (endMinutes > 23 * 60 + 59) {
      throw new Error('La hora de finalización supera el límite del día.');
    }
    return EstablishmentModel.minutesToTime(endMinutes);
  }

  /**
   * Regla de negocio: determina si una fecha (`YYYY-MM-DD`) y hora (`HH:MM`)
   * pertenecen al pasado respecto al reloj local actual.
   */
  public static isPastDateTime(
    dateStr: string,
    startTimeStr: string,
    now: Date = new Date(),
  ): boolean {
    if (!ReservationModel.isValidDateFormat(dateStr)) {
      return true;
    }
    if (!EstablishmentModel.isValidTimeFormat(EstablishmentModel.normalizeTime(startTimeStr))) {
      return true;
    }

    const [year, month, day] = dateStr.split('-').map(Number);
    const [hours, minutes] = EstablishmentModel.normalizeTime(startTimeStr).split(':').map(Number);
    const targetDateTime = new Date(year, month - 1, day, hours, minutes, 0, 0);

    return targetDateTime.getTime() <= now.getTime();
  }

  /**
   * Indica si la reservación ocupa un espacio en agenda (`pendiente` o `confirmada`).
   */
  public isActive(): boolean {
    return this.status === 'pendiente' || this.status === 'confirmada';
  }

  /**
   * Verifica si esta reservación activa se traslapa con el rango `[candidateStart, candidateEnd]`.
   * Se permiten citas exactamente contiguas (`endA === startB`).
   */
  public overlapsWith(candidateStart: string, candidateEnd: string): boolean {
    if (!this.isActive()) {
      return false;
    }

    const existingStart = EstablishmentModel.timeToMinutes(this.start_time);
    const existingEnd = EstablishmentModel.timeToMinutes(this.end_time);
    const start = EstablishmentModel.timeToMinutes(candidateStart);
    const end = EstablishmentModel.timeToMinutes(candidateEnd);

    if (existingStart < 0 || existingEnd < 0 || start < 0 || end < 0) {
      return false;
    }

    return start < existingEnd && end > existingStart;
  }

  /**
   * Evalúa si un rango horario `[candidateStart, candidateEnd]` choca contra
   * cualquier reservación activa (`pendiente` o `confirmada`).
   */
  public static hasOverlap(
    candidateStart: string,
    candidateEnd: string,
    existingReservations: ReservationModel[],
    excludeReservationId?: string,
  ): boolean {
    return existingReservations.some((reservation) => {
      if (excludeReservationId && reservation.id === excludeReservationId) {
        return false;
      }
      return reservation.overlapsWith(candidateStart, candidateEnd);
    });
  }

  /**
   * Validación integral antes de persistir una nueva reservación:
   * - Verifica fecha y hora válidas y no pasadas.
   * - Calcula `end_time` a partir de `service.duration_minutes`.
   * - Comprueba que el rango quede dentro del horario de apertura y cierre del establecimiento.
   * - Comprueba que no exista traslape con reservaciones activas del establecimiento en esa fecha.
   */
  public static validateAndBuildNew(params: {
    clientId: string;
    establishment: EstablishmentModel;
    service: ServiceModel;
    reservationDate: string;
    startTime: string;
    existingReservationsForDate: ReservationModel[];
    now?: Date;
  }): { reservation?: ReservationModel; error?: string } {
    const cleanDate = params.reservationDate.trim();
    const cleanStart = EstablishmentModel.normalizeTime(params.startTime);

    if (!params.clientId) {
      return { error: 'Debes iniciar sesión como cliente para agendar una cita.' };
    }
    if (!ReservationModel.isValidDateFormat(cleanDate)) {
      return { error: 'La fecha de reservación debe tener formato AAAA-MM-DD.' };
    }
    if (!EstablishmentModel.isValidTimeFormat(cleanStart)) {
      return { error: 'La hora de inicio debe tener formato HH:MM.' };
    }

    if (ReservationModel.isPastDateTime(cleanDate, cleanStart, params.now)) {
      return { error: 'No es posible agendar reservaciones en fechas u horas pasadas.' };
    }

    let calculatedEndTime: string;
    try {
      calculatedEndTime = ReservationModel.calculateEndTime(
        cleanStart,
        params.service.duration_minutes,
      );
    } catch (error) {
      return {
        error:
          error instanceof Error
            ? error.message
            : 'No fue posible calcular la hora de finalización.',
      };
    }

    if (!params.establishment.isWithinOperatingHours(cleanStart, calculatedEndTime)) {
      return {
        error: `El horario seleccionado (${cleanStart} - ${calculatedEndTime}) está fuera del horario de atención (${params.establishment.getFormattedSchedule()}).`,
      };
    }

    const sameDayReservations = params.existingReservationsForDate.filter(
      (item) => item.reservation_date === cleanDate,
    );

    if (ReservationModel.hasOverlap(cleanStart, calculatedEndTime, sameDayReservations)) {
      return {
        error: `El horario ${cleanStart} - ${calculatedEndTime} se traslapa con una reservación activa.`,
      };
    }

    const reservation = new ReservationModel({
      id: '',
      client_id: params.clientId,
      establishment_id: params.establishment.id,
      service_id: params.service.id,
      reservation_date: cleanDate,
      start_time: cleanStart,
      end_time: calculatedEndTime,
      status: 'pendiente',
      service_name: params.service.name,
      service_price: params.service.price,
      service_duration: params.service.duration_minutes,
      establishment_name: params.establishment.name,
      establishment_address: params.establishment.address,
    });

    return { reservation };
  }

  /**
   * Genera dinámicamente la grilla de horarios disponibles para una fecha y un servicio,
   * bloqueando bloques pasados, fuera de horario de cierre o traslapados con citas activas.
   */
  public static generateAvailableSlots(params: {
    establishment: EstablishmentModel;
    service: ServiceModel;
    reservationDate: string;
    existingReservationsForDate: ReservationModel[];
    stepMinutes?: number;
    now?: Date;
  }): TimeSlot[] {
    if (!ReservationModel.isValidDateFormat(params.reservationDate)) {
      return [];
    }

    const openMinutes = EstablishmentModel.timeToMinutes(params.establishment.open_time);
    const closeMinutes = EstablishmentModel.timeToMinutes(params.establishment.close_time);
    if (openMinutes < 0 || closeMinutes <= openMinutes) {
      return [];
    }

    const step = params.stepMinutes ?? Math.min(30, Math.max(15, params.service.duration_minutes));
    const slots: TimeSlot[] = [];
    const sameDayReservations = params.existingReservationsForDate.filter(
      (item) => item.reservation_date === params.reservationDate,
    );

    for (
      let cursor = openMinutes;
      cursor + params.service.duration_minutes <= closeMinutes;
      cursor += step
    ) {
      const startTime = EstablishmentModel.minutesToTime(cursor);
      const endTime = EstablishmentModel.minutesToTime(cursor + params.service.duration_minutes);

      if (ReservationModel.isPastDateTime(params.reservationDate, startTime, params.now)) {
        slots.push({
          startTime,
          endTime,
          available: false,
          reason: 'pasado',
        });
        continue;
      }

      if (!params.establishment.isWithinOperatingHours(startTime, endTime)) {
        slots.push({
          startTime,
          endTime,
          available: false,
          reason: 'fuera_horario',
        });
        continue;
      }

      if (ReservationModel.hasOverlap(startTime, endTime, sameDayReservations)) {
        slots.push({
          startTime,
          endTime,
          available: false,
          reason: 'ocupado',
        });
        continue;
      }

      slots.push({
        startTime,
        endTime,
        available: true,
      });
    }

    return slots;
  }

  /**
   * Reglas de transición de estado según el rol.
   */
  public canBeCancelledByClient(): boolean {
    return this.status === 'pendiente' || this.status === 'confirmada';
  }

  public canBeConfirmedByAdmin(): boolean {
    return this.status === 'pendiente';
  }

  public canBeCancelledByAdmin(): boolean {
    return this.status === 'pendiente' || this.status === 'confirmada';
  }

  public canBeFinalizedByAdmin(): boolean {
    return this.status === 'confirmada' || this.status === 'pendiente';
  }

  /**
   * Etiqueta legible del estado en español.
   */
  public getStatusLabel(): string {
    switch (this.status) {
      case 'pendiente':
        return 'Pendiente';
      case 'confirmada':
        return 'Confirmada';
      case 'cancelada':
        return 'Cancelada';
      case 'finalizada':
        return 'Finalizada';
    }
  }
}

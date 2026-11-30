/**
 * Modelo Gordo: Establecimiento (`src/models/EstablishmentModel.ts`)
 *
 * Encapsula los datos de un negocio y sus reglas de dominio:
 * - Normalización y conversión de horarios (`HH:MM` <-> minutos del día).
 * - Validación de campos obligatorios y coherencia entre `open_time` y `close_time`.
 * - Verificación de si un rango horario `[startTime, endTime]` cabe dentro
 *   del horario operativo del establecimiento.
 */

export interface EstablishmentJson {
  id?: string;
  admin_id?: string;
  owner_id?: string;
  user_id?: string;
  name?: string;
  description?: string;
  address?: string;
  open_time?: string;
  close_time?: string;
  created_at?: string;
}

export class EstablishmentModel {
  public readonly id: string;
  public readonly admin_id: string;
  public readonly name: string;
  public readonly description: string;
  public readonly address: string;
  public readonly open_time: string;
  public readonly close_time: string;
  public readonly created_at: string;

  constructor(params: {
    id: string;
    admin_id: string;
    name: string;
    description: string;
    address: string;
    open_time: string;
    close_time: string;
    created_at?: string;
  }) {
    this.id = params.id;
    this.admin_id = params.admin_id;
    this.name = params.name.trim();
    this.description = params.description.trim();
    this.address = params.address.trim();
    this.open_time = EstablishmentModel.normalizeTime(params.open_time);
    this.close_time = EstablishmentModel.normalizeTime(params.close_time);
    this.created_at = params.created_at ?? new Date().toISOString();
  }

  /**
   * Normaliza cadenas horarias de PostgreSQL (`09:00:00` o `9:00`) al formato estándar `HH:MM`.
   */
  public static normalizeTime(time: string | undefined | null): string {
    if (!time) {
      return '09:00';
    }
    const clean = time.trim();
    const match = clean.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
    if (!match) {
      return clean;
    }
    const hours = match[1].padStart(2, '0');
    const minutes = match[2].padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  /**
   * Valida si una cadena cumple estrictamente con formato `HH:MM` de 24 horas.
   */
  public static isValidTimeFormat(time: string): boolean {
    const match = time.trim().match(/^(\d{2}):(\d{2})$/);
    if (!match) {
      return false;
    }
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
  }

  /**
   * Convierte una hora `HH:MM` (o `HH:MM:SS`) en minutos transcurridos desde medianoche.
   */
  public static timeToMinutes(time: string): number {
    const normalized = EstablishmentModel.normalizeTime(time);
    const [hoursStr, minutesStr] = normalized.split(':');
    const hours = Number(hoursStr);
    const minutes = Number(minutesStr);
    if (Number.isNaN(hours) || Number.isNaN(minutes)) {
      return -1;
    }
    return hours * 60 + minutes;
  }

  /**
   * Convierte minutos desde medianoche a cadena `HH:MM`.
   */
  public static minutesToTime(totalMinutes: number): string {
    const safeMinutes = Math.max(0, Math.min(23 * 60 + 59, Math.floor(totalMinutes)));
    const hours = Math.floor(safeMinutes / 60);
    const minutes = safeMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  /**
   * Crea una instancia de `EstablishmentModel` desde un JSON de Supabase.
   */
  public static fromJson(json: EstablishmentJson): EstablishmentModel {
    return new EstablishmentModel({
      id: String(json.id ?? ''),
      admin_id: String(json.admin_id ?? json.owner_id ?? json.user_id ?? ''),
      name: String(json.name ?? ''),
      description: String(json.description ?? ''),
      address: String(json.address ?? ''),
      open_time: EstablishmentModel.normalizeTime(json.open_time ?? '09:00'),
      close_time: EstablishmentModel.normalizeTime(json.close_time ?? '18:00'),
      created_at: json.created_at ?? new Date().toISOString(),
    });
  }

  /**
   * Serializa el establecimiento para inserciones o actualizaciones en `/rest/v1/establishments`.
   */
  public toJson(includeId = false): Record<string, unknown> {
    const payload: Record<string, unknown> = {
      admin_id: this.admin_id,
      name: this.name,
      description: this.description,
      address: this.address,
      open_time: this.open_time,
      close_time: this.close_time,
    };

    if (includeId && this.id) {
      payload.id = this.id;
    }

    return payload;
  }

  /**
   * Valida las reglas de negocio del establecimiento antes de guardarlo.
   */
  public validate(): string | null {
    if (!this.name || this.name.length < 2) {
      return 'El nombre del establecimiento debe tener al menos 2 caracteres.';
    }
    if (!this.address || this.address.length < 4) {
      return 'La dirección del establecimiento es obligatoria.';
    }
    if (!EstablishmentModel.isValidTimeFormat(this.open_time)) {
      return 'El horario de apertura debe tener formato HH:MM (ej. 09:00).';
    }
    if (!EstablishmentModel.isValidTimeFormat(this.close_time)) {
      return 'El horario de cierre debe tener formato HH:MM (ej. 18:00).';
    }

    const openMinutes = EstablishmentModel.timeToMinutes(this.open_time);
    const closeMinutes = EstablishmentModel.timeToMinutes(this.close_time);
    if (openMinutes < 0 || closeMinutes < 0 || closeMinutes <= openMinutes) {
      return 'La hora de cierre debe ser posterior a la hora de apertura.';
    }

    return null;
  }

  /**
   * Regla de negocio: verifica si un rango horario `[startTime, endTime]`
   * se encuentra íntegramente dentro del horario de apertura y cierre.
   */
  public isWithinOperatingHours(startTime: string, endTime: string): boolean {
    const openMinutes = EstablishmentModel.timeToMinutes(this.open_time);
    const closeMinutes = EstablishmentModel.timeToMinutes(this.close_time);
    const startMinutes = EstablishmentModel.timeToMinutes(startTime);
    const endMinutes = EstablishmentModel.timeToMinutes(endTime);

    if (openMinutes < 0 || closeMinutes < 0 || startMinutes < 0 || endMinutes < 0) {
      return false;
    }

    return startMinutes >= openMinutes && endMinutes <= closeMinutes && endMinutes > startMinutes;
  }

  /**
   * Retorna el horario formateado para mostrar en tarjetas de negocio.
   */
  public getFormattedSchedule(): string {
    return `${this.open_time} - ${this.close_time}`;
  }
}

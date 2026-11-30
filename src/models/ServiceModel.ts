import { EstablishmentModel } from '@/models/EstablishmentModel';

/**
 * Modelo Gordo: Servicio (`src/models/ServiceModel.ts`)
 *
 * Representa un servicio ofrecido por un establecimiento e incluye reglas
 * de validación, cálculo de hora de término según su duración, formateo de
 * precio/duración y filtrado de búsqueda.
 */

export interface ServiceJson {
  id?: string;
  establishment_id?: string;
  name?: string;
  description?: string;
  price?: number | string;
  duration_minutes?: number | string;
  created_at?: string;
}

export class ServiceModel {
  public readonly id: string;
  public readonly establishment_id: string;
  public readonly name: string;
  public readonly description: string;
  public readonly price: number;
  public readonly duration_minutes: number;
  public readonly created_at: string;

  constructor(params: {
    id: string;
    establishment_id: string;
    name: string;
    description: string;
    price: number;
    duration_minutes: number;
    created_at?: string;
  }) {
    this.id = params.id;
    this.establishment_id = params.establishment_id;
    this.name = params.name.trim();
    this.description = params.description.trim();
    this.price = Number(params.price);
    this.duration_minutes = Math.round(Number(params.duration_minutes));
    this.created_at = params.created_at ?? new Date().toISOString();
  }

  /**
   * Construye un `ServiceModel` desde un registro JSON de Supabase.
   */
  public static fromJson(json: ServiceJson): ServiceModel {
    return new ServiceModel({
      id: String(json.id ?? ''),
      establishment_id: String(json.establishment_id ?? ''),
      name: String(json.name ?? ''),
      description: String(json.description ?? ''),
      price: Number(json.price ?? 0),
      duration_minutes: Number(json.duration_minutes ?? 30),
      created_at: json.created_at ?? new Date().toISOString(),
    });
  }

  /**
   * Serializa el modelo para enviarlo a `/rest/v1/services`.
   */
  public toJson(includeId = false): Record<string, unknown> {
    const payload: Record<string, unknown> = {
      establishment_id: this.establishment_id,
      name: this.name,
      description: this.description,
      price: this.price,
      duration_minutes: this.duration_minutes,
    };

    if (includeId && this.id) {
      payload.id = this.id;
    }

    return payload;
  }

  /**
   * Valida las reglas de dominio del servicio antes de crear o actualizar.
   */
  public validate(): string | null {
    if (!this.establishment_id) {
      return 'El servicio debe pertenecer a un establecimiento.';
    }
    if (!this.name || this.name.length < 2) {
      return 'El nombre del servicio debe tener al menos 2 caracteres.';
    }
    if (Number.isNaN(this.price) || this.price < 0) {
      return 'El precio del servicio debe ser un monto válido mayor o igual a 0.';
    }
    if (
      Number.isNaN(this.duration_minutes) ||
      this.duration_minutes < 5 ||
      this.duration_minutes > 480
    ) {
      return 'La duración del servicio debe estar entre 5 y 480 minutos.';
    }
    return null;
  }

  /**
   * Calcula el `end_time` sumando `duration_minutes` a la hora de inicio `HH:MM`.
   */
  public calculateEndTime(startTime: string): string {
    const startMinutes = EstablishmentModel.timeToMinutes(startTime);
    if (startMinutes < 0) {
      throw new Error('La hora de inicio no tiene un formato válido (HH:MM).');
    }
    const endMinutes = startMinutes + this.duration_minutes;
    if (endMinutes > 23 * 60 + 59) {
      throw new Error('La duración del servicio excede el límite del día.');
    }
    return EstablishmentModel.minutesToTime(endMinutes);
  }

  /**
   * Formatea el precio en moneda legible (`$250.00`).
   */
  public getFormattedPrice(): string {
    return `$${this.price.toFixed(2)}`;
  }

  /**
   * Formatea la duración en minutos u horas (`45 min`, `1 h 30 min`).
   */
  public getFormattedDuration(): string {
    if (this.duration_minutes < 60) {
      return `${this.duration_minutes} min`;
    }
    const hours = Math.floor(this.duration_minutes / 60);
    const remainingMinutes = this.duration_minutes % 60;
    return remainingMinutes > 0 ? `${hours} h ${remainingMinutes} min` : `${hours} h`;
  }

  /**
   * Evalúa si el servicio coincide con un texto de búsqueda.
   */
  public matchesSearch(query: string): boolean {
    const cleanQuery = query.trim().toLowerCase();
    if (!cleanQuery) {
      return true;
    }
    return (
      this.name.toLowerCase().includes(cleanQuery) ||
      this.description.toLowerCase().includes(cleanQuery)
    );
  }
}

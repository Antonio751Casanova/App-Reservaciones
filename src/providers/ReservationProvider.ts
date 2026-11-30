import { httpClient } from '@/config/supabase';
import { type ReservationJson, type ReservationStatus } from '@/models/ReservationModel';

/**
 * Proveedor HTTP de Reservaciones (`src/providers/ReservationProvider.ts`)
 *
 * Responsabilidad única (Patrón Provider):
 * Ejecutar únicamente peticiones HTTP CRUD (`GET`, `POST`, `PATCH`, `DELETE`)
 * mediante Axios hacia `/rest/v1/reservations`.
 */

export class ReservationProvider {
  private readonly resource = '/reservations';

  /**
   * GET: Obtiene todas las reservaciones de un cliente ordenadas de más reciente a más antigua.
   */
  public async getByClientId(clientId: string): Promise<ReservationJson[]> {
    const response = await httpClient.get<ReservationJson[]>(this.resource, {
      params: {
        client_id: `eq.${clientId}`,
        select: '*',
        order: 'reservation_date.desc,start_time.asc',
      },
    });
    return response.data;
  }

  /**
   * GET: Obtiene todas las reservaciones de un establecimiento.
   */
  public async getByEstablishmentId(establishmentId: string): Promise<ReservationJson[]> {
    const response = await httpClient.get<ReservationJson[]>(this.resource, {
      params: {
        establishment_id: `eq.${establishmentId}`,
        select: '*',
        order: 'reservation_date.desc,start_time.asc',
      },
    });
    return response.data;
  }

  /**
   * GET: Obtiene las reservaciones de un establecimiento para una fecha específica (`YYYY-MM-DD`).
   */
  public async getByEstablishmentAndDate(
    establishmentId: string,
    reservationDate: string,
  ): Promise<ReservationJson[]> {
    const response = await httpClient.get<ReservationJson[]>(this.resource, {
      params: {
        establishment_id: `eq.${establishmentId}`,
        reservation_date: `eq.${reservationDate}`,
        select: '*',
        order: 'start_time.asc',
      },
    });
    return response.data;
  }

  /**
   * GET: Obtiene una reservación puntual por ID.
   */
  public async getById(id: string): Promise<ReservationJson | null> {
    const response = await httpClient.get<ReservationJson[]>(this.resource, {
      params: {
        id: `eq.${id}`,
        select: '*',
        limit: 1,
      },
    });
    return response.data[0] ?? null;
  }

  /**
   * POST: Crea una nueva reservación en Supabase.
   */
  public async create(payload: Record<string, unknown>): Promise<ReservationJson> {
    const response = await httpClient.post<ReservationJson[]>(this.resource, payload);
    return response.data[0];
  }

  /**
   * PATCH: Actualiza el estado (`pendiente`, `confirmada`, `cancelada`, `finalizada`) de una cita.
   */
  public async updateStatus(
    id: string,
    status: ReservationStatus,
  ): Promise<ReservationJson> {
    const response = await httpClient.patch<ReservationJson[]>(
      this.resource,
      { status },
      {
        params: {
          id: `eq.${id}`,
        },
      },
    );
    return response.data[0];
  }

  /**
   * DELETE: Elimina una reservación por ID.
   */
  public async remove(id: string): Promise<void> {
    await httpClient.delete(this.resource, {
      params: {
        id: `eq.${id}`,
      },
    });
  }
}

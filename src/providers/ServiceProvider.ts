import { httpClient } from '@/config/supabase';
import { type ServiceJson } from '@/models/ServiceModel';

/**
 * Proveedor HTTP de Servicios (`src/providers/ServiceProvider.ts`)
 *
 * Responsabilidad única (Patrón Provider):
 * Realizar exclusivamente peticiones CRUD (`GET`, `POST`, `PATCH`, `DELETE`)
 * con Axios hacia `/rest/v1/services`.
 */

export class ServiceProvider {
  private readonly resource = '/services';

  /**
   * GET: Lista todos los servicios disponibles.
   */
  public async getAll(): Promise<ServiceJson[]> {
    const response = await httpClient.get<ServiceJson[]>(this.resource, {
      params: {
        select: '*',
        order: 'name.asc',
      },
    });
    return response.data;
  }

  /**
   * GET: Lista servicios filtrados por establecimiento.
   */
  public async getByEstablishmentId(establishmentId: string): Promise<ServiceJson[]> {
    const response = await httpClient.get<ServiceJson[]>(this.resource, {
      params: {
        establishment_id: `eq.${establishmentId}`,
        select: '*',
        order: 'name.asc',
      },
    });
    return response.data;
  }

  /**
   * GET: Busca servicios por nombre o descripción usando filtros PostgREST `ilike`.
   */
  public async searchByText(query: string, establishmentId?: string): Promise<ServiceJson[]> {
    const cleanQuery = query.trim();
    const params: Record<string, string> = {
      select: '*',
      order: 'name.asc',
    };

    if (establishmentId) {
      params.establishment_id = `eq.${establishmentId}`;
    }

    if (cleanQuery) {
      params.or = `(name.ilike.*${cleanQuery}*,description.ilike.*${cleanQuery}*)`;
    }

    const response = await httpClient.get<ServiceJson[]>(this.resource, { params });
    return response.data;
  }

  /**
   * GET: Obtiene un servicio puntual por su ID.
   */
  public async getById(id: string): Promise<ServiceJson | null> {
    const response = await httpClient.get<ServiceJson[]>(this.resource, {
      params: {
        id: `eq.${id}`,
        select: '*',
        limit: 1,
      },
    });
    return response.data[0] ?? null;
  }

  /**
   * POST: Crea un nuevo servicio en un establecimiento.
   */
  public async create(payload: Record<string, unknown>): Promise<ServiceJson> {
    const response = await httpClient.post<ServiceJson[]>(this.resource, payload);
    return response.data[0];
  }

  /**
   * PATCH: Modifica los campos de un servicio existente.
   */
  public async update(id: string, payload: Record<string, unknown>): Promise<ServiceJson> {
    const response = await httpClient.patch<ServiceJson[]>(this.resource, payload, {
      params: {
        id: `eq.${id}`,
      },
    });
    return response.data[0];
  }

  /**
   * DELETE: Elimina un servicio por su ID.
   */
  public async remove(id: string): Promise<void> {
    await httpClient.delete(this.resource, {
      params: {
        id: `eq.${id}`,
      },
    });
  }
}

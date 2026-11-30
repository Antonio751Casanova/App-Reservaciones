import { AxiosError } from 'axios';

import { httpClient } from '@/config/supabase';
import { type EstablishmentJson } from '@/models/EstablishmentModel';

/**
 * Proveedor HTTP de Establecimientos (`src/providers/EstablishmentProvider.ts`)
 *
 * Responsabilidad única (Patrón Provider):
 * Ejecutar únicamente peticiones HTTP CRUD (`GET`, `POST`, `PATCH`, `DELETE`)
 * mediante Axios hacia `${EXPO_PUBLIC_SUPABASE_URL}/rest/v1/establishments`.
 */

export class EstablishmentProvider {
  private readonly resource = '/establishments';

  /**
   * GET: Lista todos los establecimientos ordenados alfabéticamente.
   */
  public async getAll(): Promise<EstablishmentJson[]> {
    const response = await httpClient.get<EstablishmentJson[]>(this.resource, {
      params: {
        select: '*',
        order: 'name.asc',
      },
    });
    return response.data;
  }

  /**
   * GET: Obtiene un establecimiento específico por su ID.
   */
  public async getById(id: string): Promise<EstablishmentJson | null> {
    const response = await httpClient.get<EstablishmentJson[]>(this.resource, {
      params: {
        id: `eq.${id}`,
        select: '*',
        limit: 1,
      },
    });
    return response.data[0] ?? null;
  }

  /**
   * GET: Obtiene el establecimiento perteneciente a un administrador (`admin_id`).
   */
  public async getByAdminId(adminId: string): Promise<EstablishmentJson | null> {
    try {
      const response = await httpClient.get<EstablishmentJson[]>(this.resource, {
        params: {
          admin_id: `eq.${adminId}`,
          select: '*',
          limit: 1,
        },
      });
      return response.data[0] ?? null;
    } catch (error) {
      if (this.isMissingColumnError(error, 'admin_id')) {
        const fallbackResponse = await httpClient.get<EstablishmentJson[]>(this.resource, {
          params: {
            owner_id: `eq.${adminId}`,
            select: '*',
            limit: 1,
          },
        });
        return fallbackResponse.data[0] ?? null;
      }
      throw error;
    }
  }

  /**
   * POST: Crea un nuevo establecimiento.
   */
  public async create(payload: Record<string, unknown>): Promise<EstablishmentJson> {
    try {
      const response = await httpClient.post<EstablishmentJson[]>(this.resource, payload);
      return response.data[0];
    } catch (error) {
      if (this.isMissingColumnError(error, 'admin_id') && 'admin_id' in payload) {
        const { admin_id, ...rest } = payload;
        const fallbackResponse = await httpClient.post<EstablishmentJson[]>(this.resource, {
          ...rest,
          owner_id: admin_id,
        });
        return fallbackResponse.data[0];
      }
      throw error;
    }
  }

  /**
   * PATCH: Actualiza parcialmente un establecimiento existente.
   */
  public async update(
    id: string,
    payload: Record<string, unknown>,
  ): Promise<EstablishmentJson> {
    const response = await httpClient.patch<EstablishmentJson[]>(this.resource, payload, {
      params: {
        id: `eq.${id}`,
      },
    });
    return response.data[0];
  }

  /**
   * DELETE: Elimina un establecimiento por ID.
   */
  public async remove(id: string): Promise<void> {
    await httpClient.delete(this.resource, {
      params: {
        id: `eq.${id}`,
      },
    });
  }

  private isMissingColumnError(error: unknown, columnName: string): boolean {
    if (!(error instanceof AxiosError)) {
      return false;
    }
    const body = JSON.stringify(error.response?.data ?? '').toLowerCase();
    return body.includes(columnName.toLowerCase()) && error.response?.status === 400;
  }
}

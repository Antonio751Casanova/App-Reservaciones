import { extractApiErrorMessage } from '@/config/supabase';
import { ServiceModel } from '@/models/ServiceModel';
import { ServiceProvider } from '@/providers/ServiceProvider';

/**
 * Repositorio de Servicios (`src/repositories/ServiceRepository.ts`)
 *
 * Responsabilidad (Patrón Repository):
 * Coordinar `ServiceProvider`, validar los datos mediante el modelo gordo
 * `ServiceModel` y transformar los resultados JSON en instancias de `ServiceModel`.
 */

export class ServiceRepository {
  constructor(private readonly serviceProvider: ServiceProvider) {}

  public async getAll(): Promise<ServiceModel[]> {
    try {
      const rows = await this.serviceProvider.getAll();
      return rows.map((row) => ServiceModel.fromJson(row));
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'No se pudieron cargar los servicios.'));
    }
  }

  public async getByEstablishment(establishmentId: string): Promise<ServiceModel[]> {
    try {
      const rows = await this.serviceProvider.getByEstablishmentId(establishmentId);
      return rows.map((row) => ServiceModel.fromJson(row));
    } catch (error) {
      throw new Error(
        extractApiErrorMessage(error, 'No se pudieron cargar los servicios del negocio.'),
      );
    }
  }

  public async search(query: string, establishmentId?: string): Promise<ServiceModel[]> {
    try {
      const rows = await this.serviceProvider.searchByText(query, establishmentId);
      return rows.map((row) => ServiceModel.fromJson(row));
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Error al buscar servicios.'));
    }
  }

  public async create(params: {
    establishmentId: string;
    name: string;
    description: string;
    price: number;
    durationMinutes: number;
  }): Promise<ServiceModel> {
    const model = new ServiceModel({
      id: '',
      establishment_id: params.establishmentId,
      name: params.name,
      description: params.description,
      price: params.price,
      duration_minutes: params.durationMinutes,
    });

    const validationError = model.validate();
    if (validationError) {
      throw new Error(validationError);
    }

    try {
      const created = await this.serviceProvider.create(model.toJson(false));
      return ServiceModel.fromJson(created);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'No se pudo crear el servicio.'));
    }
  }

  public async update(params: {
    id: string;
    establishmentId: string;
    name: string;
    description: string;
    price: number;
    durationMinutes: number;
  }): Promise<ServiceModel> {
    const model = new ServiceModel({
      id: params.id,
      establishment_id: params.establishmentId,
      name: params.name,
      description: params.description,
      price: params.price,
      duration_minutes: params.durationMinutes,
    });

    const validationError = model.validate();
    if (validationError) {
      throw new Error(validationError);
    }

    try {
      const updated = await this.serviceProvider.update(params.id, {
        name: model.name,
        description: model.description,
        price: model.price,
        duration_minutes: model.duration_minutes,
      });
      return ServiceModel.fromJson(updated);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'No se pudo actualizar el servicio.'));
    }
  }

  public async delete(serviceId: string): Promise<void> {
    try {
      await this.serviceProvider.remove(serviceId);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'No se pudo eliminar el servicio.'));
    }
  }
}

import { extractApiErrorMessage } from '@/config/supabase';
import { EstablishmentModel } from '@/models/EstablishmentModel';
import { EstablishmentProvider } from '@/providers/EstablishmentProvider';

/**
 * Repositorio de Establecimientos (`src/repositories/EstablishmentRepository.ts`)
 *
 * Responsabilidad (Patrón Repository):
 * Coordinar `EstablishmentProvider` y aplicar las validaciones del modelo gordo
 * `EstablishmentModel` antes de devolver instancias tipadas de dominio.
 */

export class EstablishmentRepository {
  constructor(private readonly establishmentProvider: EstablishmentProvider) {}

  public async getAll(): Promise<EstablishmentModel[]> {
    try {
      const rows = await this.establishmentProvider.getAll();
      return rows.map((row) => EstablishmentModel.fromJson(row));
    } catch (error) {
      throw new Error(
        extractApiErrorMessage(error, 'No se pudieron cargar los establecimientos.'),
      );
    }
  }

  public async getById(id: string): Promise<EstablishmentModel | null> {
    try {
      const row = await this.establishmentProvider.getById(id);
      return row ? EstablishmentModel.fromJson(row) : null;
    } catch (error) {
      throw new Error(
        extractApiErrorMessage(error, 'No se pudo obtener el detalle del establecimiento.'),
      );
    }
  }

  public async getByAdminId(adminId: string): Promise<EstablishmentModel | null> {
    try {
      const row = await this.establishmentProvider.getByAdminId(adminId);
      return row ? EstablishmentModel.fromJson(row) : null;
    } catch (error) {
      throw new Error(
        extractApiErrorMessage(error, 'No se pudo consultar tu establecimiento.'),
      );
    }
  }

  public async create(params: {
    adminId: string;
    name: string;
    description: string;
    address: string;
    openTime: string;
    closeTime: string;
  }): Promise<EstablishmentModel> {
    const model = new EstablishmentModel({
      id: '',
      admin_id: params.adminId,
      name: params.name,
      description: params.description,
      address: params.address,
      open_time: params.openTime,
      close_time: params.closeTime,
    });

    const validationError = model.validate();
    if (validationError) {
      throw new Error(validationError);
    }

    try {
      const created = await this.establishmentProvider.create(model.toJson(false));
      return EstablishmentModel.fromJson(created);
    } catch (error) {
      throw new Error(
        extractApiErrorMessage(error, 'No fue posible registrar el establecimiento.'),
      );
    }
  }

  public async update(params: {
    id: string;
    adminId: string;
    name: string;
    description: string;
    address: string;
    openTime: string;
    closeTime: string;
  }): Promise<EstablishmentModel> {
    const model = new EstablishmentModel({
      id: params.id,
      admin_id: params.adminId,
      name: params.name,
      description: params.description,
      address: params.address,
      open_time: params.openTime,
      close_time: params.closeTime,
    });

    const validationError = model.validate();
    if (validationError) {
      throw new Error(validationError);
    }

    try {
      const updated = await this.establishmentProvider.update(params.id, {
        name: model.name,
        description: model.description,
        address: model.address,
        open_time: model.open_time,
        close_time: model.close_time,
      });
      return EstablishmentModel.fromJson(updated);
    } catch (error) {
      throw new Error(
        extractApiErrorMessage(error, 'No fue posible actualizar el establecimiento.'),
      );
    }
  }
}

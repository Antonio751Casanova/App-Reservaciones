import { Bloc } from '@/bloc/Bloc';
import { type EstablishmentEvent } from '@/bloc/establishment/EstablishmentEvent';
import {
  type EstablishmentState,
  initialEstablishmentState,
} from '@/bloc/establishment/EstablishmentState';
import { extractApiErrorMessage } from '@/config/supabase';
import { EstablishmentRepository } from '@/repositories/EstablishmentRepository';

/**
 * BLoC de Establecimientos (`src/bloc/establishment/EstablishmentBloc.ts`)
 *
 * Administra el listado general de negocios (para clientes) y la creación o
 * edición del establecimiento propio del administrador.
 */

export class EstablishmentBloc extends Bloc<EstablishmentEvent, EstablishmentState> {
  constructor(private readonly establishmentRepository: EstablishmentRepository) {
    super(initialEstablishmentState);
  }

  protected async onEvent(event: EstablishmentEvent): Promise<void> {
    switch (event.type) {
      case 'LOAD_ESTABLISHMENTS':
        await this.handleLoadEstablishments();
        return;
      case 'LOAD_ESTABLISHMENT_BY_ID':
        await this.handleLoadById(event.payload.establishmentId);
        return;
      case 'LOAD_ADMIN_ESTABLISHMENT':
        await this.handleLoadAdminEstablishment(event.payload.adminId);
        return;
      case 'CREATE_ESTABLISHMENT':
        await this.handleCreateEstablishment(event.payload);
        return;
      case 'UPDATE_ESTABLISHMENT':
        await this.handleUpdateEstablishment(event.payload);
        return;
      case 'CLEAR_ESTABLISHMENT_MESSAGES':
        this.emit({
          ...this.currentState,
          errorMessage: null,
          successMessage: null,
        });
        return;
      case 'RESET_ESTABLISHMENTS':
        this.emit(initialEstablishmentState);
        return;
    }
  }

  private async handleLoadEstablishments(): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'loading',
      errorMessage: null,
    });

    try {
      const establishments = await this.establishmentRepository.getAll();
      this.emit({
        ...this.currentState,
        status: 'loaded',
        establishments,
        errorMessage: null,
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(error, 'Error al cargar establecimientos.'),
      });
    }
  }

  private async handleLoadById(establishmentId: string): Promise<void> {
    const cachedMatch =
      this.currentState.establishments.find((item) => item.id === establishmentId) ?? null;

    this.emit({
      ...this.currentState,
      status: 'loading',
      selectedEstablishment: cachedMatch,
      errorMessage: null,
    });

    try {
      const establishment = await this.establishmentRepository.getById(establishmentId);
      if (!establishment) {
        this.emit({
          ...this.currentState,
          status: 'error',
          selectedEstablishment: null,
          errorMessage: 'No se encontró el establecimiento solicitado.',
        });
        return;
      }

      this.emit({
        ...this.currentState,
        status: 'loaded',
        selectedEstablishment: establishment,
        errorMessage: null,
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(error, 'Error al consultar el establecimiento.'),
      });
    }
  }

  private async handleLoadAdminEstablishment(adminId: string): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'loading',
      errorMessage: null,
      successMessage: null,
    });

    try {
      const adminEstablishment = await this.establishmentRepository.getByAdminId(adminId);
      this.emit({
        ...this.currentState,
        status: 'loaded',
        adminEstablishment,
        errorMessage: null,
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(error, 'Error al cargar tu establecimiento.'),
      });
    }
  }

  private async handleCreateEstablishment(payload: {
    adminId: string;
    name: string;
    description: string;
    address: string;
    openTime: string;
    closeTime: string;
  }): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'saving',
      errorMessage: null,
      successMessage: null,
    });

    try {
      const created = await this.establishmentRepository.create(payload);
      const updatedList = [...this.currentState.establishments, created];
      this.emit({
        ...this.currentState,
        status: 'saved',
        adminEstablishment: created,
        establishments: updatedList,
        errorMessage: null,
        successMessage: 'Establecimiento registrado correctamente.',
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(error, 'No se pudo crear el establecimiento.'),
      });
    }
  }

  private async handleUpdateEstablishment(payload: {
    id: string;
    adminId: string;
    name: string;
    description: string;
    address: string;
    openTime: string;
    closeTime: string;
  }): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'saving',
      errorMessage: null,
      successMessage: null,
    });

    try {
      const updated = await this.establishmentRepository.update(payload);
      const updatedList = this.currentState.establishments.map((item) =>
        item.id === updated.id ? updated : item,
      );
      this.emit({
        ...this.currentState,
        status: 'saved',
        adminEstablishment: updated,
        establishments: updatedList,
        errorMessage: null,
        successMessage: 'Datos del establecimiento actualizados.',
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(error, 'No se pudo actualizar el establecimiento.'),
      });
    }
  }
}

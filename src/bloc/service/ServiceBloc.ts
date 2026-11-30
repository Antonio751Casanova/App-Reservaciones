import { Bloc } from '@/bloc/Bloc';
import { type ServiceEvent } from '@/bloc/service/ServiceEvent';
import { initialServiceState, type ServiceState } from '@/bloc/service/ServiceState';
import { extractApiErrorMessage } from '@/config/supabase';
import { ServiceRepository } from '@/repositories/ServiceRepository';

/**
 * BLoC de Servicios (`src/bloc/service/ServiceBloc.ts`)
 *
 * Maneja el CRUD de servicios por establecimiento y la búsqueda dinámica
 * de servicios para clientes y administradores.
 */

export class ServiceBloc extends Bloc<ServiceEvent, ServiceState> {
  constructor(private readonly serviceRepository: ServiceRepository) {
    super(initialServiceState);
  }

  protected async onEvent(event: ServiceEvent): Promise<void> {
    switch (event.type) {
      case 'LOAD_ALL_SERVICES':
        await this.handleLoadAll();
        return;
      case 'LOAD_SERVICES_BY_ESTABLISHMENT':
        await this.handleLoadByEstablishment(event.payload.establishmentId);
        return;
      case 'SEARCH_SERVICES':
        await this.handleSearch(event.payload.query, event.payload.establishmentId);
        return;
      case 'CREATE_SERVICE':
        await this.handleCreate(event.payload);
        return;
      case 'UPDATE_SERVICE':
        await this.handleUpdate(event.payload);
        return;
      case 'DELETE_SERVICE':
        await this.handleDelete(event.payload.serviceId);
        return;
      case 'CLEAR_SERVICE_MESSAGES':
        this.emit({
          ...this.currentState,
          errorMessage: null,
          successMessage: null,
        });
        return;
      case 'RESET_SERVICES':
        this.emit(initialServiceState);
        return;
    }
  }

  private async handleLoadAll(): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'loading',
      errorMessage: null,
    });

    try {
      const allServices = await this.serviceRepository.getAll();
      const query = this.currentState.searchQuery;
      const filtered = query
        ? allServices.filter((svc) => svc.matchesSearch(query))
        : allServices;

      this.emit({
        ...this.currentState,
        status: 'loaded',
        allServices,
        services: filtered,
        errorMessage: null,
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(error, 'Error al cargar servicios.'),
      });
    }
  }

  private async handleLoadByEstablishment(establishmentId: string): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'loading',
      errorMessage: null,
    });

    try {
      const services = await this.serviceRepository.getByEstablishment(establishmentId);
      this.emit({
        ...this.currentState,
        status: 'loaded',
        services,
        errorMessage: null,
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(error, 'Error al cargar servicios del negocio.'),
      });
    }
  }

  private async handleSearch(query: string, establishmentId?: string): Promise<void> {
    const cleanQuery = query.trim();
    this.emit({
      ...this.currentState,
      searchQuery: query,
      status: 'loading',
      errorMessage: null,
    });

    try {
      const results = await this.serviceRepository.search(cleanQuery, establishmentId);
      this.emit({
        ...this.currentState,
        status: 'loaded',
        searchQuery: query,
        services: results,
        ...(establishmentId || cleanQuery ? {} : { allServices: results }),
        errorMessage: null,
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(error, 'No se pudo realizar la búsqueda.'),
      });
    }
  }

  private async handleCreate(payload: {
    establishmentId: string;
    name: string;
    description: string;
    price: number;
    durationMinutes: number;
  }): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'saving',
      errorMessage: null,
      successMessage: null,
    });

    try {
      const created = await this.serviceRepository.create(payload);
      this.emit({
        ...this.currentState,
        status: 'saved',
        services: [...this.currentState.services, created],
        allServices: [...this.currentState.allServices, created],
        errorMessage: null,
        successMessage: 'Servicio creado correctamente.',
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(error, 'No se pudo crear el servicio.'),
      });
    }
  }

  private async handleUpdate(payload: {
    id: string;
    establishmentId: string;
    name: string;
    description: string;
    price: number;
    durationMinutes: number;
  }): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'saving',
      errorMessage: null,
      successMessage: null,
    });

    try {
      const updated = await this.serviceRepository.update(payload);
      this.emit({
        ...this.currentState,
        status: 'saved',
        services: this.currentState.services.map((item) =>
          item.id === updated.id ? updated : item,
        ),
        allServices: this.currentState.allServices.map((item) =>
          item.id === updated.id ? updated : item,
        ),
        errorMessage: null,
        successMessage: 'Servicio actualizado correctamente.',
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(error, 'No se pudo actualizar el servicio.'),
      });
    }
  }

  private async handleDelete(serviceId: string): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'saving',
      errorMessage: null,
      successMessage: null,
    });

    try {
      await this.serviceRepository.delete(serviceId);
      this.emit({
        ...this.currentState,
        status: 'saved',
        services: this.currentState.services.filter((item) => item.id !== serviceId),
        allServices: this.currentState.allServices.filter((item) => item.id !== serviceId),
        errorMessage: null,
        successMessage: 'Servicio eliminado correctamente.',
      });
    } catch (error) {
      this.emit({
        ...this.currentState,
        status: 'error',
        errorMessage: extractApiErrorMessage(error, 'No se pudo eliminar el servicio.'),
      });
    }
  }
}

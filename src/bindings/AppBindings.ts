import { AuthBloc } from '@/bloc/auth/AuthBloc';
import { EstablishmentBloc } from '@/bloc/establishment/EstablishmentBloc';
import { NotificationBloc } from '@/bloc/notification/NotificationBloc';
import { ReservationBloc } from '@/bloc/reservation/ReservationBloc';
import { ServiceBloc } from '@/bloc/service/ServiceBloc';
import { AuthProvider } from '@/providers/AuthProvider';
import { EstablishmentProvider } from '@/providers/EstablishmentProvider';
import { ReservationProvider } from '@/providers/ReservationProvider';
import { ServiceProvider } from '@/providers/ServiceProvider';
import { StorageProvider } from '@/providers/StorageProvider';
import { AuthRepository } from '@/repositories/AuthRepository';
import { EstablishmentRepository } from '@/repositories/EstablishmentRepository';
import { ReservationRepository } from '@/repositories/ReservationRepository';
import { ServiceRepository } from '@/repositories/ServiceRepository';
import { NotificationService } from '@/services/NotificationService';
import { SessionService } from '@/services/SessionService';

/**
 * Contenedor de Inyección de Dependencias (`src/bindings/AppBindings.ts`)
 *
 * Inspirado en la clase `Bindings` de GetX:
 * Centraliza el grafo completo de dependencias siguiendo estrictamente la cadena:
 *   Providers -> Services -> Repositories -> BLoCs
 *
 * Ventajas arquitectónicas:
 * - Ninguna pantalla ni controller instancia directamente dependencias de red o datos.
 * - Facilita pruebas unitarias y reemplazo de implementaciones mediante inyección.
 * - Mantiene instancias singleton compartidas entre pantallas sin prop-drilling.
 */

class AppBindingsContainer {
  // 1. Providers (Comunicación externa: HTTP Axios, Supabase Auth y AsyncStorage)
  private _storageProvider?: StorageProvider;
  private _authProvider?: AuthProvider;
  private _establishmentProvider?: EstablishmentProvider;
  private _serviceProvider?: ServiceProvider;
  private _reservationProvider?: ReservationProvider;

  // 2. Services (Singletons globales en memoria)
  private _sessionService?: SessionService;
  private _notificationService?: NotificationService;

  // 3. Repositories (Coordinación Provider -> Fat Model)
  private _authRepository?: AuthRepository;
  private _establishmentRepository?: EstablishmentRepository;
  private _serviceRepository?: ServiceRepository;
  private _reservationRepository?: ReservationRepository;

  // 4. BLoCs (Streams RxJS de Eventos -> Estados)
  private _authBloc?: AuthBloc;
  private _establishmentBloc?: EstablishmentBloc;
  private _serviceBloc?: ServiceBloc;
  private _reservationBloc?: ReservationBloc;
  private _notificationBloc?: NotificationBloc;

  private initialized = false;

  /**
   * Inicializa explícitamente las dependencias principales (equivalente a `dependencies()` en GetX Binding).
   */
  public init(): void {
    if (this.initialized) {
      return;
    }

    void this.authBloc;
    void this.establishmentBloc;
    void this.serviceBloc;
    void this.reservationBloc;
    void this.notificationBloc;
    this.initialized = true;
  }

  public get storageProvider(): StorageProvider {
    return (this._storageProvider ??= new StorageProvider());
  }

  public get authProvider(): AuthProvider {
    return (this._authProvider ??= new AuthProvider());
  }

  public get establishmentProvider(): EstablishmentProvider {
    return (this._establishmentProvider ??= new EstablishmentProvider());
  }

  public get serviceProvider(): ServiceProvider {
    return (this._serviceProvider ??= new ServiceProvider());
  }

  public get reservationProvider(): ReservationProvider {
    return (this._reservationProvider ??= new ReservationProvider());
  }

  public get sessionService(): SessionService {
    return (this._sessionService ??= SessionService.getInstance(this.storageProvider));
  }

  public get notificationService(): NotificationService {
    return (this._notificationService ??= NotificationService.getInstance());
  }

  public get authRepository(): AuthRepository {
    return (this._authRepository ??= new AuthRepository(
      this.authProvider,
      this.sessionService,
    ));
  }

  public get establishmentRepository(): EstablishmentRepository {
    return (this._establishmentRepository ??= new EstablishmentRepository(
      this.establishmentProvider,
    ));
  }

  public get serviceRepository(): ServiceRepository {
    return (this._serviceRepository ??= new ServiceRepository(this.serviceProvider));
  }

  public get reservationRepository(): ReservationRepository {
    return (this._reservationRepository ??= new ReservationRepository(
      this.reservationProvider,
      this.establishmentProvider,
      this.serviceProvider,
      this.authProvider,
      this.notificationService,
    ));
  }

  public get authBloc(): AuthBloc {
    return (this._authBloc ??= new AuthBloc(this.authRepository));
  }

  public get establishmentBloc(): EstablishmentBloc {
    return (this._establishmentBloc ??= new EstablishmentBloc(
      this.establishmentRepository,
    ));
  }

  public get serviceBloc(): ServiceBloc {
    return (this._serviceBloc ??= new ServiceBloc(this.serviceRepository));
  }

  public get reservationBloc(): ReservationBloc {
    return (this._reservationBloc ??= new ReservationBloc(this.reservationRepository));
  }

  public get notificationBloc(): NotificationBloc {
    return (this._notificationBloc ??= new NotificationBloc(this.notificationService));
  }

  /**
   * Reinicia el estado de los BLoCs de dominio y desconecta Realtime al cerrar sesión.
   */
  public resetSessionBoundBlocs(): void {
    this.notificationBloc.add({ type: 'DISCONNECT_REALTIME' });
    this.establishmentBloc.add({ type: 'RESET_ESTABLISHMENTS' });
    this.serviceBloc.add({ type: 'RESET_SERVICES' });
    this.reservationBloc.add({ type: 'RESET_RESERVATIONS' });
  }
}

export const AppBindings = new AppBindingsContainer();

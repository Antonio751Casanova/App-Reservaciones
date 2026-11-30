# Guía de Exposición — Arquitectura BLoC + GetX en React Native (Expo)

Documento de referencia con las ubicaciones exactas (`Archivo:LíneaInicio-LíneaFin`), fragmentos de código y explicación arquitectónica de los **6 conceptos del curso** implementados en el proyecto.

---

## 1. Binding, Middleware y Routes

### 1.1 Binding (Contenedor de Inyección de Dependencias)
- **Ubicación:** `src/bindings/AppBindings.ts:119-149` (grafo completo en `src/bindings/AppBindings.ts:31-162`)

```ts
  public get reservationRepository(): ReservationRepository {
    return (this._reservationRepository ??= new ReservationRepository(
      this.reservationProvider,
      this.establishmentProvider,
      this.serviceProvider,
      this.authProvider,
      this.notificationService,
    ));
  }
```

```ts
  public get reservationBloc(): ReservationBloc {
    return (this._reservationBloc ??= new ReservationBloc(this.reservationRepository));
  }
```

- **Qué hace y por qué cumple el patrón:** Inspirado en la clase `Bindings` de GetX, `AppBindingsContainer` centraliza la instanciación perezosa (*lazy singleton*) y el cableado de dependencias siguiendo la cadena estricta `Providers -> Services -> Repositories -> BLoCs`. Ninguna pantalla ni controller instancia directamente clientes HTTP ni repositorios.

### 1.2 Middleware de Autenticación y Roles
- **Ubicación:** `src/app/_layout.tsx:93-129`

```ts
    const routeSegments: readonly string[] = segments;
    const currentGroup = routeSegments[0];
    const inAuthGroup = currentGroup === '(auth)';
    const inClientGroup =
      currentGroup === '(cliente)' ||
      routeSegments.includes('establishment') ||
      routeSegments.includes('reservations');
    const inAdminGroup = currentGroup === '(admin)';
```

```ts
    if (authState.status === 'authenticated' && authState.user) {
      if (authState.user.isAdmin()) {
        if (!inAdminGroup) {
          router.replace('/(admin)');
        }
        return;
      }

      if (authState.user.isClient()) {
        if (inClientGroup) {
          return;
        }
        router.replace('/(cliente)');
      }
      return;
    }
```

- **Qué hace y por qué cumple el patrón:** Equivalente a `GetMiddleware` de GetX sobre **Expo Router**. Observa reactivamente el `AuthBloc` mediante `useBloc` y protege los grupos de rutas `(auth)`, `(cliente)` y `(admin)`, redirigiendo automáticamente según el estado de sesión y el rol del usuario sin invadir las subrutas internas válidas.

### 1.3 Routes (Definición de Navegadores y Rutas)
- **Ubicación:** `src/app/_layout.tsx:134-143`

```tsx
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
        }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(cliente)" />
        <Stack.Screen name="(admin)" />
      </Stack>
```

- **Qué hace y por qué cumple el patrón:** Define la jerarquía de rutas basada en archivos de Expo Router separando las rutas públicas (`(auth)`), las de cliente (`(cliente)`) y las de administrador (`(admin)`), cada una con su propio `_layout.tsx` como guardia secundario.

---

## 2. Manejadores de Estado — Patrón BLoC

### 2.1 Eventos (`ReservationEvent`)
- **Ubicación:** `src/bloc/reservation/ReservationEvent.ts:7-25`

```ts
export type ReservationEvent =
  | {
      type: 'LOAD_AVAILABLE_SLOTS';
      payload: {
        establishmentId: string;
        serviceId: string;
        reservationDate: string;
      };
    }
  | {
      type: 'CREATE_RESERVATION';
      payload: {
        clientId: string;
        establishmentId: string;
        serviceId: string;
        reservationDate: string;
        startTime: string;
      };
    }
```

- **Qué hace y por qué cumple el patrón:** Modela mediante una unión discriminada las intenciones explícitas de la vista hacia el `ReservationBloc` (consultar disponibilidad, crear, cancelar, confirmar o finalizar citas), evitando que la UI ejecute llamadas directas.

### 2.2 Estados (`ReservationState`)
- **Ubicación:** `src/bloc/reservation/ReservationState.ts:15-26`

```ts
export type ReservationBlocStatus = 'initial' | 'loading' | 'success' | 'error';

export interface ReservationState {
  status: ReservationBlocStatus;
  slots: TimeSlot[];
  reservations: ReservationModel[];
  selectedEstablishment: EstablishmentModel | null;
  selectedService: ServiceModel | null;
  lastCreatedReservation: ReservationModel | null;
  actionMessage: string | null;
  errorMessage: string | null;
}
```

- **Qué hace y por qué cumple el patrón:** Representa un estado inmutable único con ciclo `initial -> loading -> success | error`, permitiendo a la interfaz reaccionar de forma predecible ante cargas, resultados exitosos y errores de negocio.

### 2.3 Lógica del BLoC (`ReservationBloc`)
- **Ubicación:** `src/bloc/reservation/ReservationBloc.ts:106-141` (despacho de eventos en `src/bloc/reservation/ReservationBloc.ts:26-40`)

```ts
    this.emit({
      ...this.currentState,
      status: 'loading',
      errorMessage: null,
      actionMessage: null,
      lastCreatedReservation: null,
    });

    try {
      const created = await this.reservationRepository.createReservation(payload);
```

- **Qué hace y por qué cumple el patrón:** Transforma cada `ReservationEvent` recibido en una secuencia de estados emitidos (`loading` y luego `success` o `error`), delegando la persistencia y reglas de dominio al `ReservationRepository`.

---

## 3. Streams y Observables

### 3.1 Clase Base `Bloc<Event, State>` con RxJS
- **Ubicación:** `src/bloc/Bloc.ts:14-32` (`add` y `emit` en `src/bloc/Bloc.ts:44-59`)

```ts
export abstract class Bloc<Event, State> {
  private readonly eventSubject = new Subject<Event>();
  private readonly stateSubject: BehaviorSubject<State>;
  private readonly eventSubscription: Subscription;
  private isDisposed = false;

  protected constructor(initialState: State) {
    this.stateSubject = new BehaviorSubject<State>(initialState);
    this.eventSubscription = this.eventSubject.subscribe((event) => {
      void this.handleEventSafely(event);
    });
  }
```

- **Qué hace y por qué cumple el patrón:** Utiliza `Subject<Event>` como flujo de entrada unidireccional (`add(event)`) y `BehaviorSubject<State>` como flujo de salida (`state$`) que conserva el último estado emitido para cualquier nuevo suscriptor.

### 3.2 Hook Genérico `useBloc`
- **Ubicación:** `src/bloc/useBloc.ts:13-28`

```ts
export function useBloc<Event, State>(bloc: Bloc<Event, State>): State {
  const [state, setState] = useState<State>(() => bloc.currentState);

  useEffect(() => {
    setState(bloc.currentState);
    const subscription = bloc.state$.subscribe((nextState) => {
      setState(nextState);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [bloc]);

  return state;
}
```

- **Qué hace y por qué cumple el patrón:** Conecta los componentes funcionales de React Native al `Observable` `state$` del BLoC y ejecuta `subscription.unsubscribe()` automáticamente al desmontarse el componente para prevenir fugas de memoria.

### 3.3 Stream Realtime (`NotificationService`)
- **Ubicación:** `src/services/NotificationService.ts:99-114` (exposición de Observables en `src/services/NotificationService.ts:58-64`)

```ts
    this.channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'reservations',
          ...(filter ? { filter } : {}),
        },
        (payload) => this.handlePostgresChange(payload),
      )
      .subscribe((status) => {
        this.connectedSubject.next(status === 'SUBSCRIBED');
      });
```

- **Qué hace y por qué cumple el patrón:** Convierte eventos WebSocket (`postgres_changes`) de Supabase Realtime en un `Observable<RealtimeNotification>` (`notifications$`) mediante un `Subject` de RxJS, que `NotificationBloc` escucha para actualizar el banner en tiempo real.

---

## 4. Modelo Gordo y Repositorios

### 4.1 Modelo Gordo (`ReservationModel`)
- **Ubicación:** `src/models/ReservationModel.ts:270-285` y `src/models/ReservationModel.ts:334-365`

```ts
  public overlapsWith(candidateStart: string, candidateEnd: string): boolean {
    if (!this.isActive()) {
      return false;
    }

    const existingStart = EstablishmentModel.timeToMinutes(this.start_time);
    const existingEnd = EstablishmentModel.timeToMinutes(this.end_time);
    const start = EstablishmentModel.timeToMinutes(candidateStart);
    const end = EstablishmentModel.timeToMinutes(candidateEnd);

    if (existingStart < 0 || existingEnd < 0 || start < 0 || end < 0) {
      return false;
    }

    return start < existingEnd && end > existingStart;
  }
```

```ts
    if (ReservationModel.isPastDateTime(cleanDate, cleanStart, params.now)) {
      return { error: 'No es posible agendar reservaciones en fechas u horas pasadas.' };
    }

    let calculatedEndTime: string;
    try {
      calculatedEndTime = ReservationModel.calculateEndTime(
        cleanStart,
        params.service.duration_minutes,
      );
    } catch (error) {
```

- **Qué hace y por qué cumple el patrón:** En el patrón *Fat Model*, el modelo no es un DTO pasivo: encapsula la serialización (`fromJson`/`toJson`) y todas las reglas de dominio (impedir fechas pasadas, calcular `end_time`, validar horario de apertura/cierre y detectar traslapes con citas activas).

### 4.2 Repositorio (`ReservationRepository`)
- **Ubicación:** `src/repositories/ReservationRepository.ts:115-138`

```ts
      const validation = ReservationModel.validateAndBuildNew({
        clientId: params.clientId,
        establishment,
        service,
        reservationDate: params.reservationDate,
        startTime: params.startTime,
        existingReservationsForDate: existingReservations,
      });

      if (validation.error || !validation.reservation) {
        throw new Error(validation.error ?? 'No se pudo validar la reservación.');
      }

      const createdJson = await this.reservationProvider.create(
        validation.reservation.toJson(false),
      );
```

- **Qué hace y por qué cumple el patrón:** Coordina múltiples Providers (`ReservationProvider`, `EstablishmentProvider`, `ServiceProvider`, `AuthProvider`), ejecuta las validaciones del modelo gordo antes de persistir y devuelve siempre instancias hidratadas de `ReservationModel`.

---

## 5. Proveedores

### 5.1 Cliente HTTP Axios y Headers (`src/config/supabase.ts`)
- **Ubicación:** `src/config/supabase.ts:102-138`

```ts
export const httpClient: AxiosInstance = axios.create({
  baseURL: SUPABASE_REST_URL,
  timeout: 15000,
  headers: {
    apikey: SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  },
});
```

```ts
    config.headers = config.headers ?? {};
    config.headers.apikey = SUPABASE_ANON_KEY;
    config.headers.Authorization = `Bearer ${token || SUPABASE_ANON_KEY}`;

    return config;
```

- **Qué hace y por qué cumple el patrón:** Centraliza la comunicación hacia `/rest/v1/` con Axios e inyecta automáticamente las cabeceras `apikey` y `Authorization` en cada petición saliente.

### 5.2 Proveedor REST (`ReservationProvider`)
- **Ubicación:** `src/providers/ReservationProvider.ts:78-100`

```ts
  public async create(payload: Record<string, unknown>): Promise<ReservationJson> {
    const response = await httpClient.post<ReservationJson[]>(this.resource, payload);
    return response.data[0];
  }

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
```

- **Qué hace y por qué cumple el patrón:** Su única responsabilidad es ejecutar operaciones CRUD HTTP (`GET`, `POST`, `PATCH`, `DELETE`) contra `/rest/v1/reservations`, sin lógica de negocio ni manejo de estado.

### 5.3 Proveedor Local (`StorageProvider`)
- **Ubicación:** `src/providers/StorageProvider.ts:31-50`

```ts
  public async saveSession(params: {
    accessToken: string;
    refreshToken?: string | null;
    user: UserJson;
  }): Promise<void> {
    if (this.isServerRender()) {
      return;
    }

    const pairs: [string, string][] = [
      [STORAGE_KEYS.ACCESS_TOKEN, params.accessToken],
      [STORAGE_KEYS.USER_PROFILE, JSON.stringify(params.user)],
    ];
```

- **Qué hace y por qué cumple el patrón:** Aísla por completo el acceso a `AsyncStorage` para guardar, leer y limpiar tokens JWT y perfil serializado localmente.

---

## 6. Service y Controller Flaco

### 6.1 Service Singleton (`SessionService`)
- **Ubicación:** `src/services/SessionService.ts:31-43` y `src/services/SessionService.ts:60-75`

```ts
  public static getInstance(storageProvider?: StorageProvider): SessionService {
    if (!SessionService.instance) {
      SessionService.instance = new SessionService(storageProvider);
    }
    return SessionService.instance;
  }

  public get currentUser$(): Observable<UserModel | null> {
    return this.userSubject.asObservable();
  }
```

```ts
  public async setSession(params: {
    user: UserModel;
    accessToken: string;
    refreshToken?: string | null;
  }): Promise<void> {
    this.accessToken = params.accessToken;
    this.refreshToken = params.refreshToken ?? null;
    setHttpAuthToken(params.accessToken);
    this.userSubject.next(params.user);
```

- **Qué hace y por qué cumple el patrón:** Inspirado en `GetxService`, vive como *Singleton* global durante todo el ciclo de vida de la app, manteniendo en memoria al `UserModel` activo, sincronizando el token de Axios y delegando la persistencia en `StorageProvider`.

### 6.2 Controller Flaco (`useClientController`)
- **Ubicación:** `src/hooks/useClientController.ts:14-31` y `src/hooks/useClientController.ts:44-52`

```ts
export function useClientController() {
  const authState = useBloc(AppBindings.authBloc);
  const establishmentState = useBloc(AppBindings.establishmentBloc);
  const serviceState = useBloc(AppBindings.serviceBloc);
  const reservationState = useBloc(AppBindings.reservationBloc);
  const notificationState = useBloc(AppBindings.notificationBloc);

  const loadExploreData = useCallback(() => {
    AppBindings.establishmentBloc.add({ type: 'LOAD_ESTABLISHMENTS' });
    AppBindings.serviceBloc.add({ type: 'LOAD_ALL_SERVICES' });
  }, []);
```

```ts
  const loadAvailableSlots = useCallback(
    (params: { establishmentId: string; serviceId: string; reservationDate: string }) => {
      AppBindings.reservationBloc.add({
        type: 'LOAD_AVAILABLE_SLOTS',
        payload: params,
      });
    },
    [],
  );
```

- **Qué hace y por qué cumple el patrón:** Implementa el patrón *Thin Controller* (GetX): no contiene validaciones ni peticiones HTTP; únicamente expone el estado reactivo de los BLoCs (`useBloc`) y despacha eventos (`bloc.add(...)`) desde las vistas.

# App Reservaciones — Gestión de Servicios y Citas

Aplicación móvil multiplataforma para la gestión de establecimientos, servicios y reservaciones con soporte para dos roles (**Cliente** y **Administrador**), validaciones de disponibilidad en tiempo real y notificaciones en vivo mediante Supabase Realtime.

## Funcionalidades principales

- **Autenticación con roles:** Registro e inicio de sesión como `cliente` o `admin`, persistencia local de sesión con `AsyncStorage` y protección automática de rutas por rol.
- **Rol Cliente:**
  - Exploración de establecimientos y búsqueda en tiempo real por servicios o negocios.
  - Previsualización de servicios destacados con precio en cada tarjeta de negocio.
  - Reserva paso a paso (servicio, selector horizontal de 14 días y cuadrícula dinámica de horarios disponibles bloqueando horas pasadas, ocupadas o fuera de horario).
  - Historial de citas (`Próximas` e `Historial`), cancelación de citas activas y alertas visuales en tiempo real ante cambios de estado.
- **Rol Administrador:**
  - Registro y edición del establecimiento con selectores táctiles de horario (`open_time` y `close_time`).
  - CRUD completo de servicios en modal con chips rápidos de duración.
  - Panel de citas recibidas con filtros por estado y acciones directas (`Confirmar`, `Finalizar`, `Cancelar`).

## Stack tecnológico

- **React Native** + **Expo** (SDK 58)
- **Expo Router** (enrutamiento basado en archivos y middleware de rutas)
- **TypeScript** (modo estricto)
- **BLoC con RxJS** (`Subject`, `BehaviorSubject`, `Observable`)
- **Axios** (consumo del API REST `/rest/v1/` de Supabase)
- **Supabase** (PostgreSQL, Supabase Auth y Supabase Realtime)
- **AsyncStorage** (persistencia local de sesión)
- **@expo/vector-icons** (`Ionicons`)

## Arquitectura y estructura de `src/`

El proyecto combina el patrón **BLoC (RxJS)** con los principios arquitectónicos de **GetX** (*Bindings*, *Services*, *Thin Controllers*, *Fat Models*, *Providers*, *Repositories* y *Middleware*):

```text
src/
├── app/            # Rutas, layouts y middleware de Expo Router ((auth), (cliente), (admin))
├── bindings/       # Contenedor de inyección de dependencias (AppBindings.ts)
├── bloc/           # Clase base Bloc<E, S>, hook useBloc y BLoCs (auth, establishment, service, reservation, notification)
├── components/     # Componentes visuales reutilizables (ScreenHeader, StatusBadge, NotificationBanner)
├── config/         # Configuración de Supabase Auth/Realtime e instancia Axios (/rest/v1/)
├── hooks/          # Controllers flacos (useAuthController, useClientController, useAdminController)
├── models/         # Modelos gordos con serialización y reglas de negocio (User, Establishment, Service, Reservation)
├── providers/      # Comunicación externa CRUD con Axios y almacenamiento local con AsyncStorage
├── repositories/   # Coordinación entre Providers, Services y Modelos gordos
├── services/       # Singletons globales (SessionService, NotificationService)
├── theme/          # Paleta de colores centralizada (colors.ts)
└── utils/          # Utilidades multiplataforma (alerts.ts)
```

> Para revisar los puntos exactos de cada patrón arquitectónico con archivo y rango de líneas, consulta [GUIA_EXPOSICION.md](./GUIA_EXPOSICION.md).

## Requisitos previos

- **Node.js LTS** (v20 o superior) y **npm**
- **Expo Go** instalado en tu dispositivo móvil (Android/iOS) o un emulador configurado
- Un proyecto activo en **Supabase**

## Configuración y ejecución

1. **Configurar la base de datos en Supabase:**
   - Abre el **SQL Editor** en tu proyecto de Supabase, pega y ejecuta el contenido completo de `database/schema.sql`.
   - En el panel de Supabase ve a **Authentication -> Providers -> Email** y desactiva **Confirm email** para permitir inicio de sesión inmediato tras el registro.

2. **Configurar variables de entorno:**
   - Copia `.env.example` a `.env` en la raíz del proyecto:
     ```bash
     cp .env.example .env
     ```
   - Completa `.env` con las credenciales de tu proyecto Supabase (`Project Settings -> API`):
     ```env
     EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
     EXPO_PUBLIC_SUPABASE_ANON_KEY=tu_anon_public_key
     ```

3. **Instalar dependencias:**
   ```bash
   npm install
   ```

4. **Iniciar la aplicación:**
   ```bash
   npx expo start
   ```
   Escanea el código QR con **Expo Go** o presiona `a` (Android), `i` (iOS) o `w` (Web).

## Verificación de tipos

```bash
npx tsc --noEmit
```

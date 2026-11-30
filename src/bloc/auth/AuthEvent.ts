import { type UserRole } from '@/models/UserModel';

/**
 * Eventos de Autenticación (`src/bloc/auth/AuthEvent.ts`)
 *
 * Representan las intenciones del usuario o del ciclo de vida de la app
 * enviadas al `AuthBloc` mediante `authBloc.add(...)`.
 */

export type AuthEvent =
  | { type: 'RESTORE_SESSION' }
  | { type: 'LOGIN'; payload: { email: string; password: string } }
  | {
      type: 'REGISTER';
      payload: {
        fullName: string;
        email: string;
        password: string;
        role: UserRole;
      };
    }
  | { type: 'LOGOUT' }
  | { type: 'CLEAR_AUTH_FEEDBACK' };

import { UserModel } from '@/models/UserModel';

/**
 * Estados de Autenticación (`src/bloc/auth/AuthState.ts`)
 *
 * Modela los posibles estados emitidos por `AuthBloc` a través de `state$`:
 * - `initial`: antes de verificar si hay sesión guardada.
 * - `loading`: procesando login, registro, cierre o restauración.
 * - `authenticated`: usuario autenticado con su `UserModel` y rol.
 * - `unauthenticated`: sin sesión activa.
 * - `pending_confirmation`: registro exitoso pendiente de confirmar correo.
 * - `error`: fallo en autenticación o validación.
 */

export type AuthStatus =
  | 'initial'
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'pending_confirmation'
  | 'error';

export interface AuthState {
  status: AuthStatus;
  user: UserModel | null;
  errorMessage: string | null;
  infoMessage: string | null;
}

export const initialAuthState: AuthState = {
  status: 'initial',
  user: null,
  errorMessage: null,
  infoMessage: null,
};

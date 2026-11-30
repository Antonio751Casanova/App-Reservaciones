import { useCallback } from 'react';

import { useBloc } from '@/bloc/useBloc';
import { AppBindings } from '@/bindings/AppBindings';
import { type UserRole } from '@/models/UserModel';

/**
 * Controller Flaco de Autenticación (`src/hooks/useAuthController.ts`)
 *
 * Inspirado en el patrón "Thin Controller" de GetX combinado con BLoC:
 * - No almacena lógica de negocio ni realiza peticiones HTTP directamente.
 * - Observa el `AuthBloc` mediante `useBloc`.
 * - Despacha eventos (`bloc.add(...)`) a solicitud de las pantallas de Login/Registro/Perfil.
 */

export function useAuthController() {
  const authState = useBloc(AppBindings.authBloc);

  const restoreSession = useCallback(() => {
    AppBindings.authBloc.add({ type: 'RESTORE_SESSION' });
  }, []);

  const login = useCallback((email: string, password: string) => {
    AppBindings.authBloc.add({
      type: 'LOGIN',
      payload: { email, password },
    });
  }, []);

  const register = useCallback(
    (params: { fullName: string; email: string; password: string; role: UserRole }) => {
      AppBindings.authBloc.add({
        type: 'REGISTER',
        payload: params,
      });
    },
    [],
  );

  const logout = useCallback(() => {
    AppBindings.resetSessionBoundBlocs();
    AppBindings.authBloc.add({ type: 'LOGOUT' });
  }, []);

  const clearFeedback = useCallback(() => {
    AppBindings.authBloc.add({ type: 'CLEAR_AUTH_FEEDBACK' });
  }, []);

  return {
    authState,
    user: authState.user,
    isLoading: authState.status === 'loading' || authState.status === 'initial',
    isAuthenticated: authState.status === 'authenticated' && Boolean(authState.user),
    errorMessage: authState.errorMessage,
    infoMessage: authState.infoMessage,
    restoreSession,
    login,
    register,
    logout,
    clearFeedback,
  };
}

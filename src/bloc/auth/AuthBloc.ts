import { type AuthEvent } from '@/bloc/auth/AuthEvent';
import { type AuthState, initialAuthState } from '@/bloc/auth/AuthState';
import { Bloc } from '@/bloc/Bloc';
import { extractApiErrorMessage } from '@/config/supabase';
import { AuthRepository } from '@/repositories/AuthRepository';

/**
 * BLoC de Autenticación (`src/bloc/auth/AuthBloc.ts`)
 *
 * Gestiona el ciclo completo de sesión mediante Streams RxJS:
 * - Restauración de sesión al abrir la aplicación.
 * - Inicio de sesión.
 * - Registro con selección de rol (`cliente` o `admin`).
 * - Cierre de sesión.
 */

export class AuthBloc extends Bloc<AuthEvent, AuthState> {
  constructor(private readonly authRepository: AuthRepository) {
    super(initialAuthState);
  }

  protected async onEvent(event: AuthEvent): Promise<void> {
    switch (event.type) {
      case 'RESTORE_SESSION':
        await this.handleRestoreSession();
        return;
      case 'LOGIN':
        await this.handleLogin(event.payload.email, event.payload.password);
        return;
      case 'REGISTER':
        await this.handleRegister(event.payload);
        return;
      case 'LOGOUT':
        await this.handleLogout();
        return;
      case 'CLEAR_AUTH_FEEDBACK':
        this.emit({
          ...this.currentState,
          status: this.currentState.user ? 'authenticated' : 'unauthenticated',
          errorMessage: null,
          infoMessage: null,
        });
        return;
    }
  }

  private async handleRestoreSession(): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'loading',
      errorMessage: null,
      infoMessage: null,
    });

    const user = await this.authRepository.restoreSession();
    if (user) {
      this.emit({
        status: 'authenticated',
        user,
        errorMessage: null,
        infoMessage: null,
      });
      return;
    }

    this.emit({
      status: 'unauthenticated',
      user: null,
      errorMessage: null,
      infoMessage: null,
    });
  }

  private async handleLogin(email: string, password: string): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'loading',
      errorMessage: null,
      infoMessage: null,
    });

    try {
      const user = await this.authRepository.login(email, password);
      this.emit({
        status: 'authenticated',
        user,
        errorMessage: null,
        infoMessage: null,
      });
    } catch (error) {
      this.emit({
        status: 'error',
        user: null,
        errorMessage: extractApiErrorMessage(error, 'Error al iniciar sesión.'),
        infoMessage: null,
      });
    }
  }

  private async handleRegister(payload: {
    fullName: string;
    email: string;
    password: string;
    role: 'cliente' | 'admin';
  }): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'loading',
      errorMessage: null,
      infoMessage: null,
    });

    try {
      const result = await this.authRepository.register(payload);

      if (result.requiresEmailConfirmation || !result.user) {
        this.emit({
          status: 'pending_confirmation',
          user: null,
          errorMessage: null,
          infoMessage:
            'Registro creado. Revisa tu correo electrónico para confirmar tu cuenta antes de iniciar sesión.',
        });
        return;
      }

      this.emit({
        status: 'authenticated',
        user: result.user,
        errorMessage: null,
        infoMessage: null,
      });
    } catch (error) {
      this.emit({
        status: 'error',
        user: null,
        errorMessage: extractApiErrorMessage(error, 'Error al registrar usuario.'),
        infoMessage: null,
      });
    }
  }

  private async handleLogout(): Promise<void> {
    this.emit({
      ...this.currentState,
      status: 'loading',
      errorMessage: null,
      infoMessage: null,
    });

    await this.authRepository.logout();
    this.emit({
      status: 'unauthenticated',
      user: null,
      errorMessage: null,
      infoMessage: null,
    });
  }
}

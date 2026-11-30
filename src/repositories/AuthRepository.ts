import { extractApiErrorMessage } from '@/config/supabase';
import { UserModel, type UserRole } from '@/models/UserModel';
import { AuthProvider } from '@/providers/AuthProvider';
import { SessionService } from '@/services/SessionService';

/**
 * Repositorio de Autenticación (`src/repositories/AuthRepository.ts`)
 *
 * Responsabilidad (Patrón Repository):
 * Actuar como puente entre los Providers (fuentes externas) y los BLoCs,
 * coordinando autenticación, lectura/escritura del perfil en `/rest/v1/profiles`,
 * persistencia en `SessionService` y devolviendo siempre instancias de `UserModel`.
 */

export interface RegisterResult {
  user: UserModel | null;
  requiresEmailConfirmation: boolean;
}

export class AuthRepository {
  constructor(
    private readonly authProvider: AuthProvider,
    private readonly sessionService: SessionService,
  ) {}

  /**
   * Inicia sesión, obtiene o sincroniza el perfil y guarda la sesión activa.
   */
  public async login(email: string, password: string): Promise<UserModel> {
    const validationError = UserModel.validateCredentials(email, password);
    if (validationError) {
      throw new Error(validationError);
    }

    try {
      const authSession = await this.authProvider.signInWithPassword(email, password);
      let profileJson = await this.authProvider.getProfileById(authSession.userId);

      if (!profileJson) {
        const metaName =
          (authSession.userMetadata.full_name as string | undefined) ??
          (authSession.userMetadata.name as string | undefined) ??
          authSession.email.split('@')[0];
        const metaRole =
          authSession.userMetadata.role === 'admin' ? 'admin' : ('cliente' as UserRole);

        profileJson = await this.authProvider.upsertProfile({
          id: authSession.userId,
          email: authSession.email,
          full_name: metaName,
          role: metaRole,
        });
      }

      const user = UserModel.fromJson({
        ...profileJson,
        id: profileJson.id || authSession.userId,
        email: profileJson.email || authSession.email,
      });

      await this.sessionService.setSession({
        user,
        accessToken: authSession.accessToken,
        refreshToken: authSession.refreshToken,
      });

      return user;
    } catch (error) {
      throw new Error(
        extractApiErrorMessage(error, 'No fue posible iniciar sesión. Verifica tus credenciales.'),
      );
    }
  }

  /**
   * Registra un usuario nuevo con rol (`cliente` o `admin`) y guarda su perfil en `profiles`.
   */
  public async register(params: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
  }): Promise<RegisterResult> {
    const validationError = UserModel.validateRegistration(params);
    if (validationError) {
      throw new Error(validationError);
    }

    try {
      const signUpResult = await this.authProvider.signUpWithPassword(params);

      if (signUpResult.requiresEmailConfirmation || !signUpResult.accessToken) {
        return {
          user: null,
          requiresEmailConfirmation: true,
        };
      }

      const profileJson = await this.authProvider.upsertProfile({
        id: signUpResult.userId,
        email: signUpResult.email,
        full_name: params.fullName.trim(),
        role: params.role,
      });

      const user = UserModel.fromJson({
        ...profileJson,
        id: signUpResult.userId,
        email: signUpResult.email,
        full_name: profileJson.full_name ?? params.fullName.trim(),
        role: profileJson.role ?? params.role,
      });

      await this.sessionService.setSession({
        user,
        accessToken: signUpResult.accessToken,
        refreshToken: signUpResult.refreshToken,
      });

      return {
        user,
        requiresEmailConfirmation: false,
      };
    } catch (error) {
      throw new Error(
        extractApiErrorMessage(error, 'No se pudo completar el registro de usuario.'),
      );
    }
  }

  /**
   * Restaura una sesión previa desde Supabase Auth / AsyncStorage al iniciar la app.
   */
  public async restoreSession(): Promise<UserModel | null> {
    try {
      const currentSession = await this.authProvider.getCurrentAuthSession();
      if (currentSession) {
        try {
          const remoteProfile = await this.authProvider.getProfileById(currentSession.userId);
          if (remoteProfile) {
            const user = UserModel.fromJson({
              ...remoteProfile,
              id: remoteProfile.id || currentSession.userId,
              email: remoteProfile.email || currentSession.email,
            });
            await this.sessionService.setSession({
              user,
              accessToken: currentSession.accessToken,
              refreshToken: currentSession.refreshToken,
            });
            return user;
          }
        } catch {
          // Si falla la red, intentamos respaldar con caché local en AsyncStorage
        }

        const stored = await this.sessionService.loadStoredSession();
        if (stored.user) {
          return stored.user;
        }

        const fallbackUser = UserModel.fromJson({
          id: currentSession.userId,
          email: currentSession.email,
          full_name:
            (currentSession.userMetadata.full_name as string | undefined) ??
            (currentSession.userMetadata.name as string | undefined) ??
            currentSession.email.split('@')[0],
          role: currentSession.userMetadata.role === 'admin' ? 'admin' : 'cliente',
        });

        await this.sessionService.setSession({
          user: fallbackUser,
          accessToken: currentSession.accessToken,
          refreshToken: currentSession.refreshToken,
        });
        return fallbackUser;
      }

      const stored = await this.sessionService.loadStoredSession();
      if (stored.user && stored.accessToken) {
        return stored.user;
      }

      return null;
    } catch {
      return null;
    }
  }

  /**
   * Cierra sesión remota y limpia la sesión local.
   */
  public async logout(): Promise<void> {
    try {
      await this.authProvider.signOut();
    } finally {
      await this.sessionService.clearSession();
    }
  }
}

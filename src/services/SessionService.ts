import { BehaviorSubject, type Observable } from 'rxjs';

import { setHttpAuthToken } from '@/config/supabase';
import { UserModel } from '@/models/UserModel';
import { StorageProvider } from '@/providers/StorageProvider';

/**
 * Servicio Singleton de Sesión (`src/services/SessionService.ts`)
 *
 * Inspirado en el concepto `GetxService` de GetX:
 * Permanece vivo en memoria durante todo el ciclo de vida de la aplicación,
 * manteniendo sincronizados el usuario autenticado (`UserModel`), el token JWT
 * utilizado por Axios y la persistencia local mediante `StorageProvider`.
 */

export class SessionService {
  private static instance: SessionService | null = null;

  private readonly storageProvider: StorageProvider;
  private readonly userSubject = new BehaviorSubject<UserModel | null>(null);
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  private constructor(storageProvider?: StorageProvider) {
    this.storageProvider = storageProvider ?? new StorageProvider();
  }

  /**
   * Retorna la instancia única (Singleton) del servicio de sesión.
   */
  public static getInstance(storageProvider?: StorageProvider): SessionService {
    if (!SessionService.instance) {
      SessionService.instance = new SessionService(storageProvider);
    }
    return SessionService.instance;
  }

  /**
   * Stream reactivo con el usuario actual (`null` si no ha iniciado sesión).
   */
  public get currentUser$(): Observable<UserModel | null> {
    return this.userSubject.asObservable();
  }

  public get currentUser(): UserModel | null {
    return this.userSubject.getValue();
  }

  public get token(): string | null {
    return this.accessToken;
  }

  public isAuthenticated(): boolean {
    return Boolean(this.userSubject.getValue() && this.accessToken);
  }

  /**
   * Establece la sesión activa en memoria, en el interceptor de Axios y en AsyncStorage.
   */
  public async setSession(params: {
    user: UserModel;
    accessToken: string;
    refreshToken?: string | null;
  }): Promise<void> {
    this.accessToken = params.accessToken;
    this.refreshToken = params.refreshToken ?? null;
    setHttpAuthToken(params.accessToken);
    this.userSubject.next(params.user);

    await this.storageProvider.saveSession({
      accessToken: params.accessToken,
      refreshToken: this.refreshToken,
      user: params.user.toJson(),
    });
  }

  /**
   * Restaura la sesión almacenada en AsyncStorage hacia la memoria.
   */
  public async loadStoredSession(): Promise<{
    user: UserModel | null;
    accessToken: string | null;
  }> {
    const stored = await this.storageProvider.getSession();
    if (!stored.accessToken || !stored.user) {
      return { user: null, accessToken: null };
    }

    const user = UserModel.fromJson(stored.user);
    this.accessToken = stored.accessToken;
    this.refreshToken = stored.refreshToken;
    setHttpAuthToken(stored.accessToken);
    this.userSubject.next(user);

    return { user, accessToken: stored.accessToken };
  }

  /**
   * Limpia por completo la sesión en memoria, Axios y AsyncStorage.
   */
  public async clearSession(): Promise<void> {
    this.accessToken = null;
    this.refreshToken = null;
    setHttpAuthToken(null);
    this.userSubject.next(null);
    await this.storageProvider.clearSession();
  }
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { type UserJson } from '@/models/UserModel';

/**
 * Proveedor de Almacenamiento Local (`src/providers/StorageProvider.ts`)
 *
 * Responsabilidad única (Patrón Provider):
 * Encapsular toda lectura y escritura hacia `AsyncStorage` para persistir
 * localmente la sesión del usuario y tokens JWT, sin contener lógica de negocio.
 */

const STORAGE_KEYS = {
  ACCESS_TOKEN: '@app_reservaciones/access_token',
  REFRESH_TOKEN: '@app_reservaciones/refresh_token',
  USER_PROFILE: '@app_reservaciones/user_profile',
} as const;

export interface StoredSession {
  accessToken: string | null;
  refreshToken: string | null;
  user: UserJson | null;
}

export class StorageProvider {
  private isServerRender(): boolean {
    return Platform.OS === 'web' && typeof window === 'undefined';
  }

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

    if (params.refreshToken) {
      pairs.push([STORAGE_KEYS.REFRESH_TOKEN, params.refreshToken]);
    }

    await AsyncStorage.multiSet(pairs);
  }

  public async saveUserProfile(user: UserJson): Promise<void> {
    if (this.isServerRender()) {
      return;
    }
    await AsyncStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(user));
  }

  public async getSession(): Promise<StoredSession> {
    if (this.isServerRender()) {
      return { accessToken: null, refreshToken: null, user: null };
    }

    const entries = await AsyncStorage.multiGet([
      STORAGE_KEYS.ACCESS_TOKEN,
      STORAGE_KEYS.REFRESH_TOKEN,
      STORAGE_KEYS.USER_PROFILE,
    ]);

    const map = new Map<string, string | null>(entries);
    const accessToken = map.get(STORAGE_KEYS.ACCESS_TOKEN) ?? null;
    const refreshToken = map.get(STORAGE_KEYS.REFRESH_TOKEN) ?? null;
    const rawUser = map.get(STORAGE_KEYS.USER_PROFILE);

    let user: UserJson | null = null;
    if (rawUser) {
      try {
        user = JSON.parse(rawUser) as UserJson;
      } catch {
        user = null;
      }
    }

    return { accessToken, refreshToken, user };
  }

  public async clearSession(): Promise<void> {
    if (this.isServerRender()) {
      return;
    }

    await AsyncStorage.multiRemove([
      STORAGE_KEYS.ACCESS_TOKEN,
      STORAGE_KEYS.REFRESH_TOKEN,
      STORAGE_KEYS.USER_PROFILE,
    ]);
  }
}

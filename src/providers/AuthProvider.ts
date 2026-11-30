import { AxiosError } from 'axios';

import { httpClient, setHttpAuthToken, supabase } from '@/config/supabase';
import { type UserJson, type UserRole } from '@/models/UserModel';

/**
 * Proveedor de Autenticación y Perfiles (`src/providers/AuthProvider.ts`)
 *
 * Responsabilidad única (Patrón Provider):
 * Comunicarse exclusivamente con fuentes externas:
 * - Supabase Auth (`signInWithPassword`, `signUp`, `signOut`, `getSession`).
 * - API REST de Supabase (`/rest/v1/profiles`) usando Axios (`GET`, `POST`, `PATCH`).
 */

export interface AuthSessionPayload {
  userId: string;
  email: string;
  accessToken: string;
  refreshToken: string | null;
  userMetadata: Record<string, unknown>;
}

export class AuthProvider {
  /**
   * Inicia sesión con correo y contraseña en Supabase Auth.
   */
  public async signInWithPassword(
    email: string,
    password: string,
  ): Promise<AuthSessionPayload> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!data.session || !data.user) {
      throw new Error('No se pudo obtener una sesión activa desde Supabase.');
    }

    setHttpAuthToken(data.session.access_token);

    return {
      userId: data.user.id,
      email: data.user.email ?? email.trim().toLowerCase(),
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token ?? null,
      userMetadata: (data.user.user_metadata as Record<string, unknown>) ?? {},
    };
  }

  /**
   * Registra un usuario en Supabase Auth enviando nombre y rol en los metadatos.
   */
  public async signUpWithPassword(params: {
    email: string;
    password: string;
    fullName: string;
    role: UserRole;
  }): Promise<{
    userId: string;
    email: string;
    accessToken: string | null;
    refreshToken: string | null;
    requiresEmailConfirmation: boolean;
  }> {
    const { data, error } = await supabase.auth.signUp({
      email: params.email.trim().toLowerCase(),
      password: params.password,
      options: {
        data: {
          full_name: params.fullName.trim(),
          name: params.fullName.trim(),
          role: params.role,
        },
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!data.user) {
      throw new Error('No fue posible registrar el usuario en Supabase Auth.');
    }

    const accessToken = data.session?.access_token ?? null;
    if (accessToken) {
      setHttpAuthToken(accessToken);
    }

    return {
      userId: data.user.id,
      email: data.user.email ?? params.email.trim().toLowerCase(),
      accessToken,
      refreshToken: data.session?.refresh_token ?? null,
      requiresEmailConfirmation: !data.session,
    };
  }

  /**
   * Obtiene la sesión actual almacenada por el SDK de Supabase Auth.
   */
  public async getCurrentAuthSession(): Promise<AuthSessionPayload | null> {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session || !data.session.user) {
      return null;
    }

    setHttpAuthToken(data.session.access_token);

    return {
      userId: data.session.user.id,
      email: data.session.user.email ?? '',
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token ?? null,
      userMetadata: (data.session.user.user_metadata as Record<string, unknown>) ?? {},
    };
  }

  /**
   * Cierra sesión en Supabase Auth y limpia el token de Axios.
   */
  public async signOut(): Promise<void> {
    await supabase.auth.signOut();
    setHttpAuthToken(null);
  }

  /**
   * Consulta el perfil de usuario mediante Axios `GET /rest/v1/profiles`.
   */
  public async getProfileById(userId: string): Promise<UserJson | null> {
    const response = await httpClient.get<UserJson[]>('/profiles', {
      params: {
        id: `eq.${userId}`,
        select: '*',
        limit: 1,
      },
    });

    return response.data[0] ?? null;
  }

  /**
   * Consulta múltiples perfiles por IDs mediante Axios `GET /rest/v1/profiles`.
   */
  public async getProfilesByIds(userIds: string[]): Promise<UserJson[]> {
    const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
    if (uniqueIds.length === 0) {
      return [];
    }

    const response = await httpClient.get<UserJson[]>('/profiles', {
      params: {
        id: `in.(${uniqueIds.join(',')})`,
        select: '*',
      },
    });

    return response.data;
  }

  /**
   * Crea o actualiza el perfil en `/rest/v1/profiles` usando Axios `POST` con upsert.
   * Si la tabla usa la columna `name` en lugar de `full_name`, realiza fallback automático.
   */
  public async upsertProfile(profile: {
    id: string;
    email: string;
    full_name: string;
    role: UserRole;
  }): Promise<UserJson> {
    try {
      const response = await httpClient.post<UserJson[]>(
        '/profiles',
        {
          id: profile.id,
          email: profile.email,
          full_name: profile.full_name,
          role: profile.role,
        },
        {
          params: { on_conflict: 'id' },
          headers: {
            Prefer: 'resolution=merge-duplicates,return=representation',
          },
        },
      );

      if (response.data[0]) {
        return response.data[0];
      }
    } catch (error) {
      if (this.isMissingColumnError(error, 'full_name')) {
        const fallbackResponse = await httpClient.post<UserJson[]>(
          '/profiles',
          {
            id: profile.id,
            email: profile.email,
            name: profile.full_name,
            role: profile.role,
          },
          {
            params: { on_conflict: 'id' },
            headers: {
              Prefer: 'resolution=merge-duplicates,return=representation',
            },
          },
        );
        if (fallbackResponse.data[0]) {
          return fallbackResponse.data[0];
        }
      } else {
        throw error;
      }
    }

    return profile;
  }

  /**
   * Actualiza parcialmente un perfil mediante Axios `PATCH /rest/v1/profiles`.
   */
  public async updateProfile(
    userId: string,
    changes: Partial<Pick<UserJson, 'full_name' | 'role'>>,
  ): Promise<UserJson | null> {
    const response = await httpClient.patch<UserJson[]>('/profiles', changes, {
      params: {
        id: `eq.${userId}`,
      },
    });
    return response.data[0] ?? null;
  }

  private isMissingColumnError(error: unknown, columnName: string): boolean {
    if (!(error instanceof AxiosError)) {
      return false;
    }
    const payload = JSON.stringify(error.response?.data ?? '').toLowerCase();
    return payload.includes(columnName.toLowerCase()) && error.response?.status === 400;
  }
}

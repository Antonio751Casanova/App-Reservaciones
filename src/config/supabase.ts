import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupportedStorage } from '@supabase/supabase-js';
import axios, { AxiosError, type AxiosInstance } from 'axios';
import { Platform } from 'react-native';

/**
 * Capa de Configuración (`src/config/supabase.ts`)
 *
 * Centraliza la conexión hacia Supabase:
 * 1. Normaliza `EXPO_PUBLIC_SUPABASE_URL` para derivar la URL base (Auth/Realtime)
 *    y la URL REST (`/rest/v1`) utilizada por Axios.
 * 2. Configura el cliente oficial de `@supabase/supabase-js` para Autenticación
 *    y suscripciones Realtime (WebSockets).
 * 3. Configura una instancia global de `Axios` (`httpClient`) apuntando a `/rest/v1`
 *    con interceptores que inyectan automáticamente los encabezados `apikey` y
 *    `Authorization` en cada petición HTTP CRUD.
 */

const rawSupabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
const rawSupabaseAnonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();

/**
 * Normaliza la URL de Supabase eliminando barras finales y el sufijo `/rest/v1`
 * en caso de que la variable de entorno ya lo incluya.
 */
function normalizeSupabaseBaseUrl(url: string): string {
  if (!url) {
    return 'https://placeholder.supabase.co';
  }
  return url.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
}

export const SUPABASE_BASE_URL = normalizeSupabaseBaseUrl(rawSupabaseUrl);
export const SUPABASE_REST_URL = `${SUPABASE_BASE_URL}/rest/v1`;
export const SUPABASE_ANON_KEY = rawSupabaseAnonKey;

/**
 * Almacenamiento seguro en memoria de respaldo cuando se ejecuta en SSR (web server)
 * donde `window` y `AsyncStorage` nativo no están disponibles.
 */
const ssrMemoryStorage = new Map<string, string>();

const supabaseStorageAdapter: SupportedStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return ssrMemoryStorage.get(key) ?? null;
    }
    return AsyncStorage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      ssrMemoryStorage.set(key, value);
      return;
    }
    await AsyncStorage.setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      ssrMemoryStorage.delete(key);
      return;
    }
    await AsyncStorage.removeItem(key);
  },
};

/**
 * Token JWT actual en memoria sincronizado por `SessionService`.
 * Evita dependencias circulares entre `config/` y `services/`.
 */
let currentAuthToken: string | null = null;

/**
 * Actualiza el token JWT utilizado por el interceptor de Axios.
 */
export function setHttpAuthToken(token: string | null): void {
  currentAuthToken = token;
}

/**
 * Obtiene el token JWT activo en memoria.
 */
export function getHttpAuthToken(): string | null {
  return currentAuthToken;
}

/**
 * Cliente de Supabase configurado exclusivamente para Auth y Realtime.
 */
export const supabase = createClient(SUPABASE_BASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: supabaseStorageAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/**
 * Instancia de Axios dedicada al API REST de PostgREST (`/rest/v1/`).
 * Toda operación CRUD de tablas pasa por este cliente.
 */
export const httpClient: AxiosInstance = axios.create({
  baseURL: SUPABASE_REST_URL,
  timeout: 15000,
  headers: {
    apikey: SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  },
});

/**
 * Interceptor de petición: adjunta `apikey` y `Authorization: Bearer <token>`
 * usando el JWT del usuario autenticado o la `anon key` como respaldo.
 */
httpClient.interceptors.request.use(
  async (config) => {
    let token = currentAuthToken;

    if (!token) {
      try {
        const { data } = await supabase.auth.getSession();
        token = data.session?.access_token ?? null;
        if (token) {
          currentAuthToken = token;
        }
      } catch {
        token = null;
      }
    }

    config.headers = config.headers ?? {};
    config.headers.apikey = SUPABASE_ANON_KEY;
    config.headers.Authorization = `Bearer ${token || SUPABASE_ANON_KEY}`;

    return config;
  },
  (error) => Promise.reject(error),
);

/**
 * Extrae mensajes legibles en español a partir de errores de Axios o Supabase.
 */
export function extractApiErrorMessage(
  error: unknown,
  fallback = 'Ocurrió un error inesperado al comunicarse con el servidor.',
): string {
  if (error instanceof AxiosError) {
    const responseData = error.response?.data as
      | { message?: string; error_description?: string; hint?: string; details?: string; error?: string }
      | undefined;

    if (responseData?.message) {
      return responseData.message;
    }
    if (responseData?.error_description) {
      return responseData.error_description;
    }
    if (responseData?.details) {
      return responseData.details;
    }
    if (responseData?.error) {
      return responseData.error;
    }
    if (error.message === 'Network Error') {
      return 'No hay conexión con el servidor. Verifica tu internet.';
    }
    return error.message || fallback;
  }

  if (error instanceof Error) {
    return error.message || fallback;
  }

  if (typeof error === 'string' && error.trim().length > 0) {
    return error;
  }

  return fallback;
}

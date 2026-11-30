/**
 * Modelo Gordo: Usuario (`src/models/UserModel.ts`)
 *
 * En el patrón "Fat Model" (Modelo Gordo), el modelo no es una simple interfaz
 * pasiva, sino una clase TypeScript que encapsula:
 * 1. Serialización/Deserialización (`fromJson` / `toJson`).
 * 2. Reglas de dominio e invariantes del usuario (roles, validación de credenciales
 *    y validación de registro).
 */

export type UserRole = 'cliente' | 'admin';

export interface UserJson {
  id?: string;
  email?: string;
  full_name?: string;
  name?: string;
  role?: string;
  created_at?: string;
}

export class UserModel {
  public readonly id: string;
  public readonly email: string;
  public readonly full_name: string;
  public readonly role: UserRole;
  public readonly created_at: string;

  constructor(params: {
    id: string;
    email: string;
    full_name: string;
    role: UserRole;
    created_at?: string;
  }) {
    this.id = params.id;
    this.email = params.email.trim().toLowerCase();
    this.full_name = params.full_name.trim();
    this.role = params.role;
    this.created_at = params.created_at ?? new Date().toISOString();
  }

  /**
   * Construye una instancia de `UserModel` a partir de un objeto JSON
   * proveniente de Supabase (`profiles` o `auth.users`).
   */
  public static fromJson(json: UserJson): UserModel {
    const rawRole = (json.role ?? 'cliente').toLowerCase().trim();
    const role: UserRole = rawRole === 'admin' ? 'admin' : 'cliente';
    const resolvedName = json.full_name ?? json.name ?? json.email?.split('@')[0] ?? 'Usuario';

    return new UserModel({
      id: String(json.id ?? ''),
      email: String(json.email ?? ''),
      full_name: String(resolvedName),
      role,
      created_at: json.created_at ?? new Date().toISOString(),
    });
  }

  /**
   * Serializa el modelo al formato esperado por la tabla `profiles` de Supabase.
   */
  public toJson(): Record<string, unknown> {
    return {
      id: this.id,
      email: this.email,
      full_name: this.full_name,
      role: this.role,
      created_at: this.created_at,
    };
  }

  /**
   * Indica si el usuario posee el rol de administrador de establecimiento.
   */
  public isAdmin(): boolean {
    return this.role === 'admin';
  }

  /**
   * Indica si el usuario posee el rol de cliente.
   */
  public isClient(): boolean {
    return this.role === 'cliente';
  }

  /**
   * Devuelve las iniciales para mostrar en avatares o encabezados.
   */
  public getInitials(): string {
    const parts = this.full_name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      return 'U';
    }
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  /**
   * Valida los datos mínimos requeridos para iniciar sesión.
   */
  public static validateCredentials(email: string, password: string): string | null {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      return 'El correo electrónico es obligatorio.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return 'Ingresa un correo electrónico válido.';
    }
    if (!password || password.length < 6) {
      return 'La contraseña debe tener al menos 6 caracteres.';
    }
    return null;
  }

  /**
   * Valida los datos requeridos para registrar una nueva cuenta con rol.
   */
  public static validateRegistration(params: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
  }): string | null {
    if (!params.fullName.trim() || params.fullName.trim().length < 2) {
      return 'El nombre completo debe tener al menos 2 caracteres.';
    }
    const credentialsError = UserModel.validateCredentials(params.email, params.password);
    if (credentialsError) {
      return credentialsError;
    }
    if (params.role !== 'cliente' && params.role !== 'admin') {
      return 'Debes seleccionar un rol válido (cliente o admin).';
    }
    return null;
  }
}

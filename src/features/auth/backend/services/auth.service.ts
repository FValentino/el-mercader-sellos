
import { getProfileRepository } from "@/domain/users/backend/profile.repository";

import {
  createSessionToken,
  setSessionCookie,
  clearSessionCookie,
  verifyPassword,
} from "../security";

import type { AuthenticatedUser } from "../dal/current-user";

import {
  getAuthRateLimitRepository,
  hashRateLimitKey,
} from "../repositories/auth-rate-limit.repository";

import type {
  RateLimitPolicy,
} from "../repositories/auth-rate-limit.repository";

const INVALID_CREDENTIALS_MESSAGE =
  "El correo electrónico o la contraseña son incorrectos.";

const EMAIL_RATE_LIMIT: RateLimitPolicy = {
  maxAttempts: 5,
  windowSeconds: 15 * 60,
  blockSeconds: 15 * 60,
};

const IP_RATE_LIMIT: RateLimitPolicy = {
  maxAttempts: 20,
  windowSeconds: 15 * 60,
  blockSeconds: 15 * 60,
};

export interface LoginInput {
  email: string;
  password: string;
  ipAddress: string;
}

export type LoginResult =
  | {
      success: true;
      user: AuthenticatedUser;
    }
  | {
      success: false;
      message: string;
    };

/**
 * Inicia sesión con email y contraseña.
 *
 * Aplica límites independientes por email e IP.
 * Los intentos fallidos generan contadores en PostgreSQL.
 */
export async function login(
  input: LoginInput,
): Promise<LoginResult> {
  const email = input.email.trim().toLowerCase();
  const ipAddress = input.ipAddress.trim();

  if (!email || !input.password) {
    return {
      success: false,
      message: INVALID_CREDENTIALS_MESSAGE,
    };
  }

  if (!ipAddress) {
    throw new Error(
      "No se pudo determinar la dirección IP del cliente.",
    );
  }

  const rateLimitRepository =
    await getAuthRateLimitRepository();

  const emailHash = hashRateLimitKey("EMAIL", email);
  const ipHash = hashRateLimitKey("IP", ipAddress);

  // Comprobar bloqueos antes de procesar las credenciales.
  const [emailBlocked, ipBlocked] = await Promise.all([
    rateLimitRepository.isBlocked("EMAIL", emailHash),
    rateLimitRepository.isBlocked("IP", ipHash),
  ]);

  if (emailBlocked || ipBlocked) {
    return {
      success: false,
      message: INVALID_CREDENTIALS_MESSAGE,
    };
  }

  const profileRepository = await getProfileRepository();

  const profile =
    await profileRepository.findByEmailForAuthentication(email);

  const passwordIsValid =
    profile && profile.isActive
      ? await verifyPassword(input.password, profile.passwordHash)
      : false;

  // Credenciales incorrectas o cuenta desactivada.
  if (!profile || !profile.isActive || !passwordIsValid) {
    await Promise.all([
      rateLimitRepository.registerFailure(
        "EMAIL",
        emailHash,
        EMAIL_RATE_LIMIT,
      ),
      rateLimitRepository.registerFailure(
        "IP",
        ipHash,
        IP_RATE_LIMIT,
      ),
    ]);

    return {
      success: false,
      message: INVALID_CREDENTIALS_MESSAGE,
    };
  }

  // El acceso exitoso limpia los fallos asociados al email.
  // Conservamos el contador de IP para detectar ataques
  // contra varias cuentas desde el mismo origen.
  await rateLimitRepository.clear("EMAIL", emailHash);

  const token = createSessionToken(
    profile.id,
    profile.sessionVersion,
  );

  await setSessionCookie(token);

  return {
    success: true,
    user: {
      id: profile.id,
      email: profile.email,
      name: profile.name,
      role: profile.role,
      libraryId: profile.libraryId,
      phone: profile.phone,
    },
  };
}

/**
 * Cierra la sesión actual eliminando la cookie.
 */
export async function logout(): Promise<void> {
  await clearSessionCookie();
}

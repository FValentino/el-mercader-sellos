
import {
  createHash,
  randomBytes,
} from "node:crypto";

export const PASSWORD_RESET_TOKEN_DURATION_MS =
  30 * 60 * 1000;

/**
 * Genera un token aleatorio criptográficamente seguro.
 */
export function generatePasswordResetToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * Calcula el SHA-256 del token para almacenarlo
 * en password_reset_tokens.
 */
export function hashPasswordResetToken(
  token: string,
): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

/**
 * Comprueba que el token tenga el formato exacto
 * generado por generatePasswordResetToken().
 */
export function isValidPasswordResetToken(
  token: unknown,
): token is string {
  if (typeof token !== "string") {
    return false;
  }

  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
    return false;
  }

  const decoded = Buffer.from(token, "base64url");

  return (
    decoded.length === 32 &&
    decoded.toString("base64url") === token
  );
}

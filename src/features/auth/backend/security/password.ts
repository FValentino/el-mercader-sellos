
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;
const MAX_PASSWORD_BYTES = 72;

/**
 * Genera un hash seguro de una contraseña.
 *
 * Nunca se debe almacenar la contraseña original
 * en la base de datos.
 */
export async function hashPassword(
  password: string,
): Promise<string> {
  validatePasswordLength(password);

  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Compara una contraseña ingresada con su hash almacenado.
 */
export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  if (!password || !passwordHash) {
    return false;
  }

  if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
    return false;
  }

  return bcrypt.compare(password, passwordHash);
}

/**
 * Verifica que la contraseña sea compatible con bcrypt.
 *
 * bcrypt solo procesa los primeros 72 bytes.
 */
function validatePasswordLength(password: string): void {
  if (!password || password.trim().length === 0) {
    throw new Error("La contraseña no puede estar vacía.");
  }

  if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
    throw new Error(
      "La contraseña no puede superar los 72 bytes.",
    );
  }
}

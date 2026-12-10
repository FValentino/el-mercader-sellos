
import { UnauthorizedError } from "@/shared/backend/errors";

import {
  getCurrentUser,
  type AuthenticatedUser,
} from "../dal/current-user";

/**
 * Exige que exista una sesión válida.
 *
 * Devuelve el usuario autenticado.
 * Lanza UnauthorizedError cuando no existe
 * una sesión válida.
 */
export async function requireAuth(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();

  if (!user) {
    throw new UnauthorizedError();
  }

  return user;
}

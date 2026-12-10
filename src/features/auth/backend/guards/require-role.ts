
import { UserRole } from "@/domain/users/backend/user-role";
import { ForbiddenError } from "@/shared/backend/errors";

import { requireAuth } from "./require-auth";
import type { AuthenticatedUser } from "../dal/current-user";

/**
 * Exige que el usuario autenticado tenga alguno
 * de los roles permitidos.
 *
 * Primero verifica la autenticación y después
 * comprueba los permisos.
 */
export async function requireRole(
  allowedRoles: UserRole[],
): Promise<AuthenticatedUser> {
  const user = await requireAuth();

  if (!allowedRoles.includes(user.role)) {
    throw new ForbiddenError();
  }

  return user;
}

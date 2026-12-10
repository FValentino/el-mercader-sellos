import { redirect } from "next/navigation";

import { UserRole } from "@/domain/users/backend/user-role";

import {
  getCurrentUser,
  type AuthenticatedUser,
} from "../dal/current-user";

export async function requirePageAuth(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function requirePageRole(
  allowedRoles: UserRole[],
): Promise<AuthenticatedUser> {
  const user = await requirePageAuth();

  if (!allowedRoles.includes(user.role)) {
    redirect("/403");
  }

  return user;
}

export function roleHomePath(role: UserRole): string {
  switch (role) {
    case UserRole.ADMIN:
      return "/admin";
    case UserRole.WORKSHOP_OPERATOR:
      return "/workshop";
    case UserRole.ALLY_POINT:
      return "/orders";
    default:
      return "/login";
  }
}

import { cacheLife } from "next/cache";

import { getProfileRepository } from "@/domain/users/backend/profile.repository";
import { UserRole } from "@/domain/users/backend/user-role";

import { getSessionCookie, verifySessionToken } from "../security";

/**
 * Public user shape exposed by the auth DAL.
 */
export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  libraryId: string | null;
  phone: string | null;
}

/**
 * Reads the current authenticated user from the signed session cookie.
 *
 * Runs as a private cached function so it can read cookies during render
 * while staying out of shared server caches.
 */
export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  "use cache: private";
  cacheLife({ stale: 60 });

  const token = await getSessionCookie();

  if (!token) {
    return null;
  }

  const session = verifySessionToken(token);

  if (!session) {
    return null;
  }

  const profileRepository = await getProfileRepository();
  const profile = await profileRepository.findById(session.userId);

  if (!profile) {
    return null;
  }

  if (!profile.isActive) {
    return null;
  }

  if (session.v !== profile.sessionVersion) {
    return null;
  }

  return {
    id: profile.id,
    email: profile.email,
    name: profile.name,
    role: profile.role,
    libraryId: profile.libraryId,
    phone: profile.phone,
  };
}

/**
 * Alias used by SDD naming; returns the current authenticated profile.
 */
export async function getCurrentProfile(): Promise<AuthenticatedUser | null> {
  return getCurrentUser();
}

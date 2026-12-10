import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { verifySessionToken } from "@/features/auth/backend/security/session-token";

const SESSION_COOKIE_NAME = "app_session";

const PROTECTED_PATHS = ["/admin", "/workshop", "/orders", "/account"];
const AUTH_PATHS = ["/login", "/forgot-password", "/reset-password"];

function matchesPath(pathname: string, routes: string[]): boolean {
  return routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

function hasValidSession(request: NextRequest): boolean {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return false;
  }

  try {
    return verifySessionToken(token) !== null;
  } catch {
    // Missing/invalid auth secret or malformed token: treat as unauthenticated.
    return false;
  }
}

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const authenticated = hasValidSession(request);

  if (matchesPath(pathname, PROTECTED_PATHS) && !authenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (matchesPath(pathname, AUTH_PATHS) && authenticated) {
    // Role is resolved server-side by page guards; this is an optimistic redirect.
    return NextResponse.redirect(new URL("/orders", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

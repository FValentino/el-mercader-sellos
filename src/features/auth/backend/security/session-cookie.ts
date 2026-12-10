
import { cookies } from "next/headers";
import { SESSION_DURATION_SECONDS } from "./session-token";

export const SESSION_COOKIE_NAME = "app_session";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

/**
 * Guarda el token de sesión en una cookie HttpOnly.
 */
export async function setSessionCookie(
  token: string,
): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(
    SESSION_COOKIE_NAME,
    token,
    {
      ...COOKIE_OPTIONS,
      maxAge: SESSION_DURATION_SECONDS,
    },
  );
}

/**
 * Recupera el token de sesión desde la cookie.
 */
export async function getSessionCookie(): Promise<string | null> {
  const cookieStore = await cookies();

  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

/**
 * Elimina la cookie de sesión del navegador.
 */
export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(
    SESSION_COOKIE_NAME,
    "",
    {
      ...COOKIE_OPTIONS,
      maxAge: 0,
      expires: new Date(0),
    },
  );
}

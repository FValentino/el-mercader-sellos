
import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

export const SESSION_DURATION_SECONDS = 8 * 60 * 60;

export interface SessionPayload {
  userId: string;
  expiresAt: number;
  v: number;
}

function getSessionSecret(): string {
  const secret = process.env.AUTH_SESSION_SECRET;

  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error(
      "AUTH_SESSION_SECRET no está configurado correctamente.",
    );
  }

  return secret;
}

/**
 * Genera una firma HMAC-SHA256 para el contenido recibido.
 */
function sign(value: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(value)
    .digest("base64url");
}

/**
 * Crea un token de sesión firmado.
 *
 * expiresAt utiliza segundos Unix.
 * v representa profiles.session_version.
 */
export function createSessionToken(
  userId: string,
  sessionVersion: number,
): string {
  if (!userId) {
    throw new Error("El identificador del usuario es obligatorio.");
  }

  if (!Number.isInteger(sessionVersion) || sessionVersion < 1) {
    throw new Error("La versión de sesión no es válida.");
  }

  const payload: SessionPayload = {
    userId,
    expiresAt:
      Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS,
    v: sessionVersion,
  };

  const encodedPayload = Buffer
    .from(JSON.stringify(payload))
    .toString("base64url");

  const signature = sign(encodedPayload);

  return `${encodedPayload}.${signature}`;
}

/**
 * Verifica la firma, la estructura y el vencimiento del token.
 *
 * Devuelve null si el token no es válido.
 */
export function verifySessionToken(
  token: string,
): SessionPayload | null {
  try {
    if (!token || token.length > 4096) {
      return null;
    }

    const parts = token.split(".");

    if (parts.length !== 2) {
      return null;
    }

    const [encodedPayload, receivedSignature] = parts;

    if (!encodedPayload || !receivedSignature) {
      return null;
    }

    const expectedSignature = sign(encodedPayload);

    const receivedBuffer = Buffer.from(
      receivedSignature,
      "base64url",
    );

    const expectedBuffer = Buffer.from(
      expectedSignature,
      "base64url",
    );

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
      return null;
    }

    const decodedPayload = Buffer
      .from(encodedPayload, "base64url")
      .toString("utf8");

    const payload: unknown = JSON.parse(decodedPayload);

    if (
      typeof payload !== "object" ||
      payload === null
    ) {
      return null;
    }

    const data = payload as Record<string, unknown>;

    if (
      typeof data.userId !== "string" ||
      data.userId.length === 0 ||
      !Number.isInteger(data.expiresAt) ||
      !Number.isInteger(data.v) ||
      (data.v as number) < 1
    ) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);

    if ((data.expiresAt as number) <= now) {
      return null;
    }

    return {
      userId: data.userId,
      expiresAt: data.expiresAt as number,
      v: data.v as number,
    };
  } catch {
    return null;
  }
}

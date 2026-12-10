
import { createHmac } from "node:crypto";
import { getDataSource } from "@/shared/backend/database";

export type RateLimitScope = "EMAIL" | "IP";

export interface RateLimitPolicy {
  maxAttempts: number;
  windowSeconds: number;
  blockSeconds: number;
}

/**
 * Genera un identificador irreversible y protegido
 * para cada email o dirección IP.
 *
 * Utiliza HMAC-SHA256 para evitar ataques de diccionario
 * sobre los valores almacenados.
 */
export function hashRateLimitKey(
  scope: RateLimitScope,
  value: string,
): string {
  const secret = process.env.AUTH_SESSION_SECRET;

  if (!secret) {
    throw new Error("AUTH_SESSION_SECRET no está configurado.");
  }

  const normalizedValue =
    scope === "EMAIL"
      ? value.trim().toLowerCase()
      : value.trim();

  return createHmac("sha256", secret)
    .update(`${scope}:${normalizedValue}`)
    .digest("hex");
}

export class AuthRateLimitRepository {
  /**
   * Comprueba si una clave está actualmente bloqueada.
   */
  async isBlocked(
    scope: RateLimitScope,
    keyHash: string,
  ): Promise<boolean> {
    const dataSource = await getDataSource();

    const rows: Array<{ blocked: boolean }> =
      await dataSource.query(
        `
          SELECT blocked_until > NOW() AS blocked
          FROM public.auth_rate_limits
          WHERE scope = $1
            AND key_hash = $2
          LIMIT 1
        `,
        [scope, keyHash],
      );

    return rows[0]?.blocked === true;
  }

  /**
   * Registra un intento fallido de manera atómica.
   *
   * Si la ventana anterior venció, reinicia el contador.
   * Si alcanzó el límite, establece un bloqueo.
   */
  async registerFailure(
    scope: RateLimitScope,
    keyHash: string,
    policy: RateLimitPolicy,
  ): Promise<boolean> {
    const dataSource = await getDataSource();

    const rows: Array<{ blocked: boolean }> =
      await dataSource.query(
        `
          INSERT INTO public.auth_rate_limits (
            scope,
            key_hash,
            attempts,
            window_started_at,
            blocked_until,
            updated_at
          )
          VALUES (
            $1,
            $2,
            1,
            NOW(),
            NULL,
            NOW()
          )
          ON CONFLICT (scope, key_hash)
          DO UPDATE SET
            attempts = CASE
              WHEN auth_rate_limits.blocked_until > NOW()
                THEN auth_rate_limits.attempts
              WHEN auth_rate_limits.window_started_at
                <= NOW() - ($4::int * INTERVAL '1 second')
                THEN 1
              ELSE auth_rate_limits.attempts + 1
            END,

            window_started_at = CASE
              WHEN auth_rate_limits.blocked_until > NOW()
                THEN auth_rate_limits.window_started_at
              WHEN auth_rate_limits.window_started_at
                <= NOW() - ($4::int * INTERVAL '1 second')
                THEN NOW()
              ELSE auth_rate_limits.window_started_at
            END,

            blocked_until = CASE
              WHEN auth_rate_limits.blocked_until > NOW()
                THEN auth_rate_limits.blocked_until
              WHEN auth_rate_limits.window_started_at
                <= NOW() - ($4::int * INTERVAL '1 second')
                THEN NULL
              WHEN auth_rate_limits.attempts + 1 >= $3::int
                THEN NOW() + ($5::int * INTERVAL '1 second')
              ELSE NULL
            END,

            updated_at = NOW()

          RETURNING
            blocked_until > NOW() AS blocked
        `,
        [
          scope,
          keyHash,
          policy.maxAttempts,
          policy.windowSeconds,
          policy.blockSeconds,
        ],
      );

    return rows[0]?.blocked === true;
  }

  /**
   * Elimina el contador de una clave.
   *
   * Se utiliza para limpiar los fallos del email
   * después de un inicio de sesión exitoso.
   */
  async clear(
    scope: RateLimitScope,
    keyHash: string,
  ): Promise<void> {
    const dataSource = await getDataSource();

    await dataSource.query(
      `
        DELETE FROM public.auth_rate_limits
        WHERE scope = $1
          AND key_hash = $2
      `,
      [scope, keyHash],
    );
  }
}

export async function getAuthRateLimitRepository() {
  return new AuthRateLimitRepository();
}

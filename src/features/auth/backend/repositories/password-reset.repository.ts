
import { getDataSource } from "@/shared/backend/database";

export class InvalidPasswordResetTokenError extends Error {
  constructor() {
    super("El enlace de recuperación no es válido o ha vencido.");
    this.name = "InvalidPasswordResetTokenError";
  }
}

export class PasswordResetRepository {
  /**
   * Guarda un nuevo token e invalida los anteriores
   * que todavía no fueron utilizados.
   */
  async create(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    const dataSource = await getDataSource();
    const queryRunner = dataSource.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      // Serializar las solicitudes de recuperación del mismo usuario.
      const profileRows: Array<{ id: string }> =
        await queryRunner.query(
          `
            SELECT id
            FROM public.profiles
            WHERE id = $1
            FOR UPDATE
          `,
          [userId],
        );

      if (!profileRows[0]) {
        throw new Error("No se encontró el usuario.");
      }

      // Invalidar todos los tokens anteriores.
      await queryRunner.query(
        `
          UPDATE public.password_reset_tokens
          SET used_at = NOW()
          WHERE user_id = $1
            AND used_at IS NULL
        `,
        [userId],
      );

      // Insertar el nuevo token.
      await queryRunner.query(
        `
          INSERT INTO public.password_reset_tokens (
            user_id,
            token_hash,
            expires_at
          )
          VALUES ($1, $2, $3)
        `,
        [userId, tokenHash, expiresAt],
      );

      await queryRunner.commitTransaction();
    } catch (error) {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }

      throw error;
    } finally {
      if (!queryRunner.isReleased) {
        await queryRunner.release();
      }
    }
  }

  /**
   * Invalida un token específico si todavía está pendiente.
   *
   * Se utiliza cuando falla el envío del correo de recuperación.
   * No afecta otros tokens del mismo usuario.
   */
  async invalidateByHash(tokenHash: string): Promise<void> {
    const dataSource = await getDataSource();

    await dataSource.query(
      `
        UPDATE public.password_reset_tokens
        SET used_at = NOW()
        WHERE token_hash = $1
          AND used_at IS NULL
      `,
      [tokenHash],
    );
  }

  /**
   * Consume el token y cambia la contraseña.
   *
   * Ambas operaciones ocurren en una única transacción:
   * si alguna falla, ninguna queda aplicada.
   */
  async resetPassword(
    tokenHash: string,
    newPasswordHash: string,
  ): Promise<void> {
    const dataSource = await getDataSource();
    const queryRunner = dataSource.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      // Identificar al propietario del token sin bloquear su fila.
      const ownerRows: Array<{ user_id: string }> =
        await queryRunner.query(
          `
            SELECT user_id
            FROM public.password_reset_tokens
            WHERE token_hash = $1
          `,
          [tokenHash],
        );

      const owner = ownerRows[0];

      if (!owner) {
        throw new InvalidPasswordResetTokenError();
      }

      // Bloquear primero el perfil.
      const profileLockRows: Array<{ id: string }> =
        await queryRunner.query(
          `
            SELECT id
            FROM public.profiles
            WHERE id = $1
            FOR UPDATE
          `,
          [owner.user_id],
        );

      if (!profileLockRows[0]) {
        throw new InvalidPasswordResetTokenError();
      }

      // Consumir el token únicamente si sigue vigente y sin usar.
      const tokenRows: Array<{ user_id: string }> =
        await queryRunner.query(
          `
            UPDATE public.password_reset_tokens
            SET used_at = NOW()
            WHERE token_hash = $1
              AND used_at IS NULL
              AND expires_at > NOW()
            RETURNING user_id
          `,
          [tokenHash],
        );

      const token = tokenRows[0];

      if (!token) {
        throw new InvalidPasswordResetTokenError();
      }

      // Actualizar contraseña e invalidar sesiones.
      const profileRows: Array<{ id: string }> =
        await queryRunner.query(
          `
            UPDATE public.profiles
            SET
              password_hash = $2,
              session_version = session_version + 1
            WHERE id = $1
              AND is_active = TRUE
            RETURNING id
          `,
          [token.user_id, newPasswordHash],
        );

      if (!profileRows[0]) {
        throw new InvalidPasswordResetTokenError();
      }

      // Invalidar cualquier otro token pendiente.
      await queryRunner.query(
        `
          UPDATE public.password_reset_tokens
          SET used_at = NOW()
          WHERE user_id = $1
            AND used_at IS NULL
        `,
        [token.user_id],
      );

      await queryRunner.commitTransaction();
    } catch (error) {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }

      throw error;
    } finally {
      if (!queryRunner.isReleased) {
        await queryRunner.release();
      }
    }
  }
}

export async function getPasswordResetRepository() {
  return new PasswordResetRepository();
}

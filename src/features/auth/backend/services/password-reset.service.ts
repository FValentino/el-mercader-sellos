
import { getProfileRepository } from "@/domain/users/backend/profile.repository";
import { hashPassword } from "@/features/auth/backend/security/password";
import {
  generatePasswordResetToken,
  hashPasswordResetToken,
  isValidPasswordResetToken,
  PASSWORD_RESET_TOKEN_DURATION_MS,
} from "@/features/auth/backend/security/password-reset-token";

import {
  getPasswordResetRepository,
  InvalidPasswordResetTokenError,
} from "@/features/auth/backend/repositories/password-reset.repository";

import type { PasswordResetEmailSender } from "../types/password-reset-email-sender";

interface PasswordResetServiceDependencies {
  emailSender: PasswordResetEmailSender;
}

export async function createPasswordResetService({
  emailSender,
}: PasswordResetServiceDependencies) {
  const profileRepository = await getProfileRepository();
  const passwordResetRepository = await getPasswordResetRepository();

  async function requestPasswordReset(email: string): Promise<void> {
    const normalizedEmail = email.trim().toLowerCase();

    const profile =
      await profileRepository.findByEmailForAuthentication(normalizedEmail);

    // No revelar si existe una cuenta con ese email.
    if (!profile) {
      return;
    }

    const token = generatePasswordResetToken();
    const tokenHash = hashPasswordResetToken(token);

    const expiresAt = new Date(
      Date.now() + PASSWORD_RESET_TOKEN_DURATION_MS,
    );

    await passwordResetRepository.create(
      profile.id,
      tokenHash,
      expiresAt,
    );

    try {
      await emailSender.sendPasswordResetEmail({
        email: normalizedEmail,
        token,
      });
    } catch (error) {
      // Si falla el envío, invalidar el token recién creado.
      await passwordResetRepository.invalidateByHash(tokenHash);

      throw error;
    }
  }

  async function resetPassword(
    token: string,
    newPassword: string,
  ): Promise<void> {
    if (!isValidPasswordResetToken(token)) {
      throw new InvalidPasswordResetTokenError();
    }

    const tokenHash = hashPasswordResetToken(token);
    const newPasswordHash = await hashPassword(newPassword);

    await passwordResetRepository.resetPassword(
      tokenHash,
      newPasswordHash,
    );
  }

  return {
    requestPasswordReset,
    resetPassword,
  };
}

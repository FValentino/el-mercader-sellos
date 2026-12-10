
import "server-only";

import { Resend } from "resend";

import type { PasswordResetEmailSender } from "../types/password-reset-email-sender";

export function createResendPasswordResetEmailSender(): PasswordResetEmailSender {
  return {
    async sendPasswordResetEmail({ email, token }): Promise<void> {
      const apiKey = process.env.RESEND_API_KEY;
      const from = process.env.AUTH_EMAIL_FROM;
      const resetUrl = process.env.PASSWORD_RESET_URL;

      if (!apiKey || !from || !resetUrl) {
        throw new Error(
          "Falta configurar el servicio de correo para recuperar contraseñas.",
        );
      }

      const resend = new Resend(apiKey);

      const url = new URL(resetUrl);
      url.searchParams.set("token", token);

      const { error } = await resend.emails.send({
        from,
        to: email,
        subject: "Restablecer contraseña",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto;">
            <h2>Restablecer contraseña</h2>

            <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta.</p>

            <p>
              <a
                href="${url.toString()}"
                style="display: inline-block; padding: 12px 20px; background: #222; color: #fff; text-decoration: none; border-radius: 6px;"
              >
                Restablecer contraseña
              </a>
            </p>

            <p>Este enlace vence en 30 minutos.</p>

            <p>Si no solicitaste este cambio, podés ignorar este correo.</p>
          </div>
        `,
        text: `
Restablecer contraseña

Recibimos una solicitud para restablecer la contraseña de tu cuenta.

Ingresá al siguiente enlace:
${url.toString()}

Este enlace vence en 30 minutos.

Si no solicitaste este cambio, podés ignorar este correo.
        `,
      });

      if (error) {
        throw new Error("No se pudo enviar el correo de recuperación.");
      }
    },
  };
}

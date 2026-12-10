
import "server-only";

import { createResendPasswordResetEmailSender } from "../email/resend-password-reset-email.sender";
import { createPasswordResetService } from "./password-reset.service";

export async function getPasswordResetService() {
  const emailSender = createResendPasswordResetEmailSender();

  return createPasswordResetService({
    emailSender,
  });
}

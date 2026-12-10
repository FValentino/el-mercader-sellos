import { AuthLayout } from "@/features/auth/components/auth-layout";

import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      title="Recuperar contraseña"
      description="Ingresá tu correo y te enviaremos un enlace para restablecerla."
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}

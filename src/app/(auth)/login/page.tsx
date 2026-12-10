import { AuthLayout } from "@/features/auth/components/auth-layout";

import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <AuthLayout
      title="Iniciar sesión"
      description="Ingresá con el correo y la contraseña de tu cuenta."
    >
      <LoginForm />
    </AuthLayout>
  );
}

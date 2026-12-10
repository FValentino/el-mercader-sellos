import { Suspense } from "react";

import { AuthLayout } from "@/features/auth/components/auth-layout";

import { ResetPasswordForm } from "./reset-password-form";

export default function ResetPasswordPage() {
  return (
    <AuthLayout
      title="Restablecer contraseña"
      description="Definí una nueva contraseña para tu cuenta."
    >
      <Suspense
        fallback={<p className="text-sm text-stone-600">Cargando…</p>}
      >
        <ResetPasswordForm />
      </Suspense>
    </AuthLayout>
  );
}

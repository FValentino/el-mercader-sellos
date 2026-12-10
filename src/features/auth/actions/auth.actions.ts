"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { UserRole } from "@/domain/users/backend/user-role";
import { login, logout } from "@/features/auth/backend/services/auth.service";
import { getPasswordResetService } from "@/features/auth/backend/services/password-reset.composition";
import { InvalidPasswordResetTokenError } from "@/features/auth/backend/repositories/password-reset.repository";

import type { AuthFormState } from "./auth-form-state";

const GENERIC_RESET_ERROR =
  "No pudimos procesar la solicitud. Intentá nuevamente en unos minutos.";

const PASSWORD_MIN_LENGTH = 8;

function getString(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

function roleHome(role: UserRole): string {
  switch (role) {
    case UserRole.ADMIN:
      return "/admin";
    case UserRole.WORKSHOP_OPERATOR:
      return "/workshop";
    case UserRole.ALLY_POINT:
      return "/orders";
    default:
      return "/login";
  }
}

async function resolveClientIp(): Promise<string> {
  const requestHeaders = await headers();

  const forwarded = requestHeaders.get("x-forwarded-for");

  if (forwarded) {
    const first = forwarded.split(",")[0];

    if (first) {
      return first.trim();
    }
  }

  const realIp = requestHeaders.get("x-real-ip");

  if (realIp) {
    return realIp.trim();
  }

  return "0.0.0.0";
}

export async function loginAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = getString(formData, "email");
  const password = getString(formData, "password");

  if (!email || !password) {
    return { error: "Ingresá tu correo y contraseña.", success: null };
  }

  const result = await login({
    email,
    password,
    ipAddress: await resolveClientIp(),
  });

  if (!result.success) {
    return { error: result.message, success: null };
  }

  redirect(roleHome(result.user.role));
}

export async function logoutAction(): Promise<void> {
  await logout();

  redirect("/login");
}

export async function requestPasswordResetAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = getString(formData, "email");

  if (!email) {
    return { error: "Ingresá tu correo electrónico.", success: null };
  }

  try {
    const service = await getPasswordResetService();
    await service.requestPasswordReset(email);
  } catch {
    return { error: GENERIC_RESET_ERROR, success: null };
  }

  return {
    error: null,
    success:
      "Si el correo está registrado, te enviamos un enlace para restablecer la contraseña.",
  };
}

export async function resetPasswordAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const token = getString(formData, "token");
  const password = getString(formData, "password");
  const confirmPassword = getString(formData, "confirmPassword");

  if (!token) {
    return {
      error: "El enlace no es válido. Solicitá uno nuevo.",
      success: null,
    };
  }

  if (password.length < PASSWORD_MIN_LENGTH) {
    return {
      error: `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`,
      success: null,
    };
  }

  if (password !== confirmPassword) {
    return { error: "Las contraseñas no coinciden.", success: null };
  }

  try {
    const service = await getPasswordResetService();
    await service.resetPassword(token, password);
  } catch (error) {
    if (error instanceof InvalidPasswordResetTokenError) {
      return { error: error.message, success: null };
    }

    return { error: GENERIC_RESET_ERROR, success: null };
  }

  return {
    error: null,
    success: "Contraseña actualizada. Ya podés iniciar sesión.",
  };
}

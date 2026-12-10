"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";

import { resetPasswordAction } from "@/features/auth/actions/auth.actions";
import { INITIAL_AUTH_FORM_STATE } from "@/features/auth/actions/auth-form-state";

const inputClassName =
  "h-11 rounded-lg border border-stone-300 bg-white px-3 text-stone-900 outline-none transition focus:border-stone-900 focus:ring-2 focus:ring-stone-900/10";

export function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [state, formAction, pending] = useActionState(
    resetPasswordAction,
    INITIAL_AUTH_FORM_STATE,
  );

  if (state.success) {
    return (
      <div className="flex flex-col gap-5">
        <p
          role="status"
          aria-live="polite"
          className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          {state.success}
        </p>
        <Link
          href="/login"
          className="text-center text-sm text-stone-600 underline-offset-4 hover:underline"
        >
          Ir a iniciar sesión
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="token" value={token} />

      {!token ? (
        <p
          role="alert"
          aria-live="polite"
          className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800"
        >
          El enlace no incluye un token válido. Solicitá uno nuevo.
        </p>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="password"
          className="text-sm font-medium text-stone-800"
        >
          Nueva contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          className={inputClassName}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="confirmPassword"
          className="text-sm font-medium text-stone-800"
        >
          Confirmar contraseña
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          className={inputClassName}
        />
      </div>

      {state.error ? (
        <p
          role="alert"
          aria-live="polite"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending || !token}
        className="h-11 rounded-lg bg-stone-900 text-sm font-semibold text-white transition hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2 disabled:opacity-60"
      >
        {pending ? "Guardando…" : "Restablecer contraseña"}
      </button>

      <Link
        href="/login"
        className="text-center text-sm text-stone-600 underline-offset-4 hover:underline"
      >
        Volver a iniciar sesión
      </Link>
    </form>
  );
}

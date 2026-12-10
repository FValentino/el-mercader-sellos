import { NextResponse } from "next/server";

import { getPasswordResetService } from "@/features/auth/backend/services/password-reset.composition";
import { InvalidPasswordResetTokenError } from "@/features/auth/backend/repositories/password-reset.repository";
import { handleApiError } from "@/shared/backend/http";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();

    const token =
      typeof body === "object" && body !== null && "token" in body
        ? String(body.token)
        : "";

    const password =
      typeof body === "object" && body !== null && "password" in body
        ? String(body.password)
        : "";

    if (!token || !password) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "El token y la nueva contraseña son obligatorios.",
          },
        },
        { status: 422 },
      );
    }

    const service = await getPasswordResetService();
    await service.resetPassword(token, password);

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof InvalidPasswordResetTokenError) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_TOKEN",
            message: error.message,
          },
        },
        { status: 400 },
      );
    }

    return handleApiError(error);
  }
}

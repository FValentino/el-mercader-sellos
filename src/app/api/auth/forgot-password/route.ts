import { NextResponse } from "next/server";

import { getPasswordResetService } from "@/features/auth/backend/services/password-reset.composition";
import { handleApiError } from "@/shared/backend/http";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const email =
      typeof body === "object" && body !== null && "email" in body
        ? String(body.email)
        : "";

    if (!email.trim()) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "El correo electrónico es obligatorio.",
          },
        },
        { status: 422 },
      );
    }

    const service = await getPasswordResetService();
    await service.requestPasswordReset(email);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

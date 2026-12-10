
import { NextResponse } from "next/server";

import { AppError } from "../errors";

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    console.error("[API_OPERATIONAL_ERROR]", {
      name: error.name,
      code: error.code,
      message: error.message,
      stack: error.stack,
    });

    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
        },
      },
      {
        status: error.statusCode,
      },
    );
  }

  console.error("[API_UNEXPECTED_ERROR]", error);

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Ocurrió un error interno del servidor.",
      },
    },
    {
      status: 500,
    },
  );
}


import { AppError } from "./app-error";

export class ForbiddenError extends AppError {
  constructor(message = "No tenés permisos para realizar esta operación.") {
    super(message, 403, "FORBIDDEN");
  }
}

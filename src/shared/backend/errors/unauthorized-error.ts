
import { AppError } from "./app-error";

export class UnauthorizedError extends AppError {
  constructor(message = "No autenticado.") {
    super(message, 401, "UNAUTHORIZED");
  }
}

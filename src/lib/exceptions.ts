import { showToast } from "./toast";

export class AppError extends Error {
  public code: string;
  public originalError?: unknown;

  constructor(message: string, code = "UNKNOWN_ERROR", originalError?: unknown) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.originalError = originalError;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class DatabaseError extends AppError {
  constructor(message: string, originalError?: unknown) {
    super(message, "DATABASE_ERROR", originalError);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class AuthError extends AppError {
  constructor(message: string, originalError?: unknown) {
    super(message, "AUTHENTICATION_ERROR", originalError);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class NetworkError extends AppError {
  constructor(message: string, originalError?: unknown) {
    super(message, "NETWORK_ERROR", originalError);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Centrally log and display user-facing feedback for any caught error/exception.
 */
export function handleError(error: unknown, fallbackMessage = "An unexpected error occurred") {
  console.error("[Central Error Handler]:", error);

  let message = fallbackMessage;
  let code = "UNKNOWN";

  if (error instanceof AppError) {
    message = error.message;
    code = error.code;
  } else if (error instanceof Error) {
    message = error.message;
  } else if (typeof error === "string") {
    message = error;
  }

  if (typeof window !== "undefined") {
    showToast.error(message, `Code: ${code}`);
  }
  return { message, code };
}

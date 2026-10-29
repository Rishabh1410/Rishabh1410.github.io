// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { AppError, DatabaseError, AuthError, NetworkError, handleError } from "../lib/exceptions";

describe("Application Exception Hierarchy & Error Handling", () => {
  it("should maintain proper prototype inheritance with instanceof", () => {
    const dbErr = new DatabaseError("Database failure", { detail: "Timeout" });
    expect(dbErr).toBeInstanceOf(DatabaseError);
    expect(dbErr).toBeInstanceOf(AppError);
    expect(dbErr).toBeInstanceOf(Error);
    expect(dbErr.code).toBe("DATABASE_ERROR");
    expect(dbErr.message).toBe("Database failure");
    expect(dbErr.originalError).toEqual({ detail: "Timeout" });

    const authErr = new AuthError("Session expired");
    expect(authErr).toBeInstanceOf(AuthError);
    expect(authErr).toBeInstanceOf(AppError);
    expect(authErr).toBeInstanceOf(Error);
    expect(authErr.code).toBe("AUTHENTICATION_ERROR");

    const netErr = new NetworkError("Connection refused");
    expect(netErr).toBeInstanceOf(NetworkError);
    expect(netErr).toBeInstanceOf(AppError);
    expect(netErr).toBeInstanceOf(Error);
    expect(netErr.code).toBe("NETWORK_ERROR");
  });

  it("should extract code and message correctly in handleError", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const customErr = new AppError("Invalid voucher code", "INVALID_COUPON");

    const handled = handleError(customErr);
    expect(handled.message).toBe("Invalid voucher code");
    expect(handled.code).toBe("INVALID_COUPON");

    const genericErr = new Error("Generic network glitch");
    const handledGeneric = handleError(genericErr);
    expect(handledGeneric.message).toBe("Generic network glitch");
    expect(handledGeneric.code).toBe("UNKNOWN");

    const stringErr = handleError("Raw string failure");
    expect(stringErr.message).toBe("Raw string failure");
    expect(stringErr.code).toBe("UNKNOWN");

    consoleSpy.mockRestore();
  });
});

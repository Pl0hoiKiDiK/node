import { timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { HttpError } from "./http-error";

export function internalAuth(secret: string): RequestHandler {
  return (request, _response, next) => {
    const supplied = request.header("x-internal-secret") ?? "";
    const expected = Buffer.from(secret);
    const actual = Buffer.from(supplied);
    if (
      actual.length !== expected.length ||
      !timingSafeEqual(actual, expected)
    ) {
      next(
        new HttpError(
          401,
          "unauthorized",
          "Internal service credentials required",
        ),
      );
      return;
    }
    next();
  };
}

import cors from "cors";
import express, { type ErrorRequestHandler, type Express } from "express";
import helmet from "helmet";
import { HEALTH_STATUS, type HealthResponse } from "@innogram/shared";
import { AuthService } from "./auth-service";
import { HttpError } from "./http-error";
import { internalAuth } from "./internal-auth";
import {
  parseLogin,
  parseProfile,
  parseRegistration,
  parseToken,
} from "./validation";

export function createApp(service: AuthService): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: service.config.clientUrl, credentials: true }));
  app.use(express.json({ limit: "16kb" }));

  app.get("/health", (_request, response) => {
    const healthResponse: HealthResponse = { status: HEALTH_STATUS.OK };
    response.json(healthResponse);
  });

  app.use("/internal", internalAuth(service.config.internalSecret));

  app.post("/internal/auth/register", async (request, response) => {
    const input = parseRegistration(request.body);
    const body = request.body as Record<string, unknown>;
    const result = await service.register(input, {
      ipAddress: typeof body.clientIp === "string" ? body.clientIp : "",
      userAgent:
        typeof body.clientUserAgent === "string" ? body.clientUserAgent : "",
    });
    response.status(201).json(result);
  });

  app.post("/internal/auth/login", async (request, response) => {
    const input = parseLogin(request.body);
    const body = request.body as Record<string, unknown>;
    const result = await service.login(input.email, input.password, {
      ipAddress: typeof body.clientIp === "string" ? body.clientIp : "",
      userAgent:
        typeof body.clientUserAgent === "string" ? body.clientUserAgent : "",
    });
    response.json(result);
  });

  app.post("/internal/auth/validate", async (request, response) => {
    const accessToken = parseToken(
      (request.body as Record<string, unknown> | undefined)?.accessToken,
      "accessToken",
    );
    response.json(await service.tokens.validate(accessToken));
  });

  app.post("/internal/auth/refresh", async (request, response) => {
    const body = request.body as Record<string, unknown> | undefined;
    const refreshToken = parseToken(body?.refreshToken, "refreshToken");
    response.json(
      await service.tokens.refresh(
        refreshToken,
        typeof body?.clientIp === "string" ? body.clientIp : "",
        typeof body?.clientUserAgent === "string" ? body.clientUserAgent : "",
      ),
    );
  });

  app.post("/internal/auth/logout", async (request, response) => {
    const body = request.body as Record<string, unknown> | undefined;
    const refreshToken = parseToken(body?.refreshToken, "refreshToken");
    const accessToken =
      typeof body?.accessToken === "string" ? body.accessToken : undefined;
    await service.tokens.logout(refreshToken, accessToken);
    response.status(204).end();
  });

  app.post("/internal/auth/complete-profile", async (request, response) => {
    const body = request.body as Record<string, unknown> | undefined;
    const accessToken = parseToken(body?.accessToken, "accessToken");
    const claims = await service.tokens.validate(accessToken);
    await service.completeProfile(claims.userId, parseProfile(body?.profile));
    response.status(204).end();
  });

  app.get("/internal/auth/oauth/initiate", async (_request, response) => {
    response.json({ redirectUrl: await service.google.initiate() });
  });

  app.post("/internal/auth/oauth/exchange-code", async (request, response) => {
    const body = request.body as Record<string, unknown> | undefined;
    const code = parseToken(body?.code, "code");
    const state = parseToken(body?.state, "state");
    response.json(
      await service.google.exchange(
        code,
        state,
        typeof body?.clientIp === "string" ? body.clientIp : "",
        typeof body?.clientUserAgent === "string" ? body.clientUserAgent : "",
      ),
    );
  });

  const errorHandler: ErrorRequestHandler = (
    error: unknown,
    _request,
    response,
    _next,
  ) => {
    void _next;
    if (error instanceof HttpError) {
      response
        .status(error.status)
        .json({
          statusCode: error.status,
          code: error.code,
          message: error.message,
        });
      return;
    }
    if (
      typeof error === 'object' &&
      error !== null &&
      'status' in error &&
      error.status === 400
    ) {
      response.status(400).json({
        statusCode: 400,
        code: 'validation_error',
        message: 'Invalid JSON request',
      });
      return;
    }
    console.error("Auth request failed:", error);
    response
      .status(500)
      .json({
        statusCode: 500,
        code: "internal_error",
        message: "Internal server error",
      });
  };
  app.use(errorHandler);
  return app;
}

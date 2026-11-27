import type { PvitApiErrorOptions, PvitErrorOptions } from "./types/errors.js";

export class PvitError extends Error {
  readonly code: string;

  constructor(message: string, options: PvitErrorOptions = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = "PvitError";
    this.code = options.code ?? "PVIT_ERROR";
  }
}

export class PvitApiError extends PvitError {
  readonly httpStatus: number;
  readonly statusCode: number;
  readonly error: string;
  readonly messages: string[];
  readonly path: string | undefined;
  readonly errors: Record<string, string> | undefined;
  readonly raw: unknown;

  constructor(options: PvitApiErrorOptions) {
    super(options.message, {
      code: options.error,
      ...(options.raw !== undefined ? { cause: options.raw } : {}),
    });
    this.name = "PvitApiError";
    this.httpStatus = options.httpStatus;
    this.statusCode = options.statusCode;
    this.error = options.error;
    this.messages = options.messages ?? [];
    this.path = options.path;
    this.errors = options.errors;
    this.raw = options.raw;
  }
}

export class PvitNetworkError extends PvitError {
  constructor(message: string, options: PvitErrorOptions = {}) {
    super(message, { ...options, code: options.code ?? "NETWORK_ERROR" });
    this.name = "PvitNetworkError";
  }
}

export class PvitTimeoutError extends PvitError {
  constructor(message: string, options: PvitErrorOptions = {}) {
    super(message, { ...options, code: options.code ?? "TIMEOUT_ERROR" });
    this.name = "PvitTimeoutError";
  }
}

export class PvitValidationError extends PvitError {
  constructor(message: string, options: PvitErrorOptions = {}) {
    super(message, { ...options, code: options.code ?? "VALIDATION_ERROR" });
    this.name = "PvitValidationError";
  }
}

export class PvitAuthError extends PvitError {
  constructor(message: string, options: PvitErrorOptions = {}) {
    super(message, { ...options, code: options.code ?? "AUTH_ERROR" });
    this.name = "PvitAuthError";
  }
}

export function isPvitError(error: unknown): error is PvitError {
  return error instanceof PvitError;
}

export function isPvitApiError(error: unknown): error is PvitApiError {
  return error instanceof PvitApiError;
}

export function isRetryablePvitError(error: unknown): boolean {
  if (error instanceof PvitNetworkError || error instanceof PvitTimeoutError) {
    return true;
  }
  if (error instanceof PvitApiError) {
    return error.httpStatus === 429 || error.httpStatus >= 500;
  }
  return false;
}

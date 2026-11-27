export type PvitErrorCode = number;
export type PvitErrorType = string;

export interface PvitErrorOptions {
  code?: string;
  cause?: unknown;
}

export interface PvitApiErrorOptions {
  httpStatus: number;
  statusCode: number;
  error: PvitErrorType;
  message: string;
  messages?: string[];
  path?: string;
  errors?: Record<string, string>;
  raw?: unknown;
}

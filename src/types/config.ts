import type { SecretResponse } from "./auth.js";

export interface PvitCodeUrls {
  secret: string;
  payment: string;
  link: string;
  status: string;
  fees: string;
  balance: string;
  kyc: string;
  countries: string;
  operators: string;
  qrCode: string;
  report: string;
}

export interface PvitLogger {
  debug?(message: string, meta?: Record<string, unknown>): void;
  info?(message: string, meta?: Record<string, unknown>): void;
  warn?(message: string, meta?: Record<string, unknown>): void;
  error?(message: string, meta?: Record<string, unknown>): void;
}

export interface PvitClientConfig {
  baseUrl?: string;
  apiVersion?: string;
  operationAccountCode: string;
  codeUrls: PvitCodeUrls;
  secret?: string;
  password?: string;
  callbackUrlCode?: string;
  successRedirectionUrlCode?: string;
  failedRedirectionUrlCode?: string;
  timeoutMs?: number;
  fetch?: typeof fetch;
  headers?: Record<string, string>;
  autoRefreshSecret?: boolean;
  secretRefreshSkewSeconds?: number;
  onSecretRenewed?: (response: SecretResponse) => void;
  logger?: PvitLogger;
}

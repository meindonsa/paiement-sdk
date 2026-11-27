import { PVIT_API_BASE_URL, PVIT_API_VERSION } from "./constants.js";
import {
  PvitApiError,
  PvitAuthError,
  PvitNetworkError,
  PvitTimeoutError,
  PvitValidationError,
} from "./errors.js";
import type {
  CreatePaymentInput,
  OperatorCode,
  PvitClientConfig,
  RenewSecretInput,
  SecretResponse,
  SecretState,
  TransactionResponse,
  TransactionStatus,
} from "./types/index.js";

export interface PvitClient {
  createPayment(input: CreatePaymentInput): Promise<TransactionResponse>;
  renewSecret(input?: RenewSecretInput): Promise<SecretResponse>;
  setSecret(secret: string, expiresIn?: number): void;
  clearSecret(): void;
  getSecretState(): SecretState;
}

const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_SECRET_REFRESH_SKEW_SECONDS = 60;

export function createPvitClient(config: PvitClientConfig): PvitClient {
  return new PvitClientImpl(config);
}

class PvitClientImpl implements PvitClient {
  private readonly baseUrl: string;
  private readonly apiVersion: string;
  private readonly operationAccountCode: string;
  private readonly codeUrls: PvitClientConfig["codeUrls"];
  private readonly password: string | undefined;
  private readonly callbackUrlCode: string | undefined;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;
  private readonly headers: Record<string, string>;
  private readonly autoRefreshSecret: boolean;
  private readonly secretRefreshSkewSeconds: number;
  private readonly onSecretRenewed: ((response: SecretResponse) => void) | undefined;
  private readonly logger: PvitClientConfig["logger"];

  private secret: string | undefined;
  private secretExpiresAt: number | undefined;
  private secretRequest: Promise<SecretResponse> | undefined;

  constructor(config: PvitClientConfig) {
    if (!config.operationAccountCode) {
      throw new PvitValidationError("config.operationAccountCode is required");
    }
    if (!config.codeUrls?.secret) {
      throw new PvitValidationError("config.codeUrls.secret is required");
    }
    if (!config.codeUrls.payment) {
      throw new PvitValidationError("config.codeUrls.payment is required");
    }

    this.baseUrl = stripTrailingSlash(config.baseUrl ?? PVIT_API_BASE_URL);
    this.apiVersion = config.apiVersion ?? PVIT_API_VERSION;
    this.operationAccountCode = config.operationAccountCode;
    this.codeUrls = config.codeUrls;
    this.password = config.password;
    this.callbackUrlCode = config.callbackUrlCode;
    this.timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchImpl = config.fetch ?? globalThis.fetch;
    this.headers = config.headers ?? {};
    this.autoRefreshSecret = config.autoRefreshSecret ?? true;
    this.secretRefreshSkewSeconds =
      config.secretRefreshSkewSeconds ?? DEFAULT_SECRET_REFRESH_SKEW_SECONDS;
    this.onSecretRenewed = config.onSecretRenewed;
    this.logger = config.logger;

    if (typeof this.fetchImpl !== "function") {
      throw new PvitValidationError("A fetch implementation is required");
    }
    if (this.timeoutMs <= 0) {
      throw new PvitValidationError("config.timeoutMs must be greater than 0");
    }
    if (this.secretRefreshSkewSeconds < 0) {
      throw new PvitValidationError(
        "config.secretRefreshSkewSeconds must be greater than or equal to 0",
      );
    }

    this.secret = config.secret;
    this.secretExpiresAt = undefined;
  }

  async createPayment(input: CreatePaymentInput): Promise<TransactionResponse> {
    this.validatePayment(input);

    const operationAccountCode = input.operationAccountCode ?? this.operationAccountCode;
    const callbackUrlCode = input.callbackUrlCode ?? this.callbackUrlCode;

    const body: Record<string, unknown> = {
      amount: input.amount,
      reference: input.reference,
      service: "RESTFUL",
      customer_account_number: input.customerAccountNumber,
      merchant_operation_account_code: operationAccountCode,
      transaction_type: "PAYMENT",
      owner_charge: input.ownerCharge,
      operator_code: input.operatorCode,
    };

    if (input.agent !== undefined) {
      body.agent = input.agent;
    }
    if (input.product !== undefined) {
      body.product = input.product;
    }
    if (input.freeInfo !== undefined) {
      body.free_info = input.freeInfo;
    }
    if (input.ownerChargeOperator !== undefined) {
      body.owner_charge_operator = input.ownerChargeOperator;
    }
    if (callbackUrlCode !== undefined) {
      body.callback_url_code = callbackUrlCode;
    }

    const url = this.buildUrl(this.codeUrls.payment, "rest");
    const response = await this.authorizedFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw await this.toApiError(response);
    }

    return this.mapTransactionResponse(await this.readJson(response));
  }

  async renewSecret(input?: RenewSecretInput): Promise<SecretResponse> {
    return this.performRenewSecret(
      input?.operationAccountCode ?? this.operationAccountCode,
      input?.password ?? this.password,
    );
  }

  setSecret(secret: string, expiresIn?: number): void {
    if (!secret) {
      throw new PvitValidationError("secret must not be empty");
    }
    this.secret = secret;
    this.secretExpiresAt = expiresIn === undefined ? undefined : Date.now() + expiresIn * 1000;
  }

  clearSecret(): void {
    this.secret = undefined;
    this.secretExpiresAt = undefined;
  }

  getSecretState(): SecretState {
    return {
      hasSecret: this.secret !== undefined,
      ...(this.secretExpiresAt !== undefined ? { expiresAt: this.secretExpiresAt } : {}),
      isExpired: this.isSecretExpired(),
    };
  }

  private async authorizedFetch(url: string, init: RequestInit): Promise<Response> {
    let secret = await this.getSecret();
    let response = await this.fetchWithTimeout(url, this.withAuthHeaders(init, secret));

    if ((response.status === 401 || response.status === 403) && this.canRenewSecret()) {
      this.clearSecret();
      secret = await this.renewSecretInternal();
      response = await this.fetchWithTimeout(url, this.withAuthHeaders(init, secret));
    }

    return response;
  }

  private async getSecret(): Promise<string> {
    if (this.secret !== undefined && !this.isSecretExpired()) {
      return this.secret;
    }
    if (!this.canRenewSecret()) {
      throw new PvitAuthError(
        "No valid X-Secret available. Provide config.secret or config.password with autoRefreshSecret enabled.",
      );
    }
    return this.renewSecretInternal();
  }

  private async renewSecretInternal(): Promise<string> {
    if (this.secretRequest === undefined) {
      this.secretRequest = this.performRenewSecret(
        this.operationAccountCode,
        this.password,
      ).finally(() => {
        this.secretRequest = undefined;
      });
    }
    const response = await this.secretRequest;
    return response.secret;
  }

  private async performRenewSecret(
    operationAccountCode: string,
    password: string | undefined,
  ): Promise<SecretResponse> {
    if (password === undefined) {
      throw new PvitAuthError("config.password is required to renew the X-Secret");
    }

    const url = this.buildUrl(this.codeUrls.secret, "renew-secret");
    const form = new URLSearchParams({ operationAccountCode, password });
    const headers = new Headers({
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    });
    for (const [key, value] of Object.entries(this.headers)) {
      headers.set(key, value);
    }

    const response = await this.fetchWithTimeout(url, {
      method: "POST",
      headers,
      body: form.toString(),
    });

    if (!response.ok) {
      throw await this.toApiError(response);
    }

    const secretResponse = this.mapSecretResponse(await this.readJson(response));
    this.secret = secretResponse.secret;
    this.secretExpiresAt = Date.now() + secretResponse.expiresIn * 1000;

    try {
      this.onSecretRenewed?.(secretResponse);
    } catch (error) {
      this.logger?.error?.("onSecretRenewed callback failed", { error });
    }

    return secretResponse;
  }

  private canRenewSecret(): boolean {
    return this.autoRefreshSecret && this.password !== undefined;
  }

  private isSecretExpired(): boolean {
    if (this.secret === undefined) {
      return true;
    }
    if (this.secretExpiresAt === undefined) {
      return false;
    }
    return Date.now() >= this.secretExpiresAt - this.secretRefreshSkewSeconds * 1000;
  }

  private async fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      return await this.fetchImpl(url, { ...init, signal: controller.signal });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new PvitTimeoutError(`PVit request timed out after ${this.timeoutMs} ms`, {
          cause: error,
        });
      }
      throw new PvitNetworkError("Unable to reach the PVit API", { cause: error });
    } finally {
      clearTimeout(timeout);
    }
  }

  private withAuthHeaders(init: RequestInit, secret: string): RequestInit {
    const headers = new Headers(init.headers);
    for (const [key, value] of Object.entries(this.headers)) {
      headers.set(key, value);
    }
    headers.set("Accept", "application/json");
    headers.set("X-Secret", secret);
    return { ...init, headers };
  }

  private buildUrl(codeUrl: string, endpoint: string): string {
    const version = this.apiVersion.replace(/^\/+|\/+$/g, "");
    const versionSegment = version.length > 0 ? `/${version}` : "";
    return `${this.baseUrl}${versionSegment}/${encodeURIComponent(codeUrl)}/${endpoint}`;
  }

  private validatePayment(input: CreatePaymentInput): void {
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new PvitValidationError("amount must be a positive number");
    }
    if (
      typeof input.reference !== "string" ||
      input.reference.length === 0 ||
      input.reference.length > 20
    ) {
      throw new PvitValidationError("reference must contain between 1 and 20 characters");
    }
    if (
      typeof input.customerAccountNumber !== "string" ||
      input.customerAccountNumber.length === 0
    ) {
      throw new PvitValidationError("customerAccountNumber is required");
    }
    if (typeof input.operatorCode !== "string" || input.operatorCode.length === 0) {
      throw new PvitValidationError("operatorCode is required");
    }
    if (input.ownerCharge !== "CUSTOMER" && input.ownerCharge !== "MERCHANT") {
      throw new PvitValidationError("ownerCharge must be CUSTOMER or MERCHANT");
    }
    if (
      input.ownerChargeOperator !== undefined &&
      input.ownerChargeOperator !== "CUSTOMER" &&
      input.ownerChargeOperator !== "MERCHANT"
    ) {
      throw new PvitValidationError("ownerChargeOperator must be CUSTOMER or MERCHANT");
    }
    if (input.operationAccountCode !== undefined && input.operationAccountCode.length === 0) {
      throw new PvitValidationError("operationAccountCode must not be empty");
    }
    if (input.callbackUrlCode !== undefined && input.callbackUrlCode.length === 0) {
      throw new PvitValidationError("callbackUrlCode must not be empty");
    }
  }

  private mapTransactionResponse(payload: unknown): TransactionResponse {
    if (!isRecord(payload)) {
      throw new PvitValidationError("PVit API returned an invalid payment response");
    }

    const status = payload.status;
    const statusCode = payload.status_code;
    const operator = payload.operator;
    const referenceId = payload.reference_id;
    const merchantReferenceId = payload.merchant_reference_id;
    const merchantOperationAccountCode = payload.merchant_operation_account_code;
    const message = payload.message;

    if (
      !isTransactionStatus(status) ||
      (typeof statusCode !== "string" && typeof statusCode !== "number") ||
      typeof operator !== "string" ||
      typeof referenceId !== "string" ||
      typeof merchantReferenceId !== "string" ||
      typeof merchantOperationAccountCode !== "string" ||
      typeof message !== "string"
    ) {
      throw new PvitValidationError("PVit API returned an incomplete payment response");
    }

    return {
      status,
      statusCode: String(statusCode),
      operator: operator as OperatorCode,
      referenceId,
      merchantReferenceId,
      merchantOperationAccountCode,
      message,
    };
  }

  private mapSecretResponse(payload: unknown): SecretResponse {
    if (!isRecord(payload)) {
      throw new PvitValidationError("PVit API returned an invalid secret response");
    }

    const operationAccountCode = payload.operation_account_code;
    const secret = payload.secret;
    const expiresIn = payload.expires_in;

    if (
      typeof operationAccountCode !== "string" ||
      typeof secret !== "string" ||
      typeof expiresIn !== "number"
    ) {
      throw new PvitValidationError("PVit API returned an incomplete secret response");
    }

    return { operationAccountCode, secret, expiresIn };
  }

  private async readJson(response: Response): Promise<unknown> {
    const text = await response.text();
    if (text.length === 0) {
      return undefined;
    }
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new PvitValidationError("PVit API returned invalid JSON");
    }
  }

  private async toApiError(response: Response): Promise<PvitApiError> {
    const text = await response.text();
    let payload: unknown;

    try {
      payload = text.length > 0 ? (JSON.parse(text) as unknown) : undefined;
    } catch {
      payload = undefined;
    }

    const record = isRecord(payload) ? payload : {};
    const statusCode =
      typeof record.status_code === "number" ? record.status_code : response.status;
    const error =
      typeof record.error === "string" ? record.error : response.statusText || "HTTP_ERROR";
    const message =
      typeof record.message === "string"
        ? record.message
        : response.statusText || `PVit API error (${response.status})`;
    const messages = Array.isArray(record.messages)
      ? record.messages.filter((item): item is string => typeof item === "string")
      : [];
    const path = typeof record.path === "string" ? record.path : undefined;
    const errorsValue = record.errors;
    const errors = isRecord(errorsValue)
      ? Object.fromEntries(
          Object.entries(errorsValue).filter(
            (entry): entry is [string, string] => typeof entry[1] === "string",
          ),
        )
      : undefined;

    return new PvitApiError({
      httpStatus: response.status,
      statusCode,
      error,
      message,
      messages,
      ...(path !== undefined ? { path } : {}),
      ...(errors !== undefined ? { errors } : {}),
      ...(payload !== undefined ? { raw: payload } : {}),
    });
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTransactionStatus(value: unknown): value is TransactionStatus {
  return value === "PENDING" || value === "SUCCESS" || value === "FAILED" || value === "AMBIGUOUS";
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

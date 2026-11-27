# Surface API du SDK PVit

> Signatures uniquement, sans implémentation.
> Convention : `camelCase` côté SDK, converti automatiquement en `snake_case` pour l'API PVit.
> Le client authentifié (`PvitClient`) utilise `X-Secret` et doit rester côté serveur.
> Implémenté à ce stade : `createPayment` et la gestion du secret `X-Secret` associée.

## Résumé des fonctions

### Client

| Fonction | Entrée | Sortie |
|---|---|---|
| `createPvitClient` | `PvitClientConfig` | `PvitClient` |
| `renewSecret` | `RenewSecretInput?` | `Promise<SecretResponse>` |
| `setSecret` | `secret: string`, `expiresIn?: number` | `void` |
| `clearSecret` | — | `void` |
| `getSecretState` | — | `SecretState` |
| `createPayment` | `CreatePaymentInput` | `Promise<TransactionResponse>` |
| `createRefund` | `CreateRefundInput` | `Promise<TransactionResponse>` |
| `createSplitPayment` | `CreateSplitPaymentInput` | `Promise<TransactionResponse>` |
| `createPaymentLink` | `CreatePaymentLinkInput` | `Promise<PaymentLinkResponse>` |
| `getTransactionStatus` | `TransactionStatusInput` | `Promise<TransactionStatusResponse>` |
| `waitForTransaction` | `TransactionStatusInput`, `WaitForTransactionOptions?` | `Promise<TransactionStatusResponse>` |
| `getFees` | `FeesInput` | `Promise<FeesResponse>` |
| `getBalance` | `BalanceInput?` | `Promise<BalanceResponse>` |
| `verifyKyc` | `KycInput` | `Promise<KycResponse>` |
| `getCountries` | — | `Promise<Country[]>` |
| `getOperators` | `OperatorsInput` | `Promise<Operator[]>` |
| `generateQrCode` | `GenerateQrCodeInput` | `Promise<QrCodeResponse>` |
| `generateQrCodeImage` | `GenerateQrCodeInput` | `Promise<BinaryResponse>` |
| `createReport` | `CreateReportInput` | `Promise<CreateReportResult>` |
| `getReport` | `ReportJobInput` | `Promise<ReportJob>` |
| `waitForReport` | `ReportJobInput`, `WaitOptions<ReportJob>?` | `Promise<ReportJob>` |
| `downloadReport` | `ReportJobInput` | `Promise<ReportDownload>` |
| `request` | `PvitRequestOptions` | `Promise<T>` |
| `dispose` | — | `void` |

### Helpers autonomes

| Fonction | Entrée | Sortie |
|---|---|---|
| `parseStatusWebhook` | `unknown` | `StatusWebhookPayload` |
| `buildStatusWebhookAck` | `StatusWebhookPayload` | `StatusWebhookAck` |
| `verifyReportWebhook` | `VerifyReportWebhookInput` | `Promise<ReportWebhookPayload>` |
| `isTrustedWebhookIp` | `ip: string`, `allowedIps?: readonly string[]` | `boolean` |
| `assertTrustedWebhookIp` | `ip: string`, `allowedIps?: readonly string[]` | `void` |
| `isFinalStatus` | `TransactionStatus` | `boolean` |
| `isSuccessfulStatus` | `TransactionStatus` | `boolean` |
| `isPendingStatus` | `TransactionStatus` | `boolean` |
| `isAmbiguousStatus` | `TransactionStatus` | `boolean` |
| `isValidMerchantReference` | `reference: string` | `boolean` |
| `assertMerchantReference` | `reference: string` | `void` |
| `createMerchantReference` | `MerchantReferenceOptions?` | `string` |
| `isPvitError` | `unknown` | `error is PvitError` |
| `isPvitApiError` | `unknown` | `error is PvitApiError` |
| `isRetryablePvitError` | `unknown` | `boolean` |

---

## 1. Création du client

```ts
export function createPvitClient(config: PvitClientConfig): PvitClient;

export interface PvitClient {
  renewSecret(input?: RenewSecretInput): Promise<SecretResponse>;
  setSecret(secret: string, expiresIn?: number): void;
  clearSecret(): void;
  getSecretState(): SecretState;

  createPayment(input: CreatePaymentInput): Promise<TransactionResponse>;
  createRefund(input: CreateRefundInput): Promise<TransactionResponse>;
  createSplitPayment(input: CreateSplitPaymentInput): Promise<TransactionResponse>;

  createPaymentLink(input: CreatePaymentLinkInput): Promise<PaymentLinkResponse>;

  getTransactionStatus(input: TransactionStatusInput): Promise<TransactionStatusResponse>;
  waitForTransaction(
    input: TransactionStatusInput,
    options?: WaitForTransactionOptions,
  ): Promise<TransactionStatusResponse>;

  getFees(input: FeesInput): Promise<FeesResponse>;
  getBalance(input?: BalanceInput): Promise<BalanceResponse>;
  verifyKyc(input: KycInput): Promise<KycResponse>;
  getCountries(): Promise<Country[]>;
  getOperators(input: OperatorsInput): Promise<Operator[]>;

  generateQrCode(input: GenerateQrCodeInput): Promise<QrCodeResponse>;
  generateQrCodeImage(input: GenerateQrCodeInput): Promise<BinaryResponse>;

  createReport(input: CreateReportInput): Promise<CreateReportResult>;
  getReport(input: ReportJobInput): Promise<ReportJob>;
  waitForReport(input: ReportJobInput, options?: WaitOptions<ReportJob>): Promise<ReportJob>;
  downloadReport(input: ReportJobInput): Promise<ReportDownload>;

  request<T>(options: PvitRequestOptions): Promise<T>;
  dispose(): void;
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
  retries?: number;
  retryDelayMs?: number;
  fetch?: typeof fetch;
  headers?: Record<string, string>;
  autoRefreshSecret?: boolean;
  secretRefreshSkewSeconds?: number;
  onSecretRenewed?: (response: SecretResponse) => void;
  logger?: PvitLogger;
}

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
```

---

## 2. Authentification

```ts
export interface RenewSecretInput {
  operationAccountCode?: string;
  password?: string;
}

export interface SecretResponse {
  operationAccountCode: string;
  secret: string;
  expiresIn: number;
}

export interface SecretState {
  hasSecret: boolean;
  expiresAt?: number;
  isExpired: boolean;
}
```

---

## 3. Paiements

```ts
export interface PaymentBaseInput {
  amount: number;
  reference: string;
  customerAccountNumber: string;
  operatorCode: OperatorCode;
  ownerCharge: ChargeOwner;
  ownerChargeOperator?: ChargeOwner;
  agent?: string;
  product?: string;
  freeInfo?: string;
  callbackUrlCode?: string;
  operationAccountCode?: string;
}

export type CreatePaymentInput = PaymentBaseInput;

export type CreateRefundInput = PaymentBaseInput;

export interface CreateSplitPaymentInput extends PaymentBaseInput {
  beneficiaries: Beneficiary[];
  sharingType: SharingType;
}

export type SharingType = "PERCENT" | "FIXED";

export type MsisdnType = "MERCHANT" | "CUSTOMER";

export type BeneficiaryDestination =
  | {
      kind: "MOBILE_MONEY";
      operatorCode: OperatorCode;
      msisdn: string;
      msisdnType: MsisdnType;
      accountOperationCode?: string;
    }
  | {
      kind: "PVIT_ACCOUNT";
      operatorCode: OperatorCode;
      accountOperationCode: string;
      msisdn?: never;
      msisdnType?: never;
    };

export interface Beneficiary {
  destination: BeneficiaryDestination;
  value: number;
  beneficiaryCode?: string;
}

export interface TransactionResponse {
  status: TransactionStatus;
  statusCode: string;
  operator: OperatorCode;
  referenceId: string;
  merchantReferenceId: string;
  merchantOperationAccountCode: string;
  message: string;
}
```

---

## 4. Liens de paiement

```ts
export interface PaymentLinkBaseInput {
  amount: number;
  reference: string;
  ownerCharge: ChargeOwner;
  ownerChargeOperator?: ChargeOwner;
  agent?: string;
  product?: string;
  freeInfo?: string;
  callbackUrlCode?: string;
  successRedirectionUrlCode?: string;
  failedRedirectionUrlCode?: string;
  operationAccountCode?: string;
}

export type CreatePaymentLinkInput =
  | (PaymentLinkBaseInput & {
      service: "WEB";
      customerAccountNumber?: string;
    })
  | (PaymentLinkBaseInput & {
      service: "RESTLINK" | "VISA_MASTERCARD";
      customerAccountNumber: string;
    });

export interface PaymentLinkResponse {
  url: string;
  merchantReferenceId: string;
  status: TransactionStatus;
  statusCode: number;
}
```

---

## 5. Statut de transaction

```ts
export interface TransactionStatusInput {
  transactionId: string;
  transactionOperation: TransactionType;
  operationAccountCode?: string;
}

export interface TransactionStatusResponse {
  date: string;
  status: TransactionStatus;
  amount: number;
  fees: number;
  operator: OperatorCode;
  merchantReferenceId: string;
  customerAccountNumber: string;
  merchantOperationAccountCode: string;
}

export interface WaitOptions<T> {
  timeoutMs?: number;
  intervalMs?: number;
  signal?: AbortSignal;
  onPoll?: (value: T) => void;
}

export interface WaitForTransactionOptions extends WaitOptions<TransactionStatusResponse> {
  stopOnAmbiguous?: boolean;
}
```

---

## 6. Frais

```ts
export interface FeesInput {
  amount: number;
  operatorCode: OperatorCode;
  transactionType: TransactionType;
  operationAccountCode?: string;
}

export interface FeesResponse {
  fees: number;
  totalAmount: number;
}
```

---

## 7. Solde

```ts
export interface BalanceInput {
  operationAccountCode?: string;
}

export interface BalanceResponse {
  balance: number;
  merchantOperationAccountCode: string;
}
```

---

## 8. KYC

```ts
export interface KycInput {
  customerAccountNumber: string;
  operatorCode: OperatorCode;
}

export interface KycData {
  firstname?: string;
  [key: string]: unknown;
}

export interface KycResponseV2 {
  data: KycData;
}

export interface KycResponseV1 {
  fullName: string;
  customerAccountNumber: string;
  isActive: boolean;
}

export type KycResponse = KycResponseV2 | KycResponseV1;
```

---

## 9. Pays

```ts
export interface Country {
  name: string;
  isoCode: string;
  status: boolean;
}
```

---

## 10. Opérateurs

```ts
export interface OperatorsInput {
  countryCode: string;
}

export interface Operator {
  name: string;
  active: boolean;
  slug: string;
  imagePath: string;
  prefix: string;
  country: Country;
}
```

---

## 11. QR code

```ts
export interface QrCodeBaseInput {
  terminalId: string;
  callbackUrlCode?: string;
  transactionType?: TransactionType;
  operationAccountCode?: string;
}

export type GenerateQrCodeInput =
  | (QrCodeBaseInput & {
      amount?: never;
      reference?: never;
    })
  | (QrCodeBaseInput & {
      amount: number;
      reference: string;
    });

export interface QrCodeResponse {
  status: TransactionStatus;
  referenceId: string;
  merchantReferenceId: string;
  data: string;
}

export interface BinaryResponse {
  data: Uint8Array;
  contentType: string;
  fileName?: string;
}
```

---

## 12. Reporting

```ts
export interface CreateReportInput {
  startDate: string;
  endDate: string;
  format: ReportFormat;
  status?: TransactionStatus[];
  operation?: TransactionType[];
  country?: string[];
  operator?: OperatorCode[];
  orderBy?: string;
  orderDirection?: "ASC" | "DESC";
  limit?: number;
  notificationUrl?: string;
  operationAccountCode?: string;
}

export interface ReportJob {
  jobId: string;
  status: ReportStatus;
  operationAccountCode: string;
  format: ReportFormat;
  requestedAt: string;
  startedAt?: string;
  finishedAt?: string;
  expiresAt: string;
  rowCount?: number;
  fileSizeBytes?: number;
  checksumSha256?: string;
  fileName?: string;
  statusUrl?: string;
  downloadUrl?: string;
  errorCode?: ReportErrorCode;
}

export interface CreateReportResult {
  job: ReportJob;
  reused: boolean;
}

export interface ReportJobInput {
  jobId: string;
  operationAccountCode?: string;
}

export interface ReportDownload {
  data: Uint8Array;
  contentType: string;
  fileName?: string;
  checksumSha256?: string;
}
```

---

## 13. Webhooks

```ts
export const PVIT_WEBHOOK_IPS: readonly string[];

export interface StatusWebhookPayload {
  transactionId: string;
  merchantReferenceId: string;
  status: "SUCCESS" | "FAILED";
  amount: number;
  customerId: string;
  fees: number;
  totalAmount: number;
  chargeOwner: ChargeOwner;
  freeInfo: string;
  transactionOperation: TransactionType;
  code: number;
  operator: OperatorCode;
  accountOperationCode: string;
  operatorOwnerCharge: ChargeOwner;
  operatorFees: number;
  amountCredited: number;
}

export interface StatusWebhookAck {
  transactionId: string;
  responseCode: number;
}

export function parseStatusWebhook(payload: unknown): StatusWebhookPayload;

export function buildStatusWebhookAck(payload: StatusWebhookPayload): StatusWebhookAck;

export interface ReportWebhookHeaders {
  "x-pvit-event": string;
  "x-pvit-signature": string;
  "x-pvit-signature-timestamp": string;
  "x-pvit-delivery-id": string;
}

export interface ReportCompletedWebhookPayload {
  event: "report.completed";
  jobId: string;
  operationAccountCode: string;
  status: "READY";
  format: ReportFormat;
  rowCount: number;
  fileSizeBytes: number;
  checksumSha256: string;
  fileName: string;
  requestedAt: string;
  finishedAt: string;
  expiresAt: string;
  errorCode?: null;
}

export interface ReportFailedWebhookPayload {
  event: "report.failed";
  jobId: string;
  operationAccountCode: string;
  status: "FAILED";
  format: ReportFormat;
  requestedAt: string;
  expiresAt: string;
  errorCode: ReportErrorCode;
  rowCount?: number;
  fileSizeBytes?: number;
  checksumSha256?: string;
  fileName?: string;
  finishedAt?: string;
}

export type ReportWebhookPayload =
  | ReportCompletedWebhookPayload
  | ReportFailedWebhookPayload;

export interface VerifyReportWebhookInput {
  rawBody: string | Uint8Array;
  headers: ReportWebhookHeaders;
  secret: string;
  toleranceSeconds?: number;
  now?: number;
}

export function verifyReportWebhook(
  input: VerifyReportWebhookInput,
): Promise<ReportWebhookPayload>;

export function isTrustedWebhookIp(
  ip: string,
  allowedIps?: readonly string[],
): boolean;

export function assertTrustedWebhookIp(
  ip: string,
  allowedIps?: readonly string[],
): void;
```

---

## 14. Erreurs

```ts
export class PvitError extends Error {
  readonly code: string;
  readonly cause?: unknown;
}

export class PvitApiError extends PvitError {
  readonly httpStatus: number;
  readonly statusCode: number;
  readonly error: PvitErrorType;
  readonly messages: string[];
  readonly path?: string;
  readonly errors?: Record<string, string>;
  readonly raw?: unknown;
}

export class PvitNetworkError extends PvitError {}

export class PvitTimeoutError extends PvitError {}

export class PvitValidationError extends PvitError {}

export class PvitAuthError extends PvitError {}

export class PvitWebhookSignatureError extends PvitError {}

export type PvitErrorCode = number;
export type PvitErrorType = string;

export function isPvitError(error: unknown): error is PvitError;

export function isPvitApiError(error: unknown): error is PvitApiError;

export function isRetryablePvitError(error: unknown): boolean;
```

> `PvitErrorCode` et `PvitErrorType` seront des unions exactes générées depuis les 80 codes de `PVIT_API_REFERENCE.md` §8.

---

## 15. Utilitaires

```ts
export function isFinalStatus(status: TransactionStatus): boolean;

export function isSuccessfulStatus(status: TransactionStatus): boolean;

export function isPendingStatus(status: TransactionStatus): boolean;

export function isAmbiguousStatus(status: TransactionStatus): boolean;

export interface MerchantReferenceOptions {
  prefix?: string;
  length?: number;
}

export function isValidMerchantReference(reference: string): boolean;

export function assertMerchantReference(reference: string): void;

export function createMerchantReference(options?: MerchantReferenceOptions): string;
```

---

## 16. Bas niveau

```ts
export interface PvitRequestOptions {
  method: "GET" | "POST";
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  form?: Record<string, string>;
  headers?: Record<string, string>;
  auth?: boolean;
  responseType?: "json" | "binary";
  signal?: AbortSignal;
  timeoutMs?: number;
  retries?: number;
}
```

---

## 17. Adaptateurs framework (phase 2)

> Le client authentifié ne doit pas être embarqué dans un frontend.
> Ces adaptateurs devront appeler un backend marchand qui utilise `PvitClient`.

| Framework | Fonctions / composants proposés |
|---|---|
| React | `PvitProvider`, `usePvit`, `usePvitTransaction` |
| Vue | `createPvitPlugin`, `usePvit` |
| Angular | `providePvit`, `injectPvit`, `PvitService` |

---

## Types de base

```ts
export type Currency = "XAF";

export type TransactionStatus = "PENDING" | "SUCCESS" | "FAILED" | "AMBIGUOUS";

export type TransactionType = "PAYMENT" | "GIVE_CHANGE";

export type ChargeOwner = "CUSTOMER" | "MERCHANT";

export type PaymentService = "RESTFUL";

export type LinkService = "WEB" | "VISA_MASTERCARD" | "RESTLINK";

export type ReportFormat = "CSV" | "JSONL" | "XLSX";

export type ReportStatus = "PENDING" | "RUNNING" | "READY" | "FAILED" | "EXPIRED";

export type ReportErrorCode =
  | "ROW_LIMIT_EXCEEDED"
  | "STORAGE_UNAVAILABLE"
  | "EXPORT_TIMEOUT"
  | "INTERNAL";
```

> `OperatorCode` est défini dans `src/types/operators.ts` (union exhaustive des codes opérateurs de la référence §9).

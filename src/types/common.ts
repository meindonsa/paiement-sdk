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

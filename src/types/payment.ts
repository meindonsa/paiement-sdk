import type { ChargeOwner, TransactionStatus } from "./common.js";
import type { OperatorCode } from "./operators.js";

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

export interface TransactionResponse {
  status: TransactionStatus;
  statusCode: string;
  operator: OperatorCode;
  referenceId: string;
  merchantReferenceId: string;
  merchantOperationAccountCode: string;
  message: string;
}

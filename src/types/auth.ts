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

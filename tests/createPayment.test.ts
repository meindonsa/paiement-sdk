import { describe, expect, it, vi } from "vitest";
import {
  createPvitClient,
  PvitApiError,
  PvitValidationError,
  type PvitClientConfig,
} from "../src/index.js";

const codeUrls = {
  secret: "secret-code",
  payment: "payment-code",
  link: "link-code",
  status: "status-code",
  fees: "fees-code",
  balance: "balance-code",
  kyc: "kyc-code",
  countries: "countries-code",
  operators: "operators-code",
  qrCode: "qrcode-code",
  report: "report-code",
};

function createConfig(overrides: Partial<PvitClientConfig> = {}): PvitClientConfig {
  return {
    baseUrl: "https://api.test.local",
    operationAccountCode: "ACC_TEST",
    codeUrls,
    ...overrides,
  };
}

const paymentInput = {
  amount: 150,
  reference: "REF123",
  customerAccountNumber: "074111111",
  operatorCode: "AIRTEL_MONEY",
  ownerCharge: "CUSTOMER",
} as const;

const paymentResponse = {
  status: "PENDING",
  status_code: "200",
  operator: "AIRTEL_MONEY",
  reference_id: "PAY123",
  merchant_reference_id: "REF123",
  merchant_operation_account_code: "ACC_TEST",
  message: "ok",
};

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  return new Response(JSON.stringify(body), { ...init, headers });
}

type FetchHandler = (url: string, init: RequestInit) => Response | Promise<Response>;

function createFetchMock(handler: FetchHandler) {
  const mock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    return handler(url, init ?? {});
  });

  return { fetch: mock as unknown as typeof fetch, mock };
}

describe("createPayment", () => {
  it("sends the PVit payment payload and maps the response", async () => {
    const { fetch, mock } = createFetchMock(() => jsonResponse(paymentResponse));
    const client = createPvitClient(createConfig({ fetch, secret: "secret-value" }));

    const result = await client.createPayment({
      ...paymentInput,
      ownerChargeOperator: "MERCHANT",
      agent: "AGENT1",
      product: "PROD1",
      freeInfo: "free",
      callbackUrlCode: "CB123",
    });

    expect(result).toEqual({
      status: "PENDING",
      statusCode: "200",
      operator: "AIRTEL_MONEY",
      referenceId: "PAY123",
      merchantReferenceId: "REF123",
      merchantOperationAccountCode: "ACC_TEST",
      message: "ok",
    });

    expect(mock).toHaveBeenCalledTimes(1);
    const [url, init] = mock.mock.calls[0]!;
    expect(url).toBe("https://api.test.local/v2/payment-code/rest");
    expect(init?.method).toBe("POST");

    const headers = new Headers(init?.headers);
    expect(headers.get("X-Secret")).toBe("secret-value");
    expect(headers.get("Content-Type")).toBe("application/json");

    expect(JSON.parse(String(init?.body))).toEqual({
      amount: 150,
      reference: "REF123",
      service: "RESTFUL",
      customer_account_number: "074111111",
      merchant_operation_account_code: "ACC_TEST",
      transaction_type: "PAYMENT",
      owner_charge: "CUSTOMER",
      operator_code: "AIRTEL_MONEY",
      owner_charge_operator: "MERCHANT",
      agent: "AGENT1",
      product: "PROD1",
      free_info: "free",
      callback_url_code: "CB123",
    });
  });

  it("renews the secret when none is provided, then uses it for the payment", async () => {
    const { fetch, mock } = createFetchMock((url) => {
      if (url.endsWith("/renew-secret")) {
        return jsonResponse({
          operation_account_code: "ACC_TEST",
          secret: "renewed-secret",
          expires_in: 3600,
        });
      }
      return jsonResponse(paymentResponse);
    });
    const onSecretRenewed = vi.fn();
    const client = createPvitClient(
      createConfig({ fetch, password: "pass", onSecretRenewed }),
    );

    const result = await client.createPayment(paymentInput);

    expect(result.status).toBe("PENDING");
    expect(onSecretRenewed).toHaveBeenCalledWith({
      operationAccountCode: "ACC_TEST",
      secret: "renewed-secret",
      expiresIn: 3600,
    });

    expect(mock).toHaveBeenCalledTimes(2);
    const [renewUrl, renewInit] = mock.mock.calls[0]!;
    expect(renewUrl).toBe("https://api.test.local/v2/secret-code/renew-secret");
    const renewHeaders = new Headers(renewInit?.headers);
    expect(renewHeaders.get("Content-Type")).toBe("application/x-www-form-urlencoded");
    expect(String(renewInit?.body)).toBe("operationAccountCode=ACC_TEST&password=pass");

    const [paymentUrl, paymentInit] = mock.mock.calls[1]!;
    expect(paymentUrl).toBe("https://api.test.local/v2/payment-code/rest");
    expect(new Headers(paymentInit?.headers).get("X-Secret")).toBe("renewed-secret");
  });

  it("renews and retries once when the current secret is rejected", async () => {
    let paymentCalls = 0;
    const { fetch, mock } = createFetchMock((url) => {
      if (url.endsWith("/renew-secret")) {
        return jsonResponse({
          operation_account_code: "ACC_TEST",
          secret: "renewed-secret",
          expires_in: 3600,
        });
      }

      paymentCalls += 1;
      if (paymentCalls === 1) {
        return jsonResponse(
          {
            status_code: 3100,
            error: "AUTHENTICATION_FAILED",
            message: "Authenication failed",
          },
          { status: 403 },
        );
      }

      return jsonResponse(paymentResponse);
    });
    const client = createPvitClient(
      createConfig({ fetch, secret: "expired-secret", password: "pass" }),
    );

    const result = await client.createPayment(paymentInput);

    expect(result.status).toBe("PENDING");
    expect(mock).toHaveBeenCalledTimes(3);
    const [, retryInit] = mock.mock.calls[2]!;
    expect(new Headers(retryInit?.headers).get("X-Secret")).toBe("renewed-secret");
  });

  it("throws PvitApiError for an API error response", async () => {
    const { fetch } = createFetchMock(() =>
      jsonResponse(
        {
          date: "23102024-153045",
          status_code: 5000,
          error: "TRANSACTION_REFERENCE_ALREADY_EXISTS",
          message: "The reference [] already exists",
          messages: ["duplicate reference"],
          path: "/v2/payment-code/rest",
          errors: { reference: "already exists" },
        },
        { status: 409 },
      ),
    );
    const client = createPvitClient(createConfig({ fetch, secret: "secret-value" }));

    const error = await client.createPayment(paymentInput).catch((cause: unknown) => cause);

    expect(error).toBeInstanceOf(PvitApiError);
    const apiError = error as PvitApiError;
    expect(apiError.httpStatus).toBe(409);
    expect(apiError.statusCode).toBe(5000);
    expect(apiError.error).toBe("TRANSACTION_REFERENCE_ALREADY_EXISTS");
    expect(apiError.message).toBe("The reference [] already exists");
    expect(apiError.messages).toEqual(["duplicate reference"]);
    expect(apiError.path).toBe("/v2/payment-code/rest");
    expect(apiError.errors).toEqual({ reference: "already exists" });
  });

  it("rejects invalid input before calling the API", async () => {
    const { fetch, mock } = createFetchMock(() => jsonResponse(paymentResponse));
    const client = createPvitClient(createConfig({ fetch, secret: "secret-value" }));

    await expect(
      client.createPayment({ ...paymentInput, amount: 0 }),
    ).rejects.toBeInstanceOf(PvitValidationError);
    expect(mock).not.toHaveBeenCalled();
  });
});

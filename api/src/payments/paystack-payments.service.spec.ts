import { createHmac } from "crypto";
import { AuthService } from "../auth/auth.service";
import { UserProfile } from "../users/dto/user-profile.dto";
import { PaystackClient } from "./paystack.client";
import { PaystackPaymentsService } from "./paystack-payments.service";
import { PaymentsRepository } from "./payments.repository";

describe("PaystackPaymentsService", () => {
  const repository = {
    findAttendee: jest.fn(),
    findAttendeeByStatusLink: jest.fn(),
    findLinkContext: jest.fn(),
    expireOldLinks: jest.fn(),
    findOpenLink: jest.fn(),
    supersedeOpenLinks: jest.fn(),
    insertInitiating: jest.fn(),
    markLinkPending: jest.fn(),
    markLinkFailed: jest.fn(),
    findPaystackNotificationContext: jest.fn(),
    recordVerifiedCallback: jest.fn(),
    applyPaidPayment: jest.fn(),
  } as unknown as PaymentsRepository;
  const client = {
    initialize: jest.fn(),
    verify: jest.fn(),
  } as unknown as PaystackClient;
  const auth = { hasRole: jest.fn() } as unknown as AuthService;
  const service = new PaystackPaymentsService(repository, client, auth);
  const user = { id: "user-1" } as UserProfile;

  beforeEach(() => {
    jest.resetAllMocks();
    (auth.hasRole as jest.Mock).mockReturnValue(true);
    (repository.findAttendee as jest.Mock).mockResolvedValue({
      email: "alex@example.com",
      status: "confirmed",
      organization_id: "org-1",
      currency_code: "ZAR",
      payment_provider: "paystack",
      payment_client_secret: "sk_test_example",
      payment_webhook_secret: "whsec_example",
      payment_baseurl: "https://api.paystack.co",
      amount_due_cents: 10000,
      amount_paid_cents: 2500,
    });
    (repository.findOpenLink as jest.Mock).mockResolvedValue(null);
    (repository.applyPaidPayment as jest.Mock).mockResolvedValue("applied");
  });

  it("initializes checkout for the outstanding amount and stores its reference", async () => {
    (client.initialize as jest.Mock).mockImplementation(
      (_secret, _baseUrl, input) =>
        Promise.resolve({
          linkId: input.reference,
          url: "https://checkout.paystack.com/example",
        }),
    );
    const result = await service.createLink(user, "meet-1", "attendee-1");
    expect(client.initialize).toHaveBeenCalledWith(
      "sk_test_example",
      "https://api.paystack.co",
      expect.objectContaining({
        email: "alex@example.com",
        amount: 7500,
        reference: result.paymentId,
        callbackUrl: "http://localhost:5173/payments/paystack/callback",
      }),
    );
    expect(repository.insertInitiating).toHaveBeenCalledWith(
      expect.objectContaining({ provider: "paystack", amountCents: 7500 }),
    );
    expect(repository.markLinkPending).toHaveBeenCalledWith(
      result.paymentId,
      expect.objectContaining({ linkId: result.paymentId }),
    );
  });

  it("applies a signed, verified notification exactly once through the repository", async () => {
    const reference = "payment-ref";
    const event = { event: "charge.success", data: { id: 123, reference } };
    const body = Buffer.from(JSON.stringify(event));
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = createHmac("sha512", "whsec_example")
      .update(`${timestamp}.`)
      .update(body)
      .digest("hex");
    (repository.findPaystackNotificationContext as jest.Mock).mockResolvedValue(
      {
        id: reference,
        org_id: "org-1",
        meet_id: "meet-1",
        attendee_id: "attendee-1",
        merchant_reference: reference,
        amount_cents: 7500,
        payment_client_secret: "sk_test_example",
        payment_webhook_secret: "whsec_example",
      },
    );
    (client.verify as jest.Mock).mockResolvedValue({
      id: 123,
      reference,
      amount: 7500,
      currency: "ZAR",
      status: "success",
    });
    await expect(
      service.handleNotification(body, {
        "paystack-signature": `t=${timestamp},v1=whk_test:${signature}`,
      }),
    ).resolves.toEqual({ ok: true });
    expect(repository.applyPaidPayment).toHaveBeenCalledWith(
      reference,
      "123",
      7500,
      `webhook:${reference}:123`,
      "paystack",
    );
    expect(repository.recordVerifiedCallback).toHaveBeenCalledWith(
      expect.anything(),
      `webhook:${reference}:123`,
      "123",
      7500,
      "Paystack",
    );
  });

  it("rejects an invalid signature before verification or accounting", async () => {
    const body = Buffer.from(
      JSON.stringify({ event: "charge.success", data: { reference: "ref" } }),
    );
    (repository.findPaystackNotificationContext as jest.Mock).mockResolvedValue(
      {
        payment_client_secret: "sk_test_example",
        payment_webhook_secret: "whsec_example",
      },
    );
    await expect(
      service.handleNotification(body, {
        "x-paystack-signature": "0".repeat(128),
      }),
    ).rejects.toThrow("Invalid webhook signature");
    expect(client.verify).not.toHaveBeenCalled();
    expect(repository.applyPaidPayment).not.toHaveBeenCalled();
  });

  it("rejects a verified transaction with a different amount", async () => {
    const body = Buffer.from(
      JSON.stringify({
        event: "charge.success",
        data: { id: 123, reference: "ref" },
      }),
    );
    const signature = createHmac("sha512", "sk_test_example")
      .update(body)
      .digest("hex");
    (repository.findPaystackNotificationContext as jest.Mock).mockResolvedValue(
      { payment_client_secret: "sk_test_example", amount_cents: 7500 },
    );
    (client.verify as jest.Mock).mockResolvedValue({
      id: 123,
      reference: "ref",
      amount: 100,
      currency: "ZAR",
      status: "success",
    });
    await expect(
      service.handleNotification(body, { "x-paystack-signature": signature }),
    ).rejects.toThrow("Payment does not match the link");
    expect(repository.applyPaidPayment).not.toHaveBeenCalled();
  });

  it("verifies the returned reference and applies a successful payment", async () => {
    (repository.findPaystackNotificationContext as jest.Mock).mockResolvedValue(
      {
        status: "pending",
        merchant_reference: "ref",
        amount_cents: 7500,
        payment_client_secret: "sk_test_example",
      },
    );
    (client.verify as jest.Mock).mockResolvedValue({
      id: 123,
      reference: "ref",
      amount: 7500,
      currency: "ZAR",
      status: "success",
    });
    await expect(service.verifyReturnedPayment("ref")).resolves.toEqual({
      status: "paid",
    });
    expect(repository.applyPaidPayment).toHaveBeenCalledWith(
      "ref",
      "123",
      7500,
      "redirect:ref:123",
      "paystack",
    );
  });

  it("does not mark an unsuccessful returned transaction paid", async () => {
    (repository.findPaystackNotificationContext as jest.Mock).mockResolvedValue(
      {
        status: "pending",
        amount_cents: 7500,
        payment_client_secret: "sk_test_example",
      },
    );
    (client.verify as jest.Mock).mockResolvedValue({ status: "pending" });
    await expect(service.verifyReturnedPayment("ref")).resolves.toEqual({
      status: "pending",
    });
    expect(repository.applyPaidPayment).not.toHaveBeenCalled();
  });

  it("does not verify an already paid transaction again", async () => {
    (repository.findPaystackNotificationContext as jest.Mock).mockResolvedValue(
      { status: "paid" },
    );
    await expect(service.verifyReturnedPayment("ref")).resolves.toEqual({
      status: "paid",
    });
    expect(client.verify).not.toHaveBeenCalled();
  });
});

import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import * as request from "supertest";
import { PaystackPaymentsController } from "./paystack-payments.controller";
import { PaystackPaymentsService } from "./paystack-payments.service";

describe("PaystackPaymentsController", () => {
  let app: INestApplication;
  const payments = {
    handleNotification: jest.fn().mockResolvedValue({ ok: true }),
    createAttendeeLink: jest.fn().mockResolvedValue({
      paymentId: "payment-1",
      link: "https://checkout.paystack.com/example",
    }),
    getLinkContext: jest.fn().mockResolvedValue({
      status: "pending",
      meetCode: "share-1",
      attendeeId: "attendee-1",
    }),
    verifyReturnedPayment: jest.fn().mockResolvedValue({ status: "paid" }),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [PaystackPaymentsController],
      providers: [{ provide: PaystackPaymentsService, useValue: payments }],
    }).compile();
    app = module.createNestApplication({ rawBody: true });
    app.setGlobalPrefix("api/v1");
    await app.init();
  });

  afterAll(async () => app.close());
  beforeEach(() => jest.clearAllMocks());

  it("receives the original JSON bytes at the notification route", async () => {
    const body = JSON.stringify({
      event: "charge.success",
      data: { id: 123, reference: "ref-1" },
    });
    await request(app.getHttpServer())
      .post("/api/v1/payments/paystack/notify")
      .set("Content-Type", "application/json")
      .send(body)
      .expect(200, { ok: true });
    expect(payments.handleNotification).toHaveBeenCalledWith(
      Buffer.from(body),
      expect.any(Object),
    );
  });

  it("serves a payment link by reference and lets attendees open checkout", async () => {
    const id = "bacbd553-0dd4-48b0-8ad5-2e62afef2337";
    await request(app.getHttpServer())
      .get(`/api/v1/payments/paystack/links/${id}`)
      .expect(200);
    await request(app.getHttpServer())
      .post(`/api/v1/payments/paystack/links/share-1/${id}`)
      .expect(201);
    expect(payments.getLinkContext).toHaveBeenCalledWith(id);
    expect(payments.createAttendeeLink).toHaveBeenCalledWith("share-1", id);
  });

  it("verifies a returned payment by reference", async () => {
    const id = "bacbd553-0dd4-48b0-8ad5-2e62afef2337";
    await request(app.getHttpServer())
      .post(`/api/v1/payments/paystack/links/${id}/verify`)
      .expect(200, { status: "paid" });
    expect(payments.verifyReturnedPayment).toHaveBeenCalledWith(id);
  });
});

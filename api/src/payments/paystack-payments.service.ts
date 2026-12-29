import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { AuthService } from "../auth/auth.service";
import { UserProfile } from "../users/dto/user-profile.dto";
import { PaymentsRepository } from "./payments.repository";
import { PaystackClient, paystackBaseUrl } from "./paystack.client";
import { verifyPaystackWebhook } from "./verify-paystack-webhook";

@Injectable()
export class PaystackPaymentsService {
  constructor(
    private readonly repository: PaymentsRepository,
    private readonly client: PaystackClient,
    private readonly auth: AuthService,
  ) {}

  async getLinkContext(paymentId: string) {
    const link = await this.repository.findLinkContext(paymentId, "paystack");
    if (!link) throw new NotFoundException("Payment link not found");
    return {
      meetCode: link.share_code,
      attendeeId: link.attendee_id,
      status: link.status,
      link: link.status === "pending" ? link.payment_url : null,
    };
  }

  async createLink(user: UserProfile, meetId: string, attendeeId: string) {
    const attendee = await this.repository.findAttendee(meetId, attendeeId);
    if (!attendee) throw new NotFoundException("Attendee not found");
    if (!this.auth.hasRole(user, attendee.organization_id, "organizer")) {
      throw new ForbiddenException("Only organizers can create payment links");
    }
    return this.createLinkForAttendee(attendee, meetId, attendeeId);
  }

  async createAttendeeLink(meetCode: string, attendeeId: string) {
    const attendee = await this.repository.findAttendeeByStatusLink(
      meetCode,
      attendeeId,
    );
    if (!attendee) throw new NotFoundException("Attendee not found");
    return this.createLinkForAttendee(attendee, attendee.meet_id, attendeeId);
  }

  private async createLinkForAttendee(
    attendee: Awaited<ReturnType<PaymentsRepository["findAttendee"]>>,
    meetId: string,
    attendeeId: string,
  ) {
    if (
      attendee.payment_provider !== "paystack" ||
      !attendee.payment_client_secret ||
      !attendee.payment_webhook_secret
    ) {
      throw new BadRequestException(
        "No payment gateways configured for this organisation",
      );
    }
    if (attendee.currency_code !== "ZAR") {
      throw new BadRequestException("Paystack payments require a ZAR meet");
    }
    if (!attendee.email?.trim()) {
      throw new BadRequestException(
        "An attendee email is required for payment",
      );
    }
    if (!["confirmed", "checked-in", "attended"].includes(attendee.status)) {
      throw new BadRequestException("Attendee must be accepted before payment");
    }
    const amount =
      Number(attendee.amount_due_cents) - Number(attendee.amount_paid_cents);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new BadRequestException("No payment is due");
    }
    if (amount < 100) {
      throw new BadRequestException("Paystack requires at least ZAR 1.00");
    }
    const baseUrl = paystackBaseUrl(attendee.payment_baseurl);
    await this.repository.expireOldLinks(attendeeId, "paystack");
    const existing = await this.repository.findOpenLink(
      attendeeId,
      amount,
      "paystack",
    );
    if (existing)
      return {
        paymentId: existing.id,
        link: existing.payment_url,
        expiresAt: existing.expires_at,
      };
    await this.repository.supersedeOpenLinks(attendeeId);
    const id = randomUUID();
    try {
      await this.repository.insertInitiating({
        id,
        orgId: attendee.organization_id,
        meetId,
        attendeeId,
        amountCents: amount,
        merchantReference: id,
        provider: "paystack",
      });
    } catch (error: any) {
      if (error?.code === "23505") {
        throw new ConflictException(
          "A payment link is already being created for this attendee",
        );
      }
      throw error;
    }
    try {
      const callbackUrl = new URL(
        "/payments/paystack/callback",
        `${(process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "")}/`,
      ).toString();
      const link = await this.client.initialize(
        attendee.payment_client_secret,
        baseUrl,
        {
          email: attendee.email.trim(),
          amount,
          reference: id,
          callbackUrl,
        },
      );
      await this.repository.markLinkPending(id, link);
      return { paymentId: id, link: link.url, expiresAt: null };
    } catch (error) {
      await this.repository.markLinkFailed(id);
      throw error;
    }
  }

  async handleNotification(
    rawBody: Buffer | undefined,
    headers: Record<string, string | string[] | undefined>,
  ) {
    if (!rawBody) throw new BadRequestException("Missing webhook body");
    let event: any;
    try {
      event = JSON.parse(rawBody.toString("utf8"));
    } catch {
      throw new BadRequestException("Invalid webhook body");
    }
    if (
      event?.event !== "charge.success" ||
      typeof event?.data?.reference !== "string"
    ) {
      throw new BadRequestException("Unsupported payment event");
    }
    const reference = event.data.reference;
    const link =
      await this.repository.findPaystackNotificationContext(reference);
    if (!link) throw new NotFoundException("Payment link not found");
    if (
      !link.payment_client_secret ||
      !verifyPaystackWebhook(
        rawBody,
        headers,
        link.payment_webhook_secret,
        link.payment_client_secret,
      )
    ) {
      throw new ForbiddenException("Invalid webhook signature");
    }
    const status = await this.verifyAndApplyPayment(
      link,
      reference,
      `webhook:${reference}`,
      event.data.id,
    );
    if (status !== "paid") {
      throw new BadRequestException("Payment has not completed");
    }
    return { ok: true };
  }

  async verifyReturnedPayment(reference: string) {
    const link =
      await this.repository.findPaystackNotificationContext(reference);
    if (!link) throw new NotFoundException("Payment link not found");
    if (link.status === "paid") return { status: "paid" };
    if (!["pending", "expired", "superseded"].includes(link.status)) {
      return { status: link.status };
    }
    if (!link.payment_client_secret) {
      throw new BadRequestException("Payment gateway is unavailable");
    }
    return {
      status: await this.verifyAndApplyPayment(
        link,
        reference,
        `redirect:${reference}`,
      ),
    };
  }

  private async verifyAndApplyPayment(
    link: Awaited<
      ReturnType<PaymentsRepository["findPaystackNotificationContext"]>
    >,
    reference: string,
    source: string,
    eventPaymentId?: unknown,
  ) {
    const transaction = await this.client.verify(
      link.payment_client_secret,
      paystackBaseUrl(link.payment_baseurl),
      reference,
    );
    if (transaction.status !== "success") return "pending" as const;
    if (
      transaction.reference !== reference ||
      transaction.currency !== "ZAR" ||
      !Number.isSafeInteger(transaction.amount) ||
      transaction.amount !== Number(link.amount_cents) ||
      !Number.isSafeInteger(transaction.id) ||
      (eventPaymentId !== undefined && eventPaymentId !== transaction.id)
    ) {
      throw new BadRequestException("Payment does not match the link");
    }
    const paymentId = String(transaction.id);
    const webhookId = `${source}:${paymentId}`;
    await this.repository.recordVerifiedCallback(
      link,
      webhookId,
      paymentId,
      transaction.amount,
      "Paystack",
    );
    const result = await this.repository.applyPaidPayment(
      reference,
      paymentId,
      transaction.amount,
      webhookId,
      "paystack",
    );
    if (result === "missing") throw new NotFoundException("Payment not found");
    if (result === "conflict")
      throw new BadRequestException("Payment does not match the link");
    return "paid" as const;
  }
}

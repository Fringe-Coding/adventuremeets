import { BadGatewayException, Injectable } from "@nestjs/common";

export function paystackBaseUrl(value?: string | null): string {
  const url = new URL(value || "https://api.paystack.co");
  if (
    url.protocol !== "https:" ||
    url.hostname !== "api.paystack.co" ||
    url.port ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    url.username ||
    url.password
  ) {
    throw new BadGatewayException("Invalid Paystack base URL");
  }
  return url.origin;
}

@Injectable()
export class PaystackClient {
  async initialize(
    secret: string,
    baseUrl: string,
    input: {
      email: string;
      amount: number;
      reference: string;
      callbackUrl: string;
    },
  ) {
    const response = await fetch(`${baseUrl}/transaction/initialize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: input.email,
        amount: input.amount,
        currency: "ZAR",
        reference: input.reference,
        callback_url: input.callbackUrl,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok)
      throw new BadGatewayException("Paystack initialization failed");
    const body = (await response.json()) as {
      status?: boolean;
      data?: { authorization_url?: unknown; reference?: unknown };
    };
    const link = body.data?.authorization_url;
    if (
      body.status !== true ||
      body.data?.reference !== input.reference ||
      typeof link !== "string"
    ) {
      throw new BadGatewayException("Invalid Paystack initialization response");
    }
    let url: URL;
    try {
      url = new URL(link);
    } catch {
      throw new BadGatewayException("Invalid Paystack checkout URL");
    }
    if (
      url.protocol !== "https:" ||
      url.hostname !== "checkout.paystack.com" ||
      url.port ||
      url.username ||
      url.password
    ) {
      throw new BadGatewayException("Invalid Paystack checkout URL");
    }
    return { linkId: input.reference, url: link };
  }

  async verify(secret: string, baseUrl: string, reference: string) {
    const response = await fetch(
      `${baseUrl}/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${secret}` },
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!response.ok)
      throw new BadGatewayException("Paystack verification failed");
    const body = (await response.json()) as {
      status?: boolean;
      data?: {
        id?: unknown;
        status?: unknown;
        reference?: unknown;
        amount?: unknown;
        currency?: unknown;
      };
    };
    if (body.status !== true || !body.data)
      throw new BadGatewayException("Invalid Paystack verification response");
    return body.data;
  }
}

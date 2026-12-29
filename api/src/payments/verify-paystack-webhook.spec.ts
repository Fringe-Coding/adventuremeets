import { createHmac } from "crypto";
import { verifyPaystackWebhook } from "./verify-paystack-webhook";

describe("verifyPaystackWebhook", () => {
  const body = Buffer.from('{"event":"charge.success"}');
  const now = 1760000000;

  it("accepts a current signed header and rejects replayed timestamps", () => {
    const signature = createHmac("sha512", "whsec_example")
      .update(`${now}.`)
      .update(body)
      .digest("hex");
    const headers = {
      "paystack-signature": `t=${now},v1=whk_example:${signature}`,
    };
    expect(
      verifyPaystackWebhook(body, headers, "whsec_example", "sk_example", now),
    ).toBe(true);
    expect(
      verifyPaystackWebhook(
        body,
        headers,
        "whsec_example",
        "sk_example",
        now + 301,
      ),
    ).toBe(false);
    expect(
      verifyPaystackWebhook(
        body,
        {
          ...headers,
          "x-paystack-signature": createHmac("sha512", "sk_example")
            .update(body)
            .digest("hex"),
          "paystack-signature": "invalid",
        },
        "whsec_example",
        "sk_example",
        now,
      ),
    ).toBe(false);
  });

  it("accepts the legacy signature while Paystack still sends it", () => {
    const signature = createHmac("sha512", "sk_example")
      .update(body)
      .digest("hex");
    expect(
      verifyPaystackWebhook(
        body,
        { "x-paystack-signature": signature },
        null,
        "sk_example",
        now,
      ),
    ).toBe(true);
  });
});

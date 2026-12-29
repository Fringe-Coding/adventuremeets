import { createHmac, timingSafeEqual } from "crypto";

export function verifyPaystackWebhook(
  rawBody: Buffer,
  headers: Record<string, string | string[] | undefined>,
  signingSecret: string | null,
  apiSecret: string,
  now = Math.floor(Date.now() / 1000),
): boolean {
  const current = headers["paystack-signature"];
  if (current !== undefined) {
    if (typeof current !== "string" || !signingSecret) return false;
    const parts = current.split(",").map((part) => part.trim());
    const timestampText = parts.find((part) => part.startsWith("t="))?.slice(2);
    if (!timestampText || !/^\d+$/.test(timestampText)) return false;
    const timestamp = Number(timestampText);
    if (!Number.isSafeInteger(timestamp) || Math.abs(now - timestamp) > 300)
      return false;
    const expected = createHmac("sha512", signingSecret)
      .update(`${timestamp}.`)
      .update(rawBody)
      .digest();
    return parts.some((part) => {
      if (!part.startsWith("v1=")) return false;
      const signature = part.slice(3).split(":", 2)[1];
      return (
        !!signature &&
        /^[0-9a-f]{128}$/.test(signature) &&
        timingSafeEqual(expected, Buffer.from(signature, "hex"))
      );
    });
  }
  const legacy = headers["x-paystack-signature"];
  if (typeof legacy !== "string" || !/^[0-9a-f]{128}$/.test(legacy))
    return false;
  const expected = createHmac("sha512", apiSecret).update(rawBody).digest();
  return timingSafeEqual(expected, Buffer.from(legacy, "hex"));
}

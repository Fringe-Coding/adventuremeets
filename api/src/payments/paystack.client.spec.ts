import { PaystackClient } from "./paystack.client";

describe("PaystackClient", () => {
  const client = new PaystackClient();
  const fetchMock = jest.fn();
  const originalFetch = global.fetch;

  beforeAll(() => {
    global.fetch = fetchMock;
  });
  afterAll(() => {
    global.fetch = originalFetch;
  });
  beforeEach(() => fetchMock.mockReset());

  it("initializes a ZAR checkout with a server-side secret key", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        status: true,
        data: {
          authorization_url: "https://checkout.paystack.com/example",
          reference: "ref-1",
        },
      }),
    });
    await expect(
      client.initialize("sk_test_secret", "https://api.paystack.co", {
        email: "alex@example.com",
        amount: 7500,
        reference: "ref-1",
        callbackUrl: "https://example.com/payments/paystack/callback",
      }),
    ).resolves.toEqual({
      linkId: "ref-1",
      url: "https://checkout.paystack.com/example",
    });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.paystack.co/transaction/initialize");
    expect(options.headers.Authorization).toBe("Bearer sk_test_secret");
    expect(JSON.parse(options.body)).toEqual({
      email: "alex@example.com",
      amount: 7500,
      currency: "ZAR",
      reference: "ref-1",
      callback_url: "https://example.com/payments/paystack/callback",
    });
  });

  it("rejects an unexpected checkout origin", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        status: true,
        data: {
          authorization_url: "https://example.org/phishing",
          reference: "ref-1",
        },
      }),
    });
    await expect(
      client.initialize("sk_test_secret", "https://api.paystack.co", {
        email: "alex@example.com",
        amount: 7500,
        reference: "ref-1",
        callbackUrl: "https://example.com/callback",
      }),
    ).rejects.toThrow("Invalid Paystack checkout URL");
  });
});

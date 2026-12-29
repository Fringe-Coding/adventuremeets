import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PaystackPaymentCallbackPage from "../PaystackPaymentCallbackPage";

const mutate = vi.fn();

vi.mock("../../hooks/useStitchPaymentLinkQuery", () => ({
  useStitchPaymentLinkQuery: () => ({
    data: { status: "pending", meetCode: "meet-1", attendeeId: "attendee-1" },
    isLoading: false,
  }),
}));

vi.mock("../usePaystackPaymentVerification", () => ({
  usePaystackPaymentVerification: () => ({
    mutate,
    isPending: false,
    data: { status: "paid" },
  }),
}));

describe("PaystackPaymentCallbackPage", () => {
  beforeEach(() => mutate.mockClear());

  it("verifies the returned reference and shows the confirmed status", async () => {
    render(
      <MemoryRouter
        initialEntries={["/payments/paystack/callback?reference=payment-1"]}
      >
        <Routes>
          <Route
            path="/payments/paystack/callback"
            element={<PaystackPaymentCallbackPage />}
          />
        </Routes>
      </MemoryRouter>,
    );
    await waitFor(() => expect(mutate).toHaveBeenCalledWith("payment-1"));
    expect(screen.getByText("Thank you for your payment")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View application status" }),
    ).toHaveAttribute("href", "/meets/meet-1/attendee-1");
  });
});

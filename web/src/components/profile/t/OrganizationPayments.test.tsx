import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { OrganizationPayments } from "../OrganizationPayments";

const saveSettings = vi.fn();
const paymentSettings = {
  paymentProvider: null,
  paymentClientId: "",
  paymentBaseUrl: "https://express.stitch.money",
  hasClientSecret: false,
  hasWebhookSecret: false,
};

vi.mock("../../../context/organizationContext", () => ({
  useCurrentOrganization: () => ({ currentOrganizationId: "org-1" }),
}));

vi.mock("../../../hooks/useOrganizationPaymentSettings", () => ({
  useOrganizationPaymentSettings: () => ({
    data: paymentSettings,
    isLoading: false,
    error: null,
    saveSettings,
    isSaving: false,
    saveError: null,
  }),
}));

describe("OrganizationPayments", () => {
  beforeEach(() => saveSettings.mockReset().mockResolvedValue({}));

  it("saves Paystack credentials without requiring a client ID", async () => {
    render(<OrganizationPayments />);
    fireEvent.mouseDown(
      screen.getByRole("combobox", { name: "Payment provider" }),
    );
    fireEvent.click(screen.getByRole("option", { name: "Paystack" }));
    expect(screen.queryByLabelText("Client ID")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Secret key"), {
      target: { value: "sk_test_example" },
    });
    fireEvent.change(screen.getByLabelText("Webhook signing secret"), {
      target: { value: "whsec_example" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Save payment settings" }),
    );
    await waitFor(() =>
      expect(saveSettings).toHaveBeenCalledWith({
        paymentProvider: "paystack",
        paymentClientId: "",
        paymentClientSecret: "sk_test_example",
        paymentBaseUrl: "https://api.paystack.co",
        paymentWebhookSecret: "whsec_example",
      }),
    );
  });
});

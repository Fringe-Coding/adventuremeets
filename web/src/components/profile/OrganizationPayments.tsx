import {
  Alert,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useCurrentOrganization } from "../../context/organizationContext";
import { useOrganizationPaymentSettings } from "../../hooks/useOrganizationPaymentSettings";

export function OrganizationPayments() {
  const { currentOrganizationId } = useCurrentOrganization();
  const { data, isLoading, error, saveSettings, isSaving, saveError } =
    useOrganizationPaymentSettings(currentOrganizationId);
  const [provider, setProvider] = useState<
    "stitch" | "payfast" | "paystack" | null
  >(null);
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [baseUrl, setBaseUrl] = useState("https://express.stitch.money");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!data) return;
    setProvider(data.paymentProvider);
    setClientId(data.paymentClientId);
    setBaseUrl(data.paymentBaseUrl);
  }, [data]);

  const save = async () => {
    await saveSettings({
      paymentProvider: provider,
      paymentClientId: clientId,
      paymentClientSecret: clientSecret || undefined,
      paymentBaseUrl: baseUrl,
      paymentWebhookSecret: webhookSecret || undefined,
    });
    setClientSecret("");
    setWebhookSecret("");
    setSaved(true);
  };

  return (
    <Stack sx={{ height: { xs: "auto", sm: "100%" }, minHeight: 0 }}>
      <Stack
        spacing={2}
        sx={{
          flex: { xs: "none", sm: 1 },
          minHeight: 0,
          overflowY: { xs: "visible", sm: "auto" },
          pr: { sm: 1 },
          pb: 1,
        }}
      >
        <Typography variant="h6">Payments</Typography>
        <Typography variant="body2" color="text.secondary">
          Configure the payment provider for this organisation.
        </Typography>
        {isLoading ? <Typography>Loading payment settings…</Typography> : null}
        {error ? (
          <Alert severity="error">Could not load payment settings.</Alert>
        ) : null}
        <TextField
          select
          label="Payment provider"
          value={provider ?? ""}
          onChange={(event) => {
            const selected = event.target.value as
              | "stitch"
              | "payfast"
              | "paystack"
              | "";
            setProvider(selected || null);
            setBaseUrl(
              selected === "paystack"
                ? "https://api.paystack.co"
                : selected === "payfast"
                  ? "https://sandbox.payfast.co.za"
                  : "https://express.stitch.money",
            );
            setClientId("");
            setClientSecret("");
            setWebhookSecret("");
            setSaved(false);
          }}
        >
          <MenuItem value="">None</MenuItem>
          <MenuItem value="stitch">Stitch</MenuItem>
          <MenuItem value="payfast">PayFast</MenuItem>
          <MenuItem value="paystack">Paystack</MenuItem>
        </TextField>
        {provider ? (
          <>
            {provider !== "paystack" && (
              <TextField
                label={provider === "payfast" ? "Merchant ID" : "Client ID"}
                value={clientId}
                helperText={
                  provider === "payfast"
                    ? "The 8-digit PayFast merchant ID"
                    : undefined
                }
                onChange={(event) => setClientId(event.target.value)}
              />
            )}
            <TextField
              label={
                provider === "paystack"
                  ? "Secret key"
                  : provider === "payfast"
                    ? "Merchant key"
                    : "Client secret"
              }
              type="password"
              value={clientSecret}
              helperText={
                data?.paymentProvider === provider && data.hasClientSecret
                  ? "Leave blank to keep the saved secret"
                  : "Required"
              }
              onChange={(event) => setClientSecret(event.target.value)}
            />
            <TextField
              label="Base URL"
              value={baseUrl}
              onChange={(event) => setBaseUrl(event.target.value)}
            />
            <TextField
              label={
                provider === "payfast"
                  ? "Security passphrase"
                  : "Webhook signing secret"
              }
              type="password"
              value={webhookSecret}
              helperText={
                data?.paymentProvider === provider && data.hasWebhookSecret
                  ? "Leave blank to keep the saved secret"
                  : provider === "paystack"
                    ? "Enter the Paystack webhook signing secret (whsec_) from Developers > API configuration"
                    : provider === "payfast"
                      ? "Enter the PayFast security passphrase used to sign checkout and notifications"
                      : "Enter the signing secret from Stitch to verify payment notifications"
              }
              onChange={(event) => setWebhookSecret(event.target.value)}
            />
            {provider === "paystack" && (
              <Typography variant="body2" color="text.secondary">
                Set the Paystack webhook URL to your public API URL ending in
                /api/v1/payments/paystack/notify.
              </Typography>
            )}
          </>
        ) : null}
      </Stack>
      <Stack
        spacing={1}
        sx={{ flexShrink: 0, pt: 2, bgcolor: "background.paper" }}
      >
        <Button
          variant="contained"
          disabled={
            isSaving ||
            !data ||
            (provider &&
              ((provider !== "paystack" && !clientId) ||
                (provider === "payfast" && !/^\d{8}$/.test(clientId.trim())) ||
                (!(data.paymentProvider === provider && data.hasClientSecret) &&
                  !clientSecret) ||
                (!(
                  data.paymentProvider === provider && data.hasWebhookSecret
                ) &&
                  !webhookSecret)))
          }
          onClick={() => {
            void save().catch(() => undefined);
          }}
        >
          {isSaving ? "Saving…" : "Save payment settings"}
        </Button>
        {saved ? (
          <Alert severity="success">Payment settings saved.</Alert>
        ) : null}
        {saveError ? <Alert severity="error">{saveError.message}</Alert> : null}
      </Stack>
    </Stack>
  );
}

import { Alert, Button, Container, Stack } from "@mui/material";
import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { FullPageSpinner } from "../components/FullPageSpinner";
import { useStitchPaymentLinkQuery } from "../hooks/useStitchPaymentLinkQuery";

export default function PaystackPaymentStartPage() {
  const { paymentId } = useParams<{ paymentId: string }>();
  const { data, isLoading, error } = useStitchPaymentLinkQuery(
    paymentId,
    false,
    "paystack",
  );
  let checkoutUrl: string | null = null;
  if (data?.link) {
    try {
      const url = new URL(data.link);
      if (
        url.protocol === "https:" &&
        url.hostname === "checkout.paystack.com" &&
        !url.port &&
        !url.username &&
        !url.password
      ) {
        checkoutUrl = url.toString();
      }
    } catch {
      // Show the unavailable link message.
    }
  }

  useEffect(() => {
    if (!paymentId || !checkoutUrl) return;
    window.sessionStorage.setItem("paystackPaymentId", paymentId);
    window.location.assign(checkoutUrl);
  }, [paymentId, checkoutUrl]);

  if (isLoading || checkoutUrl) return <FullPageSpinner />;
  const statusUrl =
    data?.meetCode && data.attendeeId
      ? `/meets/${encodeURIComponent(data.meetCode)}/${encodeURIComponent(data.attendeeId)}`
      : null;
  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Stack spacing={2} alignItems="center">
        <Alert severity="info" sx={{ width: "100%" }}>
          {error
            ? "This payment link could not be opened."
            : "This payment link is no longer available."}
        </Alert>
        {statusUrl && (
          <Button component="a" href={statusUrl} variant="contained">
            View application status
          </Button>
        )}
      </Stack>
    </Container>
  );
}

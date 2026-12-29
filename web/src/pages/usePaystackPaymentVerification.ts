import { useMutation, useQueryClient } from "@tanstack/react-query";
import { stitchPaymentQueryKeys } from "../hooks/useStitchPaymentLinkQuery";
import { useApi } from "../hooks/useApi";

export function usePaystackPaymentVerification() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (paymentId: string) =>
      api.post<{ status: string }>(
        `/payments/paystack/links/${encodeURIComponent(paymentId)}/verify`,
      ),
    onSuccess: (_result, paymentId) => {
      queryClient.invalidateQueries({
        queryKey: stitchPaymentQueryKeys.link(paymentId, "paystack"),
      });
    },
  });
}

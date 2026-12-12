import { useState, useCallback } from "react";
import { paymentService } from "../../../../services/paymentService";

export function useVendorStripe() {
  const [stripeStatus, setStripeStatus] = useState(null);
  const [loadingStripe, setLoadingStripe] = useState(false);
  const [stripeError, setStripeError] = useState("");

  const fetchStripeStatus = useCallback(async () => {
    try {
      const stripeData = await paymentService.getSellerStatus();
      setStripeStatus(stripeData);
    } catch (stErr) {
      console.warn("تنبيه: تعذر جلب حالة Stripe للبائع:", stErr);
    }
  }, []);

  const handleStripeOnboard = useCallback(async () => {
    try {
      setLoadingStripe(true);
      setStripeError("");
      const data = await paymentService.startOnboarding();
      if (data?.onboardingUrl) {
        window.location.href = data.onboardingUrl;
      }
    } catch (err) {
      setStripeError(err.message || "تعذر بدء الربط مع Stripe");
    } finally {
      setLoadingStripe(false);
    }
  }, []);

  return {
    stripeStatus,
    loadingStripe,
    stripeError,
    fetchStripeStatus,
    handleStripeOnboard,
  };
}

import { getPaddleEnvironment, paymentsClientToken } from "./paddle-env";

interface PaddleCheckoutOptions {
  items: { priceId: string; quantity: number }[];
  customer?: { email: string };
  customData: Record<string, string>;
  settings: { displayMode: "overlay"; successUrl: string; allowLogout: boolean; variant: "one-page" };
}

declare global {
  interface Window {
    Paddle?: {
      Environment: { set: (env: "sandbox" | "production") => void };
      Initialize: (options: { token: string }) => void;
      Checkout: { open: (options: PaddleCheckoutOptions) => void };
    };
  }
}

let loading: Promise<void> | null = null;

/** Loads the checkout script once. Browser only: call from an event handler. */
export function initializePaddle(): Promise<void> {
  if (loading) return loading;
  const token = paymentsClientToken;
  if (!token) return Promise.reject(new Error("Payments are not configured"));
  loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    script.onload = () => {
      if (!window.Paddle) {
        reject(new Error("Checkout did not load"));
        return;
      }
      window.Paddle.Environment.set(getPaddleEnvironment() === "sandbox" ? "sandbox" : "production");
      window.Paddle.Initialize({ token });
      resolve();
    };
    script.onerror = () => {
      loading = null;
      reject(new Error("Checkout did not load"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

export function openPaddleCheckout(options: PaddleCheckoutOptions) {
  window.Paddle?.Checkout.open(options);
}

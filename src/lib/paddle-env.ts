// Which payment environment this build talks to: test in the preview, live once published.
// The build swaps the token, so the server can trust this instead of a value sent by the browser.
export type PaddleEnv = "sandbox" | "live";

export const paymentsClientToken: string | undefined = import.meta.env["VITE_PAYMENTS_CLIENT_TOKEN"];

export function getPaddleEnvironment(): PaddleEnv {
  return paymentsClientToken?.startsWith("test_") ? "sandbox" : "live";
}

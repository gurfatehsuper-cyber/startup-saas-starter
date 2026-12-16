import { Environment, EventName, Paddle } from "@paddle/paddle-node-sdk";

import type { PaddleEnv } from "./paddle-env";

export { EventName };

const GATEWAY_BASE_URL = "https://connector-gateway.lovable.dev/paddle";

function getEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`${key} is not configured`);
  return value;
}

function connectionApiKey(env: PaddleEnv): string {
  return getEnv(env === "sandbox" ? "PADDLE_SANDBOX_API_KEY" : "PADDLE_LIVE_API_KEY");
}

export function getPaddleClient(env: PaddleEnv): Paddle {
  const key = connectionApiKey(env);
  return new Paddle(key, {
    environment: GATEWAY_BASE_URL as unknown as Environment,
    customHeaders: { "X-Connection-Api-Key": key, "Lovable-API-Key": getEnv("LOVABLE_API_KEY") },
  });
}

/** For REST calls the SDK does not cover, such as looking a price up by its catalog id. */
export async function gatewayFetch(env: PaddleEnv, path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${GATEWAY_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Connection-Api-Key": connectionApiKey(env),
      "Lovable-API-Key": getEnv("LOVABLE_API_KEY"),
      ...init?.headers,
    },
  });
}

export async function resolvePriceId(env: PaddleEnv, externalId: string): Promise<string> {
  const response = await gatewayFetch(env, `/prices?external_id=${encodeURIComponent(externalId)}`);
  const result = (await response.json()) as { data?: { id?: string }[] };
  const id = result.data?.[0]?.id;
  if (!id) throw new Error(`Price ${externalId} not found`);
  return id;
}

/** Throws unless the request carries a valid signature for this environment. */
export async function verifyWebhook(req: Request, env: PaddleEnv) {
  const signature = req.headers.get("paddle-signature");
  const body = await req.text();
  if (!signature || !body) throw new Error("Missing signature or body");
  const secret = getEnv(env === "sandbox" ? "PAYMENTS_SANDBOX_WEBHOOK_SECRET" : "PAYMENTS_LIVE_WEBHOOK_SECRET");
  return await getPaddleClient(env).webhooks.unmarshal(body, secret, signature);
}

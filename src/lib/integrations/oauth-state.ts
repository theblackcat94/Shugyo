import crypto from "crypto";
import { cookies } from "next/headers";
import { ActivityProviderId } from "./types";

const cookieName = "integration_oauth_state";

export async function createOAuthState(userId: string, provider: ActivityProviderId) {
  const nonce = crypto.randomBytes(24).toString("base64url");
  const issuedAt = Date.now();
  const payload = `${userId}:${provider}:${issuedAt}:${nonce}`;
  const signature = crypto.createHmac("sha256", process.env.AUTH_SECRET ?? "dev").update(payload).digest("base64url");
  const state = `${payload}:${signature}`;
  const cookieStore = await cookies();

  cookieStore.set(cookieName, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 10 * 60,
    path: "/",
  });

  return state;
}

export async function verifyOAuthState(state: string, provider: ActivityProviderId, userId: string) {
  const cookieStore = await cookies();
  const stored = cookieStore.get(cookieName)?.value;

  if (!stored || stored !== state) {
    return false;
  }

  const parts = state.split(":");
  const [stateUserId, stateProvider, issuedAt, nonce, signature] = parts;

  if (!stateUserId || !stateProvider || !issuedAt || !nonce || !signature) {
    return false;
  }

  if (stateUserId !== userId || stateProvider !== provider || Date.now() - Number(issuedAt) > 10 * 60 * 1000) {
    return false;
  }

  const payload = `${stateUserId}:${stateProvider}:${issuedAt}:${nonce}`;
  const expected = crypto.createHmac("sha256", process.env.AUTH_SECRET ?? "dev").update(payload).digest("base64url");
  const valid = crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));

  if (valid) {
    cookieStore.delete(cookieName);
  }

  return valid;
}

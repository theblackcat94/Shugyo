import { decryptToken, encryptToken } from "@/lib/integrations/crypto";

export function encryptOpenAiKey(value: string) {
  return encryptToken(value.trim());
}

export function decryptOpenAiKey(value: string) {
  return decryptToken(value);
}

export function resolveOpenAiKey(userKey?: string | null, requestKey?: string | null) {
  const trimmedRequest = requestKey?.trim();
  if (trimmedRequest) {
    return trimmedRequest;
  }

  if (userKey) {
    try {
      return decryptOpenAiKey(userKey);
    } catch {
      return undefined;
    }
  }

  return process.env.OPENAI_API_KEY || undefined;
}

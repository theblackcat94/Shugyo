import crypto from "crypto";

const algorithm = "aes-256-gcm";

function keyMaterial() {
  const secret = process.env.TOKEN_ENCRYPTION_KEY || process.env.AUTH_SECRET;

  if (!secret) {
    throw new Error("TOKEN_ENCRYPTION_KEY or AUTH_SECRET is required to encrypt integration tokens.");
  }

  return crypto.createHash("sha256").update(secret).digest();
}

export function encryptToken(value: string) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(algorithm, keyMaterial(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [iv, authTag, encrypted].map((part) => part.toString("base64url")).join(".");
}

export function decryptToken(value: string) {
  const [iv, authTag, encrypted] = value.split(".").map((part) => Buffer.from(part, "base64url"));

  if (!iv || !authTag || !encrypted) {
    throw new Error("Encrypted token is malformed.");
  }

  const decipher = crypto.createDecipheriv(algorithm, keyMaterial(), iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

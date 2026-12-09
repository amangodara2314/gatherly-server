import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";
import "dotenv/config";
const secretKey = process.env.ENCRYPTION_SECRET_KEY || "";

if (!secretKey) {
  throw new Error("ENCRYPTION_SECRET_KEY is missing.");
}

const key = Buffer.from(secretKey, "base64");

if (key.length !== 32) {
  throw new Error("Invalid AES-256 key");
}

export function encrypt(text) {
  const iv = randomBytes(12);

  const cipher = createCipheriv("aes-256-gcm", key, iv);

  const encrypted = Buffer.concat([
    cipher.update(text, "utf-8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return {
    iv: iv.toString("base64"),
    cipherText: encrypted.toString("base64"),
    authTag: authTag.toString("base64"),
  };
}

export function decrypt(encryptedData) {
  const iv = Buffer.from(encryptedData.iv, "base64");

  const authTag = Buffer.from(encryptedData.authTag, "base64");

  const ciphertext = Buffer.from(encryptedData.cipherText, "base64");

  const decipher = createDecipheriv("aes-256-gcm", key, iv);

  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString("utf-8");
}

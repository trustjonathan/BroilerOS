import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export interface EncryptedCredential {
  ciphertext: Uint8Array;
  keyId: string;
}

export function encryptCredential(
  plaintext: string,
  keyHex: string,
  keyId = "session-credential-v1",
): EncryptedCredential {
  if (!/^[0-9a-fA-F]{64}$/.test(keyHex)) {
    throw new Error("Credential encryption key is unavailable.");
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(keyHex, "hex"), iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return {
    ciphertext: Buffer.concat([iv, tag, ciphertext]),
    keyId,
  };
}

export function decryptCredential(
  ciphertext: Uint8Array,
  keyHex: string,
): string {
  if (!/^[0-9a-fA-F]{64}$/.test(keyHex)) {
    throw new Error("Credential encryption key is unavailable.");
  }
  const bytes = Buffer.from(ciphertext);
  if (bytes.length < 29) {
    throw new Error("Credential ciphertext is invalid.");
  }
  const iv = bytes.subarray(0, 12);
  const tag = bytes.subarray(12, 28);
  const encrypted = bytes.subarray(28);
  const decipher = createDecipheriv(
    "aes-256-gcm",
    Buffer.from(keyHex, "hex"),
    iv,
  );
  decipher.setAuthTag(tag);
  return Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]).toString("utf8");
}

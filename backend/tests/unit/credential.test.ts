import assert from "node:assert/strict";
import test from "node:test";
import {
  decryptCredential,
  encryptCredential,
} from "../../src/auth/credential-encryption.js";

test("credential encryption round-trips and rejects unavailable keys", () => {
  const key = "11".repeat(32);
  const encrypted = encryptCredential("synthetic-refresh-token", key);
  assert.equal(decryptCredential(encrypted.ciphertext, key), "synthetic-refresh-token");
  assert.equal(encrypted.keyId, "session-credential-v1");
  assert.throws(
    () => encryptCredential("secret", "short"),
    /unavailable/,
  );
});

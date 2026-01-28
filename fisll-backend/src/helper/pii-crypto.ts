import crypto, { BinaryLike, CipherKey } from "crypto";

let PII_KEY: Buffer | null = null;
const ALGO = "aes-256-cbc";
const IV_LENGTH = 16;

export function initPIIKey(keyHex: string) {
  if (PII_KEY) {
    PII_KEY = PII_KEY;
  }

  const key = Buffer.from(keyHex, "hex");
  if (key.length !== 32) {
    throw new Error("PII_SECRET_KEY must be 32 bytes (64 hex chars)");
  }

  PII_KEY = key;
}

export function encryptPII(value: string | null): string | null {
  if (!value) return value;

  // Deterministic IV based on value - same input = same output
  const iv = crypto
    .createHmac("sha256", PII_KEY as CipherKey)
    .update(value.toLowerCase().trim())
    .digest()
    .slice(0, IV_LENGTH);

  const cipher = crypto.createCipheriv(ALGO, PII_KEY as CipherKey, iv as BinaryLike);

  const encrypted = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final()
  ] as Uint8Array[]);


  return `${iv.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptPII(value: string): string {
  if (!value) return value;

  const [ivHex, encryptedHex] = value.split(":");
  if (!ivHex || !encryptedHex) return value;

  const decipher = crypto.createDecipheriv(
    ALGO,
    PII_KEY as CipherKey,
    Buffer.from(ivHex, "hex") as BinaryLike
  );

  const data = Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, "hex") as Uint8Array),
    decipher.final()
  ] as Uint8Array[]).toString("utf8");


  return data;
}


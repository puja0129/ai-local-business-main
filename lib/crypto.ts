import crypto from "crypto";

// Use environment variable or derive from AUTH_SECRET
const ENCRYPTION_SECRET =
  process.env.TOKEN_ENCRYPTION_KEY ||
  process.env.AUTH_SECRET ||
  "ai-local-business-default-32-byte-secret-key-123456";

// Derive 32-byte key using SHA-256
const ALGORITHM = "aes-256-gcm";
const KEY = crypto.createHash("sha256").update(ENCRYPTION_SECRET).digest();

/**
 * Encrypt a plaintext token (access or refresh token) using AES-256-GCM.
 * Output format: iv:authTag:encryptedHex
 */
export function encryptToken(plainText: string): string {
  if (!plainText) return "";
  try {
    const iv = crypto.randomBytes(12); // 96-bit IV recommended for GCM
    const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
    let encrypted = cipher.update(plainText, "utf8", "hex");
    encrypted += cipher.final("hex");
    const authTag = cipher.getAuthTag().toString("hex");

    return `${iv.toString("hex")}:${authTag}:${encrypted}`;
  } catch (error) {
    console.error("[crypto] Encryption error:", error);
    throw new Error("Failed to encrypt token.");
  }
}

/**
 * Decrypt a cipher text token using AES-256-GCM.
 */
export function decryptToken(cipherPayload: string): string {
  if (!cipherPayload) return "";
  // Check if it's in format iv:authTag:encryptedHex
  const parts = cipherPayload.split(":");
  if (parts.length !== 3) {
    // If not encrypted, return as is (for backwards compatibility)
    return cipherPayload;
  }

  try {
    const [ivHex, authTagHex, encryptedHex] = parts;
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");
    const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedHex, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch (error) {
    console.error("[crypto] Decryption error:", error);
    // Return empty string on failure instead of throwing unhandled error
    return "";
  }
}

import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "crypto";

const SCRYPT_KEY_LENGTH = 64;

function scryptAsync(
  password: string,
  salt: string,
  keyLength: number
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, { N: 16384, r: 8, p: 1 }, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
}

/**
 * Hash a plaintext password using Node's memory-hard scrypt KDF
 * with a unique 16-byte cryptographic random salt per user.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = await scryptAsync(password, salt, SCRYPT_KEY_LENGTH);
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

/**
 * Verify a plaintext password against a stored `scrypt:<salt>:<hash>` string
 * using constant-time comparison to prevent timing side-channels.
 */
export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }

  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) {
    return false;
  }

  let expectedBuffer: Buffer;
  try {
    expectedBuffer = Buffer.from(hashHex, "hex");
  } catch {
    return false;
  }

  if (expectedBuffer.length !== SCRYPT_KEY_LENGTH) {
    return false;
  }

  const actualBuffer = await scryptAsync(password, salt, SCRYPT_KEY_LENGTH);
  if (actualBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(actualBuffer, expectedBuffer);
}

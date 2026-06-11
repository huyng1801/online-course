import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';

/**
 * Password hashing helpers using bcrypt.
 */
export async function hashPassword(plain: string, rounds = 12): Promise<string> {
  return bcrypt.hash(plain, rounds);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/**
 * SHA-256 hex hash. Used for both refresh-token storage and certificate hashing.
 */
export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/**
 * Generates a random hex token suitable for refresh tokens or codes.
 */
export function generateRandomToken(byteLength = 48): string {
  return randomBytes(byteLength).toString('hex');
}

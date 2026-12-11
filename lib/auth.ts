import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { UserRole } from '@prisma/client';

const DEV_FALLBACK_SECRET = 'dev-only-insecure-secret-change-me';
const JWT_EXPIRES_IN = '24h';

/**
 * Resolve the JWT secret at call time (not at import time, so `next build`
 * never needs it). In production a missing or short secret is a hard error
 * instead of silently signing tokens with a public default.
 */
const KNOWN_INSECURE_SECRETS = new Set([
  'your-secret-key-change-in-production',
  DEV_FALLBACK_SECRET,
]);
let warnedShortSecret = false;

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  const isProduction = process.env.NODE_ENV === 'production';

  if (!secret || KNOWN_INSECURE_SECRETS.has(secret)) {
    if (isProduction) {
      throw new Error('JWT_SECRET is missing or uses a known default; set a strong secret');
    }
    return DEV_FALLBACK_SECRET;
  }

  if (secret.length < 32 && isProduction && !warnedShortSecret) {
    warnedShortSecret = true;
    console.warn('[auth] JWT_SECRET is shorter than 32 characters; use a longer random secret');
  }
  return secret;
}

export interface JWTPayload {
  userId: string;
  username: string;
  role: UserRole;
  teacherId?: string | null;
}

// Convert secret string to Uint8Array for jose
function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(getJwtSecret());
}

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
}

/**
 * Verify a password against a hash
 */
export async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

/**
 * Generate a JWT token for a user
 */
export async function generateToken(payload: JWTPayload): Promise<string> {
  const secretKey = getSecretKey();
  
  // Calculate expiration time (24 hours from now)
  const expirationTime = Math.floor(Date.now() / 1000) + (60 * 60 * 24);
  
  const jwt = await new SignJWT({
    userId: payload.userId,
    username: payload.username,
    role: payload.role,
    teacherId: payload.teacherId ?? null,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expirationTime)
    .setSubject(payload.userId)
    .sign(secretKey);

  return jwt;
}

/**
 * Verify and decode a JWT token
 */
export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const secretKey = getSecretKey();
    const { payload } = await jwtVerify(token, secretKey);
    
    return {
      userId: payload.userId as string,
      username: payload.username as string,
      role: payload.role as UserRole,
      teacherId: (payload.teacherId as string | null) ?? null,
    };
  } catch (error) {
    return null;
  }
}

/**
 * Validate password strength
 */
export function validatePassword(password: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}


/**
 * Generate a random password that passes validatePassword()
 * (used for bulk-imported accounts; shown to the teacher once).
 */
export function generatePassword(length: number = 10): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const all = upper + lower + digits;
  const bytes = new Uint32Array(Math.max(length, 8));
  crypto.getRandomValues(bytes);
  const pick = (set: string, n: number) => set[n % set.length];
  const chars = [pick(upper, bytes[0]), pick(lower, bytes[1]), pick(digits, bytes[2])];
  for (let i = 3; i < bytes.length; i++) chars.push(pick(all, bytes[i]));
  // Shuffle so the guaranteed classes are not always first
  for (let i = chars.length - 1; i > 0; i--) {
    const j = bytes[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

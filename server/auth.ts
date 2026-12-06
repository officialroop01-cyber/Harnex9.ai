import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { jwtVerify, SignJWT } from 'jose';
import { getUserBootstrap, isValidEmailFormat } from './store.ts';

const SECRET_KEY = new TextEncoder().encode(
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex')
);

const ISSUER = 'harnex9-ai';
const AUDIENCE = 'harnex9-client';

export interface AuthenticatedUser {
  uid: string;
  email: string;
  name: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export async function issueProfileSessionToken(user: AuthenticatedUser): Promise<string> {
  return new SignJWT({
    email: user.email,
    name: user.name,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.uid)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(SECRET_KEY);
}

export async function verifySessionToken(token: string): Promise<AuthenticatedUser> {
  const trimmed = token.trim();
  if (!trimmed || trimmed.length > 8192) {
    throw new Error('Invalid session token format.');
  }

  const { payload } = await jwtVerify(trimmed, SECRET_KEY, {
    issuer: ISSUER,
    audience: AUDIENCE,
  });

  const uid = typeof payload.sub === 'string' ? payload.sub.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';

  if (!uid || !isValidEmailFormat(email) || name.length < 2) {
    throw new Error('Please fill in your Profile Name and Email to continue.');
  }

  return { uid, email, name };
}

export async function verifySessionAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Profile access required. Please enter your Profile Name and Email.',
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 8192) {
    res.status(401).json({ error: 'Invalid session token format.' });
    return;
  }

  try {
    req.user = await verifySessionToken(token);
    next();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Session expired. Please re-enter your profile.';
    res.status(401).json({ error: msg });
  }
}

export function requireCompletedProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const uid = req.user?.uid;
  const name = req.user?.name?.trim() || '';
  const email = req.user?.email?.trim() || '';

  if (!uid || name.length < 2 || !isValidEmailFormat(email)) {
    res.status(403).json({
      error: 'Please fill in your Profile Name and Email before using Harnex9 AI features.',
      code: 'PROFILE_INCOMPLETE',
    });
    return;
  }

  const stored = getUserBootstrap(uid);
  if (!stored || !stored.account.profileCompleted || stored.account.displayName.trim().length < 2) {
    res.status(403).json({
      error: 'Please complete your profile before using Harnex9 AI features.',
      code: 'PROFILE_INCOMPLETE',
    });
    return;
  }

  next();
}

import fs from 'fs';
import path from 'path';
import type { NextFunction, Request, Response } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';

interface FirebaseConfigFile {
  projectId: string;
}

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig: FirebaseConfigFile = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const PROJECT_ID = firebaseConfig.projectId;

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

export interface AuthenticatedUser {
  uid: string;
  email: string;
  name?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export async function verifyFirebaseIdToken(token: string): Promise<AuthenticatedUser> {
  const trimmed = token.trim();
  if (!trimmed || trimmed.length > 8192) {
    throw new Error('Invalid authentication token format.');
  }

  const { payload } = await jwtVerify(trimmed, FIREBASE_JWKS, {
    issuer: `https://securetoken.google.com/${PROJECT_ID}`,
    audience: PROJECT_ID,
  });

  const uid = payload.sub;
  const email = typeof payload.email === 'string' ? payload.email : '';
  const emailVerified = payload.email_verified === true;

  if (!uid || !emailVerified) {
    throw new Error('Verified Google account required.');
  }

  return {
    uid,
    email,
    name: typeof payload.name === 'string' ? payload.name : undefined,
  };
}

export async function verifyFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 8192) {
    res.status(401).json({ error: 'Invalid authentication token format.' });
    return;
  }

  try {
    req.user = await verifyFirebaseIdToken(token);
    next();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Session expired or invalid.';
    const status = msg.includes('Verified Google account') ? 403 : 401;
    res.status(status).json({ error: msg });
  }
}

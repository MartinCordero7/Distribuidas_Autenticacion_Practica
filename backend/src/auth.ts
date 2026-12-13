import type { RequestHandler } from 'express';
import type { Auth, DecodedIdToken } from 'firebase-admin/auth';
import { forbidden, unauthenticated } from './errors.js';

export type Role = 'USER' | 'ADMIN';
export const roleFor = (claim: unknown): Role => claim === true ? 'ADMIN' : 'USER';

export type Identity = {
  uid: string;
  email: string | null;
  name: string | null;
  emailVerified: boolean;
  provider: string;
  role: Role;
};

const rejectedTokens = new Set([
  'auth/argument-error', 'auth/invalid-argument', 'auth/invalid-id-token', 'auth/id-token-expired',
  'auth/id-token-revoked', 'auth/user-disabled', 'auth/user-not-found', 'auth/tenant-id-mismatch',
]);

function identityFrom(token: DecodedIdToken): Identity {
  return {
    uid: token.uid,
    email: token.email ?? null,
    name: typeof token.name === 'string' ? token.name : null,
    emailVerified: token.email_verified === true,
    provider: token.firebase.sign_in_provider,
    role: roleFor(token.admin),
  };
}

export function authenticate(auth: Pick<Auth, 'verifyIdToken'>): RequestHandler {
  return async (req, res, next) => {
    const match = /^Bearer ([^\s,]+)$/i.exec(req.get('Authorization') ?? '');
    if (!match) throw unauthenticated();

    try {
      res.locals.identity = identityFrom(await auth.verifyIdToken(match[1], true));
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code && rejectedTokens.has(code)) throw unauthenticated();
      throw error;
    }
    next();
  };
}

export function requireAdmin(auth: Pick<Auth, 'getUser'>): RequestHandler {
  return async (_req, res, next) => {
    const identity: Identity = res.locals.identity;
    if (identity.role !== 'ADMIN') throw forbidden();
    const account = await auth.getUser(identity.uid);
    if (account.disabled || roleFor(account.customClaims?.admin) !== 'ADMIN') throw forbidden();
    next();
  };
}

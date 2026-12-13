import type { Auth } from 'firebase-admin/auth';

type AdminAction = 'grant' | 'revoke';
type RoleAdmin = Pick<Auth, 'getUser' | 'getUserByEmail' | 'setCustomUserClaims' | 'revokeRefreshTokens'>;

export async function changeAdminRole(auth: RoleAdmin, action: AdminAction, identifier: string) {
  let account;
  if (identifier.startsWith('email:')) account = await auth.getUserByEmail(identifier.slice(6));
  else if (identifier.startsWith('uid:')) account = await auth.getUser(identifier.slice(4));
  else throw new Error('Identificador inválido.');

  const claims = { ...account.customClaims };
  if (action === 'grant') claims.admin = true;
  else delete claims.admin;
  await auth.setCustomUserClaims(account.uid, claims);
  if (action === 'revoke') await auth.revokeRefreshTokens(account.uid);
}

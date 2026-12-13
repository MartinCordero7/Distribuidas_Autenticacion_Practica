const authMessages: Record<string, string> = {
  'auth/invalid-credential': 'El correo o la contraseña no son correctos.',
  'auth/wrong-password': 'El correo o la contraseña no son correctos.',
  'auth/user-not-found': 'El correo o la contraseña no son correctos.',
  'auth/email-already-in-use': 'Ya existe una cuenta para ese correo.',
  'auth/invalid-email': 'Escribe un correo electrónico válido.',
  'auth/weak-password': 'La contraseña no cumple la política de seguridad.',
  'auth/password-does-not-meet-requirements': 'La contraseña no cumple la política de seguridad.',
  'auth/popup-closed-by-user': 'Se cerró la ventana de Google antes de completar el acceso.',
  'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permite ventanas emergentes y vuelve a intentar.',
  'auth/cancelled-popup-request': 'Se canceló la ventana de acceso de Google.',
  'auth/account-exists-with-different-credential': 'Este correo ya está asociado a otro método de acceso.',
  'auth/network-request-failed': 'No se pudo conectar con Firebase. Revisa la conexión.',
  'auth/too-many-requests': 'Hay demasiados intentos. Espera un momento e inténtalo de nuevo.',
  'auth/user-disabled': 'La cuenta está deshabilitada.',
  'auth/unauthorized-domain': 'Este dominio no está autorizado para iniciar sesión en Firebase.',
  'auth/operation-not-allowed': 'El proveedor de acceso aún no está habilitado en Firebase.',
  'auth/web-storage-unsupported': 'Este navegador tiene deshabilitado el almacenamiento de sesión.',
};

export function authMessage(error: unknown) {
  const code = (error as { code?: string } | null)?.code;
  return code && Object.hasOwn(authMessages, code) ? authMessages[code] : 'No se pudo completar la operación de autenticación.';
}

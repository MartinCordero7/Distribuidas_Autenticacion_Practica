import { describe, expect, it } from 'vitest';
import { authMessage } from '../src/messages';

describe('mensajes de autenticación', () => {
  it('agrupa credenciales inválidas en un mensaje comprensible', () => {
    const message = 'El correo o la contraseña no son correctos.';
    for (const code of ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found']) {
      expect(authMessage({ code })).toBe(message);
    }
  });

  it('evita mostrar mensajes originales del proveedor', () => {
    expect(authMessage({ code: '__proto__', message: 'mensaje privado' }))
      .toBe('No se pudo completar la operación de autenticación.');
  });
});

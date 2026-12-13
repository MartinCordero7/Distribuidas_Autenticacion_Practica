import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';

let server: Server;
let base: string;

beforeAll(async () => {
  const auth = {
    verifyIdToken: vi.fn().mockRejectedValue({ code: 'auth/argument-error' }),
    getUser: vi.fn(),
    listUsers: vi.fn(),
  };
  const db = { query: vi.fn().mockResolvedValue({ rows: [] }) };
  const app = createApp({ auth, db, origin: 'http://localhost:8080' });
  server = await new Promise<Server>((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));

describe('API HTTP', () => {
  it('ofrece salud pública y encabezados de seguridad', async () => {
    const response = await fetch(`${base}/api/health`);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await response.json()).toEqual({ data: { status: 'ok' } });
  });

  it('rechaza el acceso privado sin un token válido', async () => {
    for (const headers of [undefined, { Authorization: 'Bearer token-invalido' }]) {
      const response = await fetch(`${base}/api/tasks`, { headers });
      expect(response.status).toBe(401);
      expect(response.headers.get('WWW-Authenticate')).toBe('Bearer');
      expect(await response.json()).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
    }
  });

  it('rechaza un origen no permitido', async () => {
    const response = await fetch(`${base}/api/tasks`, { headers: { Origin: 'https://example.test' } });
    expect(response.status).toBe(403);
    expect(response.headers.has('Access-Control-Allow-Origin')).toBe(false);
    expect(await response.json()).toMatchObject({ error: { code: 'ORIGIN_FORBIDDEN' } });
  });
});

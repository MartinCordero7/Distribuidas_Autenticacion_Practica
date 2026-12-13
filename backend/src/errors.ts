import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

export const unauthenticated = () => new HttpError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar.');
export const forbidden = () => new HttpError(403, 'FORBIDDEN', 'Esta operación requiere el rol ADMIN.');
export const missing = () => new HttpError(404, 'NOT_FOUND', 'No se encontró el recurso.');

export const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'INVALID_INPUT',
        message: 'Revisa los campos enviados.',
        fields: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
      },
    });
    return;
  }
  if (error instanceof HttpError) {
    if (error.status === 401) res.set('WWW-Authenticate', 'Bearer');
    res.status(error.status).json({ error: { code: error.code, message: error.message } });
    return;
  }
  if (error?.type === 'entity.parse.failed' || error?.type === 'entity.too.large') {
    res.status(400).json({ error: { code: 'INVALID_BODY', message: 'El cuerpo JSON es inválido o supera el límite.' } });
    return;
  }
  console.error('Error interno atendiendo una solicitud.');
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'No se pudo completar la operación.' } });
};

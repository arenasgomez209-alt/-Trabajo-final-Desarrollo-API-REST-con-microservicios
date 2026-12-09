import jwt from 'jsonwebtoken';
import { AppError } from '../errors/AppError.js';

/**
 * Middleware de autenticación JWT (HS256) por encabezado Authorization: Bearer <token>.
 * Verifica el token localmente con JWT_SECRET y adjunta req.usuario.
 */
export function authMiddleware(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(AppError.unauthorized('Token de autorización requerido'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(AppError.unauthorized('Token de autorización vacío'));
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return next(new AppError('Configuración JWT_SECRET ausente en el servidor', 500));
    }

    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    req.usuario = {
      id: payload.sub ?? payload.id,
      correo: payload.correo
    };
    return next();
  } catch (err) {
    if (err?.name === 'TokenExpiredError') {
      return next(AppError.unauthorized('La sesión ha expirado'));
    }
    return next(AppError.unauthorized('Token inválido'));
  }
}

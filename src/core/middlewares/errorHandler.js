import { AppError } from '../errors/AppError.js';
import { logger } from '../utils/logger.js';

/**
 * Traduce errores de PostgreSQL a AppError controlado sin filtrar detalles internos.
 * @param {any} err
 * @param {string} metodoHttp
 * @returns {AppError|null}
 */
function traducirErrorPostgres(err, metodoHttp) {
  if (!err || !err.code) return null;

  if (err.code === '23505') {
    return AppError.conflict('Ya existe un registro con esos datos');
  }
  if (err.code === '23503') {
    if (metodoHttp === 'DELETE') {
      return AppError.conflict('No se puede eliminar porque tiene registros asociados');
    }
    return AppError.badRequest('Referencia a un registro relacionado que no existe');
  }
  if (err.code === '23514' || err.code === '22P02' || err.code === '23502') {
    return AppError.badRequest('Los datos enviados no cumplen las restricciones permitidas');
  }
  return null;
}

/**
 * Manejador centralizado de errores de Express.
 * Garantiza formato uniforme { error, detalles } sin exponer trazas ni SQL.
 */
export function errorHandler(err, req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'El cuerpo de la petición no es un JSON válido',
      detalles: []
    });
  }

  const errorPg = traducirErrorPostgres(err, req.method);
  if (errorPg) {
    return res.status(errorPg.statusCode).json({
      error: errorPg.message,
      detalles: errorPg.detalles
    });
  }

  if (err instanceof AppError || err?.isOperational) {
    return res.status(err.statusCode || 500).json({
      error: err.message,
      detalles: err.detalles || []
    });
  }

  logger.error('Error interno no controlado', {
    ruta: req.originalUrl,
    metodo: req.method,
    mensaje: err?.message,
    codigo: err?.code,
    stack: err?.stack
  });

  return res.status(500).json({
    error: 'Error interno del servidor',
    detalles: []
  });
}

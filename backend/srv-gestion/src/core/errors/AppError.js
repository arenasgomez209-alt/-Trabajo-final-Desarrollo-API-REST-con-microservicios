/**
 * Error operacional controlado para traducir fallos de negocio o validación a respuestas HTTP uniformes.
 */
export class AppError extends Error {
  /**
   * @param {string} message Mensaje legible para el cliente
   * @param {number} [statusCode=500] Código HTTP asociado
   * @param {Array<string|object>} [detalles=[]] Lista de detalles (por ejemplo, campos inválidos)
   */
  constructor(message, statusCode = 500, detalles = []) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.detalles = Array.isArray(detalles) ? detalles : [detalles];
    this.isOperational = true;
  }

  static badRequest(message = 'Datos inválidos', detalles = []) {
    return new AppError(message, 400, detalles);
  }

  static unauthorized(message = 'No autorizado', detalles = []) {
    return new AppError(message, 401, detalles);
  }

  static forbidden(message = 'Acceso denegado', detalles = []) {
    return new AppError(message, 403, detalles);
  }

  static notFound(message = 'Registro no encontrado', detalles = []) {
    return new AppError(message, 404, detalles);
  }

  static conflict(message = 'Conflicto con un registro existente o relacionado', detalles = []) {
    return new AppError(message, 409, detalles);
  }

  static badGateway(message = 'Error al comunicarse con un servicio externo', detalles = []) {
    return new AppError(message, 502, detalles);
  }

  static serviceUnavailable(message = 'El servicio dependiente no responde', detalles = []) {
    return new AppError(message, 503, detalles);
  }
}

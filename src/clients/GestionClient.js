import { AppError } from '../core/errors/AppError.js';

/**
 * Cliente HTTP/HTTPS para consultar los datos consolidados de srv-gestion reenviando el JWT.
 * No tiene conexión a base de datos.
 */
export class GestionClient {
  #baseUrl;
  #timeoutMs;

  constructor(
    baseUrl = process.env.GESTION_SERVICE_URL,
    timeoutMs = Number(process.env.GESTION_TIMEOUT_MS || 75000)
  ) {
    if (!baseUrl) {
      throw new AppError('GESTION_SERVICE_URL no está configurada en el servidor de reportes', 500);
    }
    this.#baseUrl = baseUrl.replace(/\/+$/, '');
    this.#timeoutMs = timeoutMs;
  }

  /**
   * Consulta GET /api/usuarios/completo en srv-gestion reenviando el token Authorization.
   * @param {string} authorizationHeader
   * @returns {Promise<Array<object>>}
   */
  async obtenerPersonasCompletas(authorizationHeader) {
    const url = `${this.#baseUrl}/api/usuarios/completo`;

    let respuesta;
    try {
      respuesta = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: authorizationHeader,
          Accept: 'application/json'
        },
        signal: AbortSignal.timeout(this.#timeoutMs)
      });
    } catch (err) {
      if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
        throw AppError.serviceUnavailable(
          'El servicio de gestión de personal tardó demasiado en responder (posible reactivación en Render). Intenta de nuevo en unos segundos.'
        );
      }
      throw AppError.serviceUnavailable(
        'No fue posible conectarse con el servicio de gestión de personal'
      );
    }

    if (respuesta.status === 401 || respuesta.status === 403) {
      throw AppError.unauthorized('Token rechazado por el servicio de gestión de personal');
    }

    if (!respuesta.ok) {
      throw AppError.badGateway(
        `El servicio de gestión de personal respondió con estado ${respuesta.status}`
      );
    }

    try {
      const datos = await respuesta.json();
      if (!Array.isArray(datos)) {
        throw new Error('Formato inesperado');
      }
      return datos;
    } catch {
      throw AppError.badGateway(
        'El servicio de gestión de personal devolvió una respuesta inválida'
      );
    }
  }
}

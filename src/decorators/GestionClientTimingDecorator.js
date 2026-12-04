import { logger } from '../core/utils/logger.js';

/**
 * Decorador para el cliente de gestión (patrón Decorator).
 * Añade medición de tiempos de respuesta y un reintento ante fallos transitorios de red (503).
 */
export class GestionClientTimingDecorator {
  #cliente;
  #maxReintentos;

  constructor(cliente, maxReintentos = 1) {
    this.#cliente = cliente;
    this.#maxReintentos = maxReintentos;
  }

  async obtenerPersonasCompletas(authorizationHeader) {
    let intento = 0;
    let ultimoError = null;

    while (intento <= this.#maxReintentos) {
      intento += 1;
      const inicio = Date.now();
      try {
        const datos = await this.#cliente.obtenerPersonasCompletas(authorizationHeader);
        const duracionMs = Date.now() - inicio;
        logger.info('Consulta a srv-gestion completada', {
          intento,
          duracionMs,
          totalPersonas: datos.length
        });
        return datos;
      } catch (err) {
        ultimoError = err;
        const duracionMs = Date.now() - inicio;
        logger.warn('Fallo consultando srv-gestion', {
          intento,
          duracionMs,
          statusCode: err?.statusCode,
          mensaje: err?.message
        });

        // Solo reintenta si fue caída temporal de red (503) y aún quedan intentos
        if (err?.statusCode !== 503 || intento > this.#maxReintentos) {
          throw err;
        }
        await new Promise((r) => setTimeout(r, 1500));
      }
    }

    throw ultimoError;
  }
}

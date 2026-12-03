/**
 * Logger centralizado (patrón Singleton) para registrar eventos en el servidor sin exponer secretos.
 */
class Logger {
  #servicio;

  constructor(servicio = process.env.SERVICE_NAME || 'microservicio') {
    this.#servicio = servicio;
  }

  #formatear(nivel, mensaje, meta) {
    const entrada = {
      timestamp: new Date().toISOString(),
      nivel,
      servicio: this.#servicio,
      mensaje
    };
    if (meta !== undefined) {
      entrada.meta = meta;
    }
    return JSON.stringify(entrada);
  }

  info(mensaje, meta) {
    console.log(this.#formatear('INFO', mensaje, meta));
  }

  warn(mensaje, meta) {
    console.warn(this.#formatear('WARN', mensaje, meta));
  }

  error(mensaje, meta) {
    console.error(this.#formatear('ERROR', mensaje, meta));
  }
}

export const logger = new Logger('srv-autenticacion');

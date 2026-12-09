/**
 * Bus de eventos propio (patrón Observer).
 * Permite desacoplar acciones como el registro o reenvío del envío real de correo por EmailJS.
 */
export class AuthEventBus {
  #suscriptores = new Map();

  /**
   * Registra un observador para un tipo de evento.
   * @param {string} evento
   * @param {(payload: any) => Promise<any>} observador
   */
  subscribe(evento, observador) {
    if (!this.#suscriptores.has(evento)) {
      this.#suscriptores.set(evento, []);
    }
    this.#suscriptores.get(evento).push(observador);
  }

  /**
   * Publica un evento y espera de forma segura las respuestas de todos los observadores.
   * Un error en un observador no detiene el servicio.
   * @param {string} evento
   * @param {any} payload
   * @returns {Promise<Array<{ ok: boolean, resultado?: any, error?: string }>>}
   */
  async publish(evento, payload) {
    const lista = this.#suscriptores.get(evento) || [];
    const resultados = [];

    for (const observador of lista) {
      try {
        const resultado = await observador(payload);
        resultados.push({ ok: true, resultado });
      } catch (err) {
        resultados.push({ ok: false, error: err?.message || 'Error en observador' });
      }
    }

    return resultados;
  }
}

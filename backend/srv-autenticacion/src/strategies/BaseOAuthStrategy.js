import { AppError } from '../core/errors/AppError.js';
import { logger } from '../core/utils/logger.js';
import { generarTokenHex, hashearToken } from '../utils/cryptoUtils.js';

/**
 * Plantilla común del flujo OAuth 2.0 Authorization Code (patrón Strategy).
 * Gestiona `state` en base de datos, vinculación única por correo y código de un solo uso (máx 5 min).
 */
export class BaseOAuthStrategy {
  #authRepository;
  #proveedor;

  constructor(authRepository, proveedor) {
    this.#authRepository = authRepository;
    this.#proveedor = proveedor;
  }

  get proveedor() {
    return this.#proveedor;
  }

  obtenerConfiguracion() {
    throw new Error('Debe implementar obtenerConfiguracion() en la estrategia OAuth');
  }

  async intercambiarCodigoPorPerfil(_code) {
    throw new Error('Debe implementar intercambiarCodigoPorPerfil() en la estrategia OAuth');
  }

  /**
   * Crea un `state` aleatorio en base de datos y retorna la URL de autorización del proveedor.
   */
  async iniciarAutorizacion() {
    const config = this.obtenerConfiguracion();
    const state = generarTokenHex(24);
    const expiraEn = new Date(Date.now() + 10 * 60 * 1000);

    await this.#authRepository.guardarOAuthState(state, this.#proveedor, expiraEn);

    const url = new URL(config.authUrl);
    url.searchParams.set('client_id', config.clientId);
    url.searchParams.set('redirect_uri', config.callbackUrl);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', config.scope);
    url.searchParams.set('state', state);

    if (config.extraParams) {
      for (const [k, v] of Object.entries(config.extraParams)) {
        url.searchParams.set(k, v);
      }
    }

    return url.toString();
  }

  /**
   * Procesa el callback OAuth, valida `state`, vincula cuenta por correo y emite código temporal (máx 5 min).
   * @param {{ code?: string, state?: string, error?: string, error_description?: string }} query
   */
  async autenticar(query) {
    if (query?.error) {
      throw AppError.badRequest(
        `Autenticación con ${this.#proveedor} cancelada o denegada por el usuario`
      );
    }

    const { code, state } = query || {};
    if (!code || !state) {
      throw AppError.badRequest(
        `Faltan parámetros requeridos (code o state) en el callback de ${this.#proveedor}`
      );
    }

    const stateValido = await this.#authRepository.consumirOAuthState(state, this.#proveedor);
    if (!stateValido) {
      throw AppError.badRequest('El parámetro state es inválido, ya fue usado o expiró');
    }

    let perfil;
    try {
      perfil = await this.intercambiarCodigoPorPerfil(code);
    } catch (err) {
      if (err instanceof AppError) throw err;
      logger.error(`Error comunicándose con OAuth ${this.#proveedor}`, { mensaje: err?.message });
      throw AppError.badGateway(`No se pudo completar la autenticación con ${this.#proveedor}`);
    }

    if (!perfil.proveedorUid) {
      throw AppError.badGateway(`El proveedor ${this.#proveedor} no devolvió un identificador de usuario`);
    }

    if (!perfil.correo) {
      throw AppError.badRequest(
        `El proveedor ${this.#proveedor} no entregó un correo electrónico asociado a tu cuenta`
      );
    }

    const cuenta = await this.#resolverOVincularCuenta(perfil);

    // Código de un solo uso con vigencia máxima de 5 minutos; el JWT nunca viaja en la URL
    const codigoPlano = generarTokenHex(32);
    const expiraEn = new Date(Date.now() + 5 * 60 * 1000);
    await this.#authRepository.crearCodigoOAuth(cuenta.id, hashearToken(codigoPlano), expiraEn);

    return { cuenta, codigoOAuth: codigoPlano };
  }

  async #resolverOVincularCuenta(perfil) {
    const identidadExistente = await this.#authRepository.buscarIdentidad(
      perfil.proveedor,
      perfil.proveedorUid
    );

    if (identidadExistente) {
      const cuenta = await this.#authRepository.buscarCuentaPorId(identidadExistente.cuenta_id);
      if (cuenta && !cuenta.verificada) {
        return this.#authRepository.anularPasswordYVerificar(cuenta.id);
      }
      return cuenta;
    }

    let cuenta = await this.#authRepository.buscarCuentaPorCorreo(perfil.correo);
    if (cuenta) {
      // Si la cuenta no estaba verificada por correo, se anula su contraseña previa para impedir apropiación
      if (!cuenta.verificada) {
        cuenta = await this.#authRepository.anularPasswordYVerificar(cuenta.id);
      }
      await this.#authRepository.vincularIdentidad(
        cuenta.id,
        perfil.proveedor,
        perfil.proveedorUid
      );
      return cuenta;
    }

    const nuevaCuenta = await this.#authRepository.crearCuenta({
      correo: perfil.correo,
      nombre: perfil.nombre,
      password_hash: null,
      verificada: true
    });

    await this.#authRepository.vincularIdentidad(
      nuevaCuenta.id,
      perfil.proveedor,
      perfil.proveedorUid
    );

    return nuevaCuenta;
  }
}

import { AppError } from '../core/errors/AppError.js';
import { BaseModel } from '../core/models/BaseModel.js';
import cuentaDefinicion from '../resources/cuenta.resource.js';
import { AuthRepository } from '../repositories/AuthRepository.js';
import { AuthStrategyFactory } from '../factories/AuthStrategyFactory.js';
import { AuthEventBus } from '../observers/AuthEventBus.js';
import { registrarObservadorEmail } from '../observers/EmailVerificationObserver.js';
import {
  compararHashToken,
  firmarJwt,
  generarCodigo6Digitos,
  generarTokenHex,
  hashearPassword,
  hashearToken
} from '../utils/cryptoUtils.js';

const MINUTOS_CODIGO_VERIFICACION = 15;
const HORAS_ENLACE_VERIFICACION = 24;

function sanitizarCuenta(filaCuenta) {
  return new BaseModel(cuentaDefinicion, filaCuenta, { desdeBaseDatos: true }).toJSON();
}

function validarSoloCorreo(correoBruto) {
  const modelo = new BaseModel(
    {
      nombre: 'Correo',
      campos: {
        correo: cuentaDefinicion.campos.correo
      },
      mensajesError: cuentaDefinicion.mensajesError
    },
    { correo: correoBruto }
  );
  return modelo.get('correo');
}

function construirUrlRedireccion(baseRedirect, codigo) {
  const url = new URL(baseRedirect);
  url.searchParams.set('codigo', codigo);
  return url.toString();
}

/**
 * Servicio principal de autenticación: coordina registro, verificación EmailJS, login, OAuth 2.0 y perfil.
 */
export class AuthService {
  #authRepository;
  #eventBus;

  constructor(authRepository = new AuthRepository(), eventBus = new AuthEventBus()) {
    this.#authRepository = authRepository;
    this.#eventBus = eventBus;
    registrarObservadorEmail(this.#eventBus);
  }

  async #emitirVerificacion(cuenta, nombreEvento) {
    const codigo = generarCodigo6Digitos();
    const tokenEnlace = generarTokenHex(32);

    const expiraCodigo = new Date(Date.now() + MINUTOS_CODIGO_VERIFICACION * 60 * 1000);
    const expiraEnlace = new Date(Date.now() + HORAS_ENLACE_VERIFICACION * 60 * 60 * 1000);

    await this.#authRepository.crearCodigoVerificacion({
      cuentaId: cuenta.id,
      tipo: 'codigo',
      hashCodigo: hashearToken(codigo),
      expiraEn: expiraCodigo
    });

    await this.#authRepository.crearCodigoVerificacion({
      cuentaId: cuenta.id,
      tipo: 'enlace',
      hashCodigo: hashearToken(tokenEnlace),
      expiraEn: expiraEnlace
    });

    const baseUrl = (process.env.BASE_URL || `http://localhost:${process.env.PORT || 3001}`).replace(
      /\/+$/,
      ''
    );
    const enlaceVerificacion = `${baseUrl}/api/auth/verificar?token=${encodeURIComponent(tokenEnlace)}`;

    const resultados = await this.#eventBus.publish(nombreEvento, {
      correo: cuenta.correo,
      nombre: cuenta.nombre,
      codigo,
      enlaceVerificacion,
      minutosCodigo: MINUTOS_CODIGO_VERIFICACION
    });

    const envio = resultados[0] || { ok: false, error: 'Sin observador de correo' };
    return {
      enviado: Boolean(envio.ok),
      errorEnvio: envio.ok ? null : envio.error
    };
  }

  async registrar(payload) {
    const modelo = new BaseModel(cuentaDefinicion, payload, { esActualizacion: false });
    const correo = modelo.get('correo');
    const nombre = modelo.get('nombre');
    const password = modelo.get('password');

    const existente = await this.#authRepository.buscarCuentaPorCorreo(correo);
    if (existente) {
      throw AppError.conflict('Ya existe una cuenta registrada con ese correo electrónico');
    }

    const passwordHash = await hashearPassword(password);
    const cuenta = await this.#authRepository.crearCuenta({
      correo,
      nombre,
      password_hash: passwordHash,
      verificada: false
    });

    const estadoCorreo = await this.#emitirVerificacion(cuenta, 'cuenta.registrada');

    const respuesta = {
      mensaje: estadoCorreo.enviado
        ? 'Cuenta creada. Revisa tu correo para verificarla antes de iniciar sesión.'
        : 'Cuenta creada, pero no se pudo enviar el correo de verificación en este momento. Puedes usar /api/auth/reenviar-verificacion.',
      correoEnviado: estadoCorreo.enviado,
      cuenta: sanitizarCuenta(cuenta)
    };

    if (!estadoCorreo.enviado) {
      respuesta.avisoCorreo = estadoCorreo.errorEnvio;
    }

    return respuesta;
  }

  async verificarPorCodigo({ correo: correoBruto, codigo }) {
    const correo = validarSoloCorreo(correoBruto);
    if (typeof codigo !== 'string' || !codigo.trim()) {
      throw AppError.badRequest('El código de verificación es obligatorio', [
        { campo: 'codigo', mensaje: 'Debe enviar el código de verificación recibido' }
      ]);
    }

    const cuenta = await this.#authRepository.buscarCuentaPorCorreo(correo);
    if (!cuenta || cuenta.verificada) {
      throw AppError.badRequest('Código de verificación inválido, usado o vencido');
    }

    const registro = await this.#authRepository.obtenerUltimoCodigoVerificacionActivo(cuenta.id);
    if (!registro || registro.usado || new Date(registro.expira_en) <= new Date() || registro.intentos >= 5) {
      throw AppError.badRequest('Código de verificación inválido, usado o vencido');
    }

    const coincide = compararHashToken(codigo.trim(), registro.hash_codigo);
    if (!coincide) {
      await this.#authRepository.incrementarIntentosVerificacion(registro.id);
      throw AppError.badRequest('Código de verificación inválido, usado o vencido');
    }

    await this.#authRepository.invalidarVerificacionesPendientes(cuenta.id);
    const cuentaActualizada = await this.#authRepository.marcarCuentaVerificada(cuenta.id);

    return {
      mensaje: 'Cuenta verificada correctamente. Ya puedes iniciar sesión.',
      cuenta: sanitizarCuenta(cuentaActualizada)
    };
  }

  async verificarPorEnlace(token) {
    if (typeof token !== 'string' || !token.trim()) {
      throw AppError.badRequest('El token de verificación es obligatorio', [
        { campo: 'token', mensaje: 'Debe incluir el parámetro token en el enlace' }
      ]);
    }

    const registro = await this.#authRepository.buscarEnlaceVerificacionActivo(
      hashearToken(token.trim())
    );
    if (!registro) {
      throw AppError.badRequest('El enlace de verificación es inválido, ya fue usado o venció');
    }

    await this.#authRepository.invalidarVerificacionesPendientes(registro.cuenta_id);
    const cuentaActualizada = await this.#authRepository.marcarCuentaVerificada(registro.cuenta_id);

    return {
      mensaje: 'Cuenta verificada correctamente. Ya puedes iniciar sesión.',
      cuenta: sanitizarCuenta(cuentaActualizada)
    };
  }

  async reenviarVerificacion({ correo: correoBruto }) {
    const correo = validarSoloCorreo(correoBruto);
    const cuenta = await this.#authRepository.buscarCuentaPorCorreo(correo);

    if (!cuenta) {
      throw AppError.notFound('No existe una cuenta registrada con ese correo');
    }
    if (cuenta.verificada) {
      throw AppError.badRequest('La cuenta ya se encuentra verificada');
    }

    await this.#authRepository.invalidarVerificacionesPendientes(cuenta.id);
    const estadoCorreo = await this.#emitirVerificacion(cuenta, 'verificacion.reenviada');

    if (!estadoCorreo.enviado) {
      throw AppError.badGateway(
        'No se pudo enviar el correo de verificación con EmailJS. Intenta de nuevo más tarde.',
        [{ campo: 'emailjs', mensaje: estadoCorreo.errorEnvio || 'Fallo en envío de correo' }]
      );
    }

    return {
      mensaje: 'Se envió un nuevo código y enlace de verificación a tu correo.',
      correoEnviado: true
    };
  }

  async login({ correo: correoBruto, password }) {
    const correo = validarSoloCorreo(correoBruto);
    if (typeof password !== 'string' || password.length === 0) {
      throw AppError.badRequest('La contraseña es obligatoria', [
        { campo: 'password', mensaje: 'Debe ingresar su contraseña' }
      ]);
    }

    const estrategia = AuthStrategyFactory.crear('correo', this.#authRepository);
    const cuenta = await estrategia.autenticar({ correo, password });

    const { token, expiraEn } = firmarJwt(cuenta);
    return {
      mensaje: 'Inicio de sesión exitoso',
      token,
      tipo: 'Bearer',
      expiraEn,
      usuario: sanitizarCuenta(cuenta)
    };
  }

  async iniciarOAuth(proveedor) {
    const estrategia = AuthStrategyFactory.crear(proveedor, this.#authRepository);
    return estrategia.iniciarAutorizacion();
  }

  async procesarCallbackOAuth(proveedor, query, redirectOverride = null) {
    const estrategia = AuthStrategyFactory.crear(proveedor, this.#authRepository);
    const { codigoOAuth } = await estrategia.autenticar(query);

    const baseUrl = (process.env.BASE_URL || `http://localhost:${process.env.PORT || 3001}`).replace(
      /\/+$/,
      ''
    );
    const redirectBase =
      redirectOverride || process.env.APP_REDIRECT_URL || `${baseUrl}/api/auth/oauth/resultado`;

    return construirUrlRedireccion(redirectBase, codigoOAuth);
  }

  async intercambiarCodigoOAuth({ codigo }) {
    if (typeof codigo !== 'string' || !codigo.trim()) {
      throw AppError.unauthorized('Código OAuth inválido, usado o vencido');
    }

    const registro = await this.#authRepository.consumirCodigoOAuth(hashearToken(codigo.trim()));
    if (!registro) {
      throw AppError.unauthorized('Código OAuth inválido, usado o vencido');
    }

    const cuenta = await this.#authRepository.buscarCuentaPorId(registro.cuenta_id);
    if (!cuenta) {
      throw AppError.unauthorized('La cuenta asociada ya no existe');
    }

    const { token, expiraEn } = firmarJwt(cuenta);
    return {
      mensaje: 'Inicio de sesión OAuth exitoso',
      token,
      tipo: 'Bearer',
      expiraEn,
      usuario: sanitizarCuenta(cuenta)
    };
  }

  async obtenerPerfil(cuentaId) {
    const cuenta = await this.#authRepository.buscarCuentaPorId(cuentaId);
    if (!cuenta) {
      throw AppError.notFound('Cuenta no encontrada');
    }
    const proveedores = await this.#authRepository.listarProveedoresDeCuenta(cuentaId);

    return {
      ...sanitizarCuenta(cuenta),
      proveedores: proveedores.map((p) => p.proveedor)
    };
  }
}

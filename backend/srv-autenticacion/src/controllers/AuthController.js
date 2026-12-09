import { AuthService } from '../services/AuthService.js';

/**
 * Controlador de autenticación. No contiene SQL; delega en AuthService y reenvía errores a errorHandler.
 */
export class AuthController {
  #authService;

  constructor(authService = new AuthService()) {
    this.#authService = authService;

    this.registro = this.registro.bind(this);
    this.verificarCodigo = this.verificarCodigo.bind(this);
    this.verificarEnlace = this.verificarEnlace.bind(this);
    this.reenviarVerificacion = this.reenviarVerificacion.bind(this);
    this.login = this.login.bind(this);
    this.iniciarGoogle = this.iniciarGoogle.bind(this);
    this.callbackGoogle = this.callbackGoogle.bind(this);
    this.iniciarFacebook = this.iniciarFacebook.bind(this);
    this.callbackFacebook = this.callbackFacebook.bind(this);
    this.intercambiarTokenOAuth = this.intercambiarTokenOAuth.bind(this);
    this.resultadoOAuth = this.resultadoOAuth.bind(this);
    this.perfil = this.perfil.bind(this);
  }

  async registro(req, res, next) {
    try {
      const resultado = await this.#authService.registrar(req.body || {});
      res.status(201).json(resultado);
    } catch (err) {
      next(err);
    }
  }

  async verificarCodigo(req, res, next) {
    try {
      const resultado = await this.#authService.verificarPorCodigo(req.body || {});
      res.status(200).json(resultado);
    } catch (err) {
      next(err);
    }
  }

  async verificarEnlace(req, res, next) {
    try {
      const resultado = await this.#authService.verificarPorEnlace(req.query?.token);
      res.status(200).json(resultado);
    } catch (err) {
      next(err);
    }
  }

  async reenviarVerificacion(req, res, next) {
    try {
      const resultado = await this.#authService.reenviarVerificacion(req.body || {});
      res.status(200).json(resultado);
    } catch (err) {
      next(err);
    }
  }

  async login(req, res, next) {
    try {
      const resultado = await this.#authService.login(req.body || {});
      res.status(200).json(resultado);
    } catch (err) {
      next(err);
    }
  }

  async iniciarGoogle(_req, res, next) {
    try {
      const url = await this.#authService.iniciarOAuth('google');
      res.redirect(302, url);
    } catch (err) {
      next(err);
    }
  }

  async callbackGoogle(req, res, next) {
    try {
      const redirectUrl = await this.#authService.procesarCallbackOAuth('google', req.query);
      res.redirect(302, redirectUrl);
    } catch (err) {
      next(err);
    }
  }

  async iniciarFacebook(_req, res, next) {
    try {
      const url = await this.#authService.iniciarOAuth('facebook');
      res.redirect(302, url);
    } catch (err) {
      next(err);
    }
  }

  async callbackFacebook(req, res, next) {
    try {
      const redirectUrl = await this.#authService.procesarCallbackOAuth('facebook', req.query);
      res.redirect(302, redirectUrl);
    } catch (err) {
      next(err);
    }
  }

  async intercambiarTokenOAuth(req, res, next) {
    try {
      const resultado = await this.#authService.intercambiarCodigoOAuth(req.body || {});
      res.status(200).json(resultado);
    } catch (err) {
      next(err);
    }
  }

  async resultadoOAuth(req, res) {
    const codigo = req.query?.codigo || null;
    if (!codigo) {
      return res.status(400).json({
        error: 'No se recibió código OAuth en la redirección',
        detalles: []
      });
    }
    return res.status(200).json({
      mensaje: 'Código OAuth recibido. Envía este código a POST /api/auth/oauth/token para obtener tu JWT.',
      codigo
    });
  }

  async perfil(req, res, next) {
    try {
      const perfil = await this.#authService.obtenerPerfil(req.usuario.id);
      res.status(200).json(perfil);
    } catch (err) {
      next(err);
    }
  }
}

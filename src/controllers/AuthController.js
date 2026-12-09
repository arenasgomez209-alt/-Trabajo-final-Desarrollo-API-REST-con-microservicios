import { AuthService } from '../services/AuthService.js';

const COOKIE_OAUTH_REDIRECT = 'oauth_redirect';

function esRedirectPermitido(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    const esquemaMovil = `${(process.env.MOBILE_APP_SCHEME || 'mareaapp').replace(/:$/, '')}:`;
    if (parsed.protocol === esquemaMovil || parsed.protocol === 'exp:') {
      return true;
    }
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    const permitidos = String(process.env.CORS_ORIGIN || '')
      .split(',')
      .map((o) => o.trim())
      .filter((o) => o && o !== '*');
    if (process.env.APP_REDIRECT_URL) {
      permitidos.push(process.env.APP_REDIRECT_URL);
    }
    return permitidos.some((base) => {
      try {
        return new URL(base).origin === parsed.origin;
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}

function leerCookie(req, nombre) {
  const header = req.headers?.cookie;
  if (!header) return null;
  for (const parte of header.split(';')) {
    const idx = parte.indexOf('=');
    if (idx === -1) continue;
    const clave = parte.slice(0, idx).trim();
    if (clave === nombre) {
      try {
        return decodeURIComponent(parte.slice(idx + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

function esPeticionHttps(req) {
  const proto = String(req.headers?.['x-forwarded-proto'] || '').toLowerCase();
  return Boolean(req.secure || proto.includes('https'));
}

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

  async #iniciarOAuthProveedor(proveedor, req, res, next) {
    try {
      const redirectUri = String(req.query?.redirect_uri || '').trim();
      if (redirectUri && esRedirectPermitido(redirectUri)) {
        res.cookie(COOKIE_OAUTH_REDIRECT, encodeURIComponent(redirectUri), {
          httpOnly: true,
          sameSite: 'lax',
          secure: esPeticionHttps(req),
          maxAge: 10 * 60 * 1000,
          path: '/api/auth'
        });
      }
      const url = await this.#authService.iniciarOAuth(proveedor);
      res.redirect(302, url);
    } catch (err) {
      next(err);
    }
  }

  async #callbackOAuthProveedor(proveedor, req, res, next) {
    try {
      const guardado = leerCookie(req, COOKIE_OAUTH_REDIRECT);
      const redirectOverride = guardado && esRedirectPermitido(guardado) ? guardado : null;
      if (guardado !== null) {
        res.clearCookie(COOKIE_OAUTH_REDIRECT, {
          httpOnly: true,
          sameSite: 'lax',
          secure: esPeticionHttps(req),
          path: '/api/auth'
        });
      }
      const redirectUrl = await this.#authService.procesarCallbackOAuth(
        proveedor,
        req.query,
        redirectOverride
      );
      res.redirect(302, redirectUrl);
    } catch (err) {
      next(err);
    }
  }

  iniciarGoogle(req, res, next) {
    return this.#iniciarOAuthProveedor('google', req, res, next);
  }

  callbackGoogle(req, res, next) {
    return this.#callbackOAuthProveedor('google', req, res, next);
  }

  iniciarFacebook(req, res, next) {
    return this.#iniciarOAuthProveedor('facebook', req, res, next);
  }

  callbackFacebook(req, res, next) {
    return this.#callbackOAuthProveedor('facebook', req, res, next);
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

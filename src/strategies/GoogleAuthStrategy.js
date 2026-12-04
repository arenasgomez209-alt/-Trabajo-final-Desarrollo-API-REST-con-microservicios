import { AppError } from '../core/errors/AppError.js';
import { OAuthProfileAdapter } from '../adapters/OAuthProfileAdapter.js';
import { BaseOAuthStrategy } from './BaseOAuthStrategy.js';

/**
 * Estrategia OAuth 2.0 para Google (patrón Strategy).
 */
export class GoogleAuthStrategy extends BaseOAuthStrategy {
  constructor(authRepository) {
    super(authRepository, 'google');
  }

  obtenerConfiguracion() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const callbackUrl = process.env.GOOGLE_CALLBACK_URL;

    if (!clientId || !clientSecret || !callbackUrl) {
      throw new AppError('Credenciales de Google OAuth no configuradas en el servidor', 500);
    }

    return {
      authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      clientId,
      clientSecret,
      callbackUrl,
      scope: 'openid email profile',
      extraParams: {
        prompt: 'select_account'
      }
    };
  }

  async intercambiarCodigoPorPerfil(code) {
    const config = this.obtenerConfiguracion();

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.callbackUrl,
        grant_type: 'authorization_code'
      })
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw AppError.badGateway('No se pudo intercambiar el código de autorización con Google');
    }

    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    const rawProfile = await userRes.json();
    if (!userRes.ok) {
      throw AppError.badGateway('No se pudo consultar el perfil del usuario en Google');
    }

    return OAuthProfileAdapter.adaptar('google', rawProfile);
  }
}

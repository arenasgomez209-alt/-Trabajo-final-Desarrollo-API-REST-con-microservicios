import { AppError } from '../core/errors/AppError.js';
import { OAuthProfileAdapter } from '../adapters/OAuthProfileAdapter.js';
import { BaseOAuthStrategy } from './BaseOAuthStrategy.js';

/**
 * Estrategia OAuth 2.0 para Facebook (patrón Strategy).
 */
export class FacebookAuthStrategy extends BaseOAuthStrategy {
  constructor(authRepository) {
    super(authRepository, 'facebook');
  }

  obtenerConfiguracion() {
    const clientId = process.env.FACEBOOK_APP_ID;
    const clientSecret = process.env.FACEBOOK_APP_SECRET;
    const callbackUrl = process.env.FACEBOOK_CALLBACK_URL;

    if (!clientId || !clientSecret || !callbackUrl) {
      throw new AppError('Credenciales de Facebook OAuth no configuradas en el servidor', 500);
    }

    return {
      authUrl: 'https://www.facebook.com/v21.0/dialog/oauth',
      clientId,
      clientSecret,
      callbackUrl,
      scope: 'email,public_profile'
    };
  }

  async intercambiarCodigoPorPerfil(code) {
    const config = this.obtenerConfiguracion();

    const tokenUrl = new URL('https://graph.facebook.com/v21.0/oauth/access_token');
    tokenUrl.searchParams.set('client_id', config.clientId);
    tokenUrl.searchParams.set('client_secret', config.clientSecret);
    tokenUrl.searchParams.set('redirect_uri', config.callbackUrl);
    tokenUrl.searchParams.set('code', code);

    const tokenRes = await fetch(tokenUrl.toString());
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw AppError.badGateway('No se pudo intercambiar el código de autorización con Facebook');
    }

    const profileUrl = new URL('https://graph.facebook.com/v21.0/me');
    profileUrl.searchParams.set('fields', 'id,name,email');
    profileUrl.searchParams.set('access_token', tokenData.access_token);

    const userRes = await fetch(profileUrl.toString());
    const rawProfile = await userRes.json();
    if (!userRes.ok) {
      throw AppError.badGateway('No se pudo consultar el perfil del usuario en Facebook');
    }

    return OAuthProfileAdapter.adaptar('facebook', rawProfile);
  }
}

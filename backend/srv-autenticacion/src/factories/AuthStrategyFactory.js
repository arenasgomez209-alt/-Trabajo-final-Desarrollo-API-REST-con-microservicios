import { CorreoAuthStrategy } from '../strategies/CorreoAuthStrategy.js';
import { GoogleAuthStrategy } from '../strategies/GoogleAuthStrategy.js';
import { FacebookAuthStrategy } from '../strategies/FacebookAuthStrategy.js';

/**
 * Fábrica de estrategias de autenticación (patrón Factory Method).
 */
export class AuthStrategyFactory {
  /**
   * @param {'correo'|'google'|'facebook'} metodo
   * @param {import('../repositories/AuthRepository.js').AuthRepository} authRepository
   */
  static crear(metodo, authRepository) {
    switch (metodo) {
      case 'correo':
        return new CorreoAuthStrategy(authRepository);
      case 'google':
        return new GoogleAuthStrategy(authRepository);
      case 'facebook':
        return new FacebookAuthStrategy(authRepository);
      default:
        throw new Error(`Método de autenticación no soportado: ${metodo}`);
    }
  }
}

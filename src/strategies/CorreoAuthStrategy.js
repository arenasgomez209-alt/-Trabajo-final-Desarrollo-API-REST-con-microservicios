import { AppError } from '../core/errors/AppError.js';
import { verificarPassword } from '../utils/cryptoUtils.js';

/**
 * Estrategia de autenticación por correo electrónico y contraseña (patrón Strategy).
 */
export class CorreoAuthStrategy {
  #authRepository;

  constructor(authRepository) {
    this.#authRepository = authRepository;
  }

  /**
   * Valida credenciales con scrypt y verifica que la cuenta esté confirmada.
   * Responde 401 con el mismo mensaje para correo inexistente o contraseña incorrecta,
   * y 403 si la contraseña es correcta pero la cuenta no ha sido verificada.
   * @param {{ correo: string, password: string }} credenciales
   */
  async autenticar({ correo, password }) {
    const cuenta = await this.#authRepository.buscarCuentaPorCorreo(correo);

    if (!cuenta || !cuenta.password_hash) {
      throw AppError.unauthorized('Correo o contraseña incorrectos');
    }

    const passwordValida = await verificarPassword(password, cuenta.password_hash);
    if (!passwordValida) {
      throw AppError.unauthorized('Correo o contraseña incorrectos');
    }

    if (!cuenta.verificada) {
      throw AppError.forbidden(
        'Tu cuenta aún no está verificada. Revisa tu correo electrónico o solicita un reenvío.'
      );
    }

    return cuenta;
  }
}

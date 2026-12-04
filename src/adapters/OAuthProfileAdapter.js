/**
 * Adaptador de perfiles OAuth (patrón Adapter).
 * Convierte las respuestas heterogéneas de Google y Facebook a un formato común interno.
 */
export class OAuthProfileAdapter {
  /**
   * @param {'google'|'facebook'} proveedor
   * @param {object} perfilCrudo
   * @returns {{ proveedor: string, proveedorUid: string, correo: string|null, nombre: string }}
   */
  static adaptar(proveedor, perfilCrudo) {
    if (!perfilCrudo || typeof perfilCrudo !== 'object') {
      throw new Error('Perfil OAuth vacío');
    }

    if (proveedor === 'google') {
      return {
        proveedor: 'google',
        proveedorUid: String(perfilCrudo.sub || perfilCrudo.id || ''),
        correo: perfilCrudo.email ? String(perfilCrudo.email).trim().toLowerCase() : null,
        nombre: String(perfilCrudo.name || perfilCrudo.given_name || 'Usuario Google').trim()
      };
    }

    if (proveedor === 'facebook') {
      return {
        proveedor: 'facebook',
        proveedorUid: String(perfilCrudo.id || ''),
        correo: perfilCrudo.email ? String(perfilCrudo.email).trim().toLowerCase() : null,
        nombre: String(perfilCrudo.name || 'Usuario Facebook').trim()
      };
    }

    throw new Error(`Proveedor OAuth no soportado: ${proveedor}`);
  }
}

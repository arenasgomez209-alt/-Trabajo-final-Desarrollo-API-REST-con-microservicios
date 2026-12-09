import { AppError } from '../../core/errors/AppError.js';

/**
 * Verifica que la persona exista y esté activa (estado = 1).
 * @param {import('../../core/repositories/BaseRepository.js').BaseRepository} repository
 * @param {number} usuarioId
 * @param {number} [codigoNoExiste=400] Código HTTP si no existe (400 para referencias en body, 404 en ruta)
 */
export async function validarUsuarioActivo(repository, usuarioId, codigoNoExiste = 400) {
  const filas = await repository.query(
    'SELECT id FROM personal_management.usuario WHERE id = $1 AND estado = 1 LIMIT 1',
    [usuarioId]
  );
  if (filas.length === 0) {
    if (codigoNoExiste === 404) {
      throw AppError.notFound('Persona no encontrada');
    }
    throw AppError.badRequest('La persona asociada no existe o está inactiva', [
      { campo: 'usuario_id', mensaje: `No existe una persona activa con id ${usuarioId}` }
    ]);
  }
}

/**
 * Verifica que la red social exista en el catálogo.
 * @param {import('../../core/repositories/BaseRepository.js').BaseRepository} repository
 * @param {number} redSocialId
 */
export async function validarRedSocial(repository, redSocialId) {
  const filas = await repository.query(
    'SELECT id, nombre FROM personal_management.red_social WHERE id = $1 LIMIT 1',
    [redSocialId]
  );
  if (filas.length === 0) {
    throw AppError.badRequest('La red social indicada no existe', [
      { campo: 'red_social_id', mensaje: `No existe una red social con id ${redSocialId}` }
    ]);
  }
  return filas[0];
}

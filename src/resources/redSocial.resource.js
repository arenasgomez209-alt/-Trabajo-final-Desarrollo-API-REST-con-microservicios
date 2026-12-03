import { AppError } from '../core/errors/AppError.js';

const recursoRedSocial = {
  nombre: 'Red social',
  rutaBase: '/api/redes-sociales',
  esquema: 'personal_management',
  tabla: 'red_social',
  llavePrimaria: 'id',
  columnas: ['id', 'nombre'],
  ordenPorDefecto: 'id ASC',
  campos: {
    nombre: {
      tipo: 'string',
      requerido: true,
      maxLength: 60,
      mensajeRequerido: 'El nombre de la red social es obligatorio'
    }
  },
  mensajesError: {
    noEncontrado: 'La red social solicitada no existe'
  },
  hooks: {
    async beforeCreate(datos, { repository }) {
      const duplicada = await repository.query(
        `SELECT id FROM personal_management.red_social WHERE LOWER(nombre) = LOWER($1) LIMIT 1`,
        [datos.nombre]
      );
      if (duplicada.length > 0) {
        throw AppError.conflict('Ya existe una red social registrada con ese nombre');
      }
      return datos;
    },
    async beforeUpdate(datos, { claves, repository }) {
      if (datos.nombre !== undefined) {
        const duplicada = await repository.query(
          `SELECT id FROM personal_management.red_social WHERE LOWER(nombre) = LOWER($1) AND id <> $2 LIMIT 1`,
          [datos.nombre, claves]
        );
        if (duplicada.length > 0) {
          throw AppError.conflict('Ya existe otra red social registrada con ese nombre');
        }
      }
      return datos;
    },
    async beforeDelete(claves, { repository }) {
      const asociados = await repository.query(
        `SELECT 1 FROM personal_management.perfil_social WHERE red_social_id = $1 LIMIT 1`,
        [claves]
      );
      if (asociados.length > 0) {
        throw AppError.conflict(
          'No se puede eliminar la red social porque tiene perfiles sociales asociados'
        );
      }
    }
  }
};

export default recursoRedSocial;

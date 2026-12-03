import { AppError } from '../core/errors/AppError.js';

async function validarReferenciasPerfil({ red_social_id, usuario_id }, repository) {
  const [redes, usuarios] = await Promise.all([
    repository.query(
      `SELECT id FROM personal_management.red_social WHERE id = $1 LIMIT 1`,
      [red_social_id]
    ),
    repository.query(
      `SELECT id FROM personal_management.usuario WHERE id = $1 AND estado = 1 LIMIT 1`,
      [usuario_id]
    )
  ]);

  const detalles = [];
  if (redes.length === 0) {
    detalles.push({ campo: 'red_social_id', mensaje: 'La red social indicada no existe' });
  }
  if (usuarios.length === 0) {
    detalles.push({ campo: 'usuario_id', mensaje: 'La persona indicada no existe o está inactiva' });
  }
  if (detalles.length > 0) {
    throw AppError.badRequest('Referencia a registro inexistente', detalles);
  }
}

const recursoPerfilSocial = {
  nombre: 'Perfil social',
  rutaBase: '/api/perfiles-sociales',
  esquema: 'personal_management',
  tabla: 'perfil_social',
  llavePrimaria: ['red_social_id', 'usuario_id'],
  parametrosRuta: {
    red_social_id: 'redSocialId',
    usuario_id: 'usuarioId'
  },
  columnas: ['red_social_id', 'usuario_id', 'url_perfil'],
  ordenPorDefecto: 'usuario_id ASC, red_social_id ASC',
  campos: {
    red_social_id: {
      tipo: 'integer',
      requerido: true,
      enteroPositivo: true,
      mensajeRequerido: 'El identificador de la red social (red_social_id) es obligatorio'
    },
    usuario_id: {
      tipo: 'integer',
      requerido: true,
      enteroPositivo: true,
      mensajeRequerido: 'El identificador de la persona (usuario_id) es obligatorio'
    },
    url_perfil: {
      tipo: 'url',
      requerido: true,
      maxLength: 255,
      mensajeRequerido: 'La URL del perfil social es obligatoria'
    }
  },
  mensajesError: {
    noEncontrado: 'El perfil social solicitado no existe'
  },
  hooks: {
    async afterFind(perfiles, { repository }) {
      const redes = await repository.query(`SELECT id, nombre FROM personal_management.red_social`);
      const mapaRedes = new Map(redes.map((r) => [r.id, r.nombre]));
      return perfiles.map((p) => ({
        ...p,
        red_social_nombre: mapaRedes.get(p.red_social_id) || null
      }));
    },
    async afterFindById(perfil, { repository }) {
      const redes = await repository.query(
        `SELECT nombre FROM personal_management.red_social WHERE id = $1 LIMIT 1`,
        [perfil.red_social_id]
      );
      return {
        ...perfil,
        red_social_nombre: redes[0]?.nombre || null
      };
    },
    async beforeCreate(datos, { repository }) {
      await validarReferenciasPerfil(datos, repository);

      const existente = await repository.findById({
        red_social_id: datos.red_social_id,
        usuario_id: datos.usuario_id
      });
      if (existente) {
        throw AppError.conflict('La persona ya tiene un perfil registrado en esta red social');
      }
      return datos;
    },
    async beforeUpdate(datos) {
      // En PUT /:redSocialId/:usuarioId no se altera la llave primaria compuesta
      const limpio = { ...datos };
      delete limpio.red_social_id;
      delete limpio.usuario_id;
      if (Object.keys(limpio).length === 0) {
        throw AppError.badRequest('Error de validación en los datos enviados', [
          { campo: 'url_perfil', mensaje: 'Debe enviar url_perfil para actualizar el perfil social' }
        ]);
      }
      return limpio;
    }
  },
  rutasExtra: [
    {
      metodo: 'GET',
      ruta: '/usuario/:usuarioId',
      async handler(req, res, _next, servicio) {
        const usuarioId = Number(req.params.usuarioId);
        if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
          throw AppError.badRequest('Identificador de usuario inválido', [
            { campo: 'usuarioId', mensaje: 'usuarioId debe ser un entero positivo' }
          ]);
        }

        const usuarios = await servicio.repository.query(
          `SELECT id FROM personal_management.usuario WHERE id = $1 AND estado = 1 LIMIT 1`,
          [usuarioId]
        );
        if (usuarios.length === 0) {
          throw AppError.notFound('La persona solicitada no existe o fue eliminada');
        }

        const perfiles = await servicio.repository.query(
          `SELECT ps.red_social_id, ps.usuario_id, rs.nombre AS red_social_nombre, ps.url_perfil
           FROM personal_management.perfil_social ps
           INNER JOIN personal_management.red_social rs ON rs.id = ps.red_social_id
           WHERE ps.usuario_id = $1
           ORDER BY rs.nombre ASC`,
          [usuarioId]
        );
        res.status(200).json(perfiles);
      }
    }
  ]
};

export default recursoPerfilSocial;

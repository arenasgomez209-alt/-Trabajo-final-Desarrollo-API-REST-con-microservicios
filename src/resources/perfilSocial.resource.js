import { AppError } from '../core/errors/AppError.js';
import { validarUsuarioActivo, validarRedSocial } from './helpers/validacionesRelaciones.js';

export default {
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
  protegido: true,
  campos: {
    red_social_id: {
      tipo: 'integer',
      requerido: true,
      enteroPositivo: true
    },
    usuario_id: {
      tipo: 'integer',
      requerido: true,
      enteroPositivo: true
    },
    url_perfil: {
      tipo: 'url',
      requerido: true,
      maxLength: 255,
      mensajeTipo: 'La dirección del perfil debe empezar por http:// o https://'
    }
  },
  mensajesError: {
    noEncontrado: 'Perfil social no encontrado',
    validacion: 'Datos inválidos para el perfil social'
  },
  hooks: {
    async beforeCreate(datos, { repository }) {
      await validarUsuarioActivo(repository, datos.usuario_id);
      await validarRedSocial(repository, datos.red_social_id);

      const existente = await repository.findById({
        red_social_id: datos.red_social_id,
        usuario_id: datos.usuario_id
      });
      if (existente) {
        throw AppError.conflict('La persona ya tiene un perfil registrado en esa red social');
      }
      return datos;
    },
    async beforeUpdate(datos, { claves, repository }) {
      const nuevaRedId = datos.red_social_id ?? claves.red_social_id;
      const nuevoUsuarioId = datos.usuario_id ?? claves.usuario_id;

      if (datos.usuario_id !== undefined) {
        await validarUsuarioActivo(repository, nuevoUsuarioId);
      }
      if (datos.red_social_id !== undefined) {
        await validarRedSocial(repository, nuevaRedId);
      }

      if (nuevaRedId !== claves.red_social_id || nuevoUsuarioId !== claves.usuario_id) {
        const colision = await repository.findById({
          red_social_id: nuevaRedId,
          usuario_id: nuevoUsuarioId
        });
        if (colision) {
          throw AppError.conflict('La persona ya tiene un perfil registrado en esa red social');
        }
      }
      return datos;
    },
    async afterFind(filas, { repository }) {
      if (filas.length === 0) return filas;
      const redes = await repository.query('SELECT id, nombre FROM personal_management.red_social');
      const mapaRedes = new Map(redes.map((r) => [r.id, r.nombre]));
      return filas.map((f) => ({
        ...f,
        red_social: mapaRedes.get(f.red_social_id) || null
      }));
    }
  },
  rutasExtra: [
    {
      metodo: 'GET',
      ruta: '/usuario/:usuarioId',
      async handler(req, res, _next, servicio) {
        const usuarioId = Number(req.params.usuarioId);
        if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
          throw AppError.badRequest('Identificador de persona inválido', [
            { campo: 'usuarioId', mensaje: 'El parámetro usuarioId debe ser un entero positivo' }
          ]);
        }
        await validarUsuarioActivo(servicio.repository, usuarioId, 404);
        const perfiles = await servicio.listar({ usuario_id: usuarioId });
        return res.status(200).json(perfiles);
      }
    }
  ]
};

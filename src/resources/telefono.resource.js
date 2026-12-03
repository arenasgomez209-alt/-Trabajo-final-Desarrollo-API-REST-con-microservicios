import { AppError } from '../core/errors/AppError.js';

async function validarUsuarioActivo(usuarioId, repository) {
  const filas = await repository.query(
    `SELECT id FROM personal_management.usuario WHERE id = $1 AND estado = 1 LIMIT 1`,
    [usuarioId]
  );
  if (filas.length === 0) {
    throw AppError.badRequest('La persona asociada no existe o está inactiva', [
      { campo: 'usuario_id', mensaje: 'El usuario_id no corresponde a una persona activa' }
    ]);
  }
}

const recursoTelefono = {
  nombre: 'Teléfono',
  rutaBase: '/api/telefonos',
  esquema: 'personal_management',
  tabla: 'telefono',
  llavePrimaria: 'id',
  columnas: ['id', 'usuario_id', 'numero', 'tipo', 'activo'],
  ordenPorDefecto: 'id ASC',
  campos: {
    usuario_id: {
      tipo: 'integer',
      requerido: true,
      enteroPositivo: true,
      mensajeRequerido: 'El identificador de la persona (usuario_id) es obligatorio'
    },
    numero: {
      tipo: 'telefono',
      requerido: true,
      maxLength: 20,
      mensajeRequerido: 'El número telefónico es obligatorio'
    },
    tipo: {
      tipo: 'string',
      requerido: true,
      maxLength: 10,
      valoresPermitidos: ['Celular', 'Fijo', 'Trabajo', 'Otro'],
      mensajeRequerido: 'El tipo de teléfono es obligatorio'
    },
    activo: {
      tipo: 'smallintFlag',
      requerido: false
    }
  },
  mensajesError: {
    noEncontrado: 'El teléfono solicitado no existe'
  },
  hooks: {
    async beforeCreate(datos, { repository }) {
      await validarUsuarioActivo(datos.usuario_id, repository);
      return datos;
    },
    async beforeUpdate(datos, { repository }) {
      if (datos.usuario_id !== undefined) {
        await validarUsuarioActivo(datos.usuario_id, repository);
      }
      return datos;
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

        const telefonos = await servicio.listar({ usuario_id: usuarioId });
        res.status(200).json(telefonos);
      }
    }
  ]
};

export default recursoTelefono;

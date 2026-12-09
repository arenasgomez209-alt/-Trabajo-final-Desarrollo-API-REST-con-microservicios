import { AppError } from '../core/errors/AppError.js';
import { validarUsuarioActivo } from './helpers/validacionesRelaciones.js';

export default {
  nombre: 'Teléfono',
  rutaBase: '/api/telefonos',
  esquema: 'personal_management',
  tabla: 'telefono',
  llavePrimaria: 'id',
  columnas: ['id', 'usuario_id', 'numero', 'tipo', 'activo'],
  ordenPorDefecto: 'id ASC',
  protegido: true,
  camposControlados: ['id'],
  campos: {
    usuario_id: {
      tipo: 'integer',
      requerido: true,
      enteroPositivo: true
    },
    numero: {
      tipo: 'telefono',
      requerido: true,
      maxLength: 20,
      mensajeTipo: 'El número telefónico debe tener entre 7 y 15 dígitos (puede iniciar con +)'
    },
    tipo: {
      tipo: 'string',
      requerido: true,
      maxLength: 10,
      valoresPermitidos: ['Celular', 'Fijo', 'Trabajo', 'Otro'],
      mensajeValores: 'El tipo debe ser Celular, Fijo, Trabajo u Otro'
    },
    activo: {
      tipo: 'smallintFlag',
      requerido: false
    }
  },
  mensajesError: {
    noEncontrado: 'Teléfono no encontrado',
    validacion: 'Datos inválidos para el teléfono'
  },
  hooks: {
    async beforeCreate(datos, { repository }) {
      await validarUsuarioActivo(repository, datos.usuario_id);
      return {
        ...datos,
        activo: datos.activo !== undefined ? datos.activo : 1
      };
    },
    async beforeUpdate(datos, { repository }) {
      if (datos.usuario_id !== undefined) {
        await validarUsuarioActivo(repository, datos.usuario_id);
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
          throw AppError.badRequest('Identificador de persona inválido', [
            { campo: 'usuarioId', mensaje: 'El parámetro usuarioId debe ser un entero positivo' }
          ]);
        }
        await validarUsuarioActivo(servicio.repository, usuarioId, 404);
        const telefonos = await servicio.listar({ usuario_id: usuarioId });
        return res.status(200).json(telefonos);
      }
    }
  ]
};

import { BaseModel } from '../core/models/BaseModel.js';

/**
 * Calcula la edad exacta en años cumplidos a partir de fecha_nacimiento (Date o YYYY-MM-DD).
 * @param {Date|string} fechaNacimiento
 * @returns {number|null}
 */
function calcularEdad(fechaNacimiento) {
  if (!fechaNacimiento) return null;

  let anio, mes, dia;
  if (fechaNacimiento instanceof Date) {
    anio = fechaNacimiento.getUTCFullYear();
    mes = fechaNacimiento.getUTCMonth() + 1;
    dia = fechaNacimiento.getUTCDate();
  } else {
    const partes = String(fechaNacimiento).slice(0, 10).split('-').map(Number);
    [anio, mes, dia] = partes;
  }

  if (!anio || !mes || !dia) return null;

  const hoy = new Date();
  let edad = hoy.getFullYear() - anio;
  const mesActual = hoy.getMonth() + 1;
  const diaActual = hoy.getDate();

  if (mesActual < mes || (mesActual === mes && diaActual < dia)) {
    edad -= 1;
  }
  return edad;
}

const recursoUsuario = {
  nombre: 'Persona',
  rutaBase: '/api/usuarios',
  esquema: 'personal_management',
  tabla: 'usuario',
  llavePrimaria: 'id',
  columnas: ['id', 'nombre', 'apellido', 'fecha_nacimiento', 'ciudad', 'estado'],
  ordenPorDefecto: 'id ASC',
  borradoLogico: {
    campo: 'estado',
    valorActivo: 1,
    valorInactivo: 0
  },
  camposControlados: ['estado', 'edad'],
  camposProtegidos: [],
  campos: {
    nombre: {
      tipo: 'string',
      requerido: true,
      maxLength: 100,
      mensajeRequerido: 'El nombre de la persona es obligatorio'
    },
    apellido: {
      tipo: 'string',
      requerido: true,
      maxLength: 100,
      mensajeRequerido: 'El apellido de la persona es obligatorio'
    },
    fecha_nacimiento: {
      tipo: 'date',
      requerido: true,
      noFutura: true,
      mensajeRequerido: 'La fecha de nacimiento es obligatoria',
      mensajeNoFutura: 'La fecha de nacimiento no puede ser futura'
    },
    ciudad: {
      tipo: 'string',
      requerido: true,
      maxLength: 100,
      mensajeRequerido: 'La ciudad es obligatoria'
    },
    estado: {
      tipo: 'smallintFlag',
      soloLectura: true
    }
  },
  camposCalculados: {
    edad: (datos) => calcularEdad(datos.fecha_nacimiento)
  },
  mensajesError: {
    noEncontrado: 'La persona solicitada no existe o fue eliminada'
  },
  mensajesExito: {
    eliminado: 'Persona eliminada lógicamente correctamente'
  },
  hooks: {
    async afterFindById(persona, { claves, repository }) {
      const [telefonos, perfiles] = await Promise.all([
        repository.query(
          `SELECT id, usuario_id, numero, tipo, activo
           FROM personal_management.telefono
           WHERE usuario_id = $1
           ORDER BY id ASC`,
          [claves]
        ),
        repository.query(
          `SELECT ps.red_social_id, ps.usuario_id, rs.nombre AS red_social_nombre, ps.url_perfil
           FROM personal_management.perfil_social ps
           INNER JOIN personal_management.red_social rs ON rs.id = ps.red_social_id
           WHERE ps.usuario_id = $1
           ORDER BY rs.nombre ASC`,
          [claves]
        )
      ]);

      return {
        ...persona,
        telefonos,
        perfiles_sociales: perfiles
      };
    }
  },
  rutasExtra: [
    {
      metodo: 'GET',
      ruta: '/completo',
      async handler(_req, res, _next, servicio) {
        const repo = servicio.repository;
        const [filasUsuarios, filasTelefonos, filasPerfiles] = await Promise.all([
          repo.findAll(),
          repo.query(
            `SELECT id, usuario_id, numero, tipo, activo
             FROM personal_management.telefono
             ORDER BY id ASC`
          ),
          repo.query(
            `SELECT ps.red_social_id, ps.usuario_id, rs.nombre AS red_social_nombre, ps.url_perfil
             FROM personal_management.perfil_social ps
             INNER JOIN personal_management.red_social rs ON rs.id = ps.red_social_id
             ORDER BY rs.nombre ASC`
          )
        ]);

        const telefonosPorUsuario = new Map();
        for (const tel of filasTelefonos) {
          if (!telefonosPorUsuario.has(tel.usuario_id)) {
            telefonosPorUsuario.set(tel.usuario_id, []);
          }
          telefonosPorUsuario.get(tel.usuario_id).push(tel);
        }

        const perfilesPorUsuario = new Map();
        for (const perfil of filasPerfiles) {
          if (!perfilesPorUsuario.has(perfil.usuario_id)) {
            perfilesPorUsuario.set(perfil.usuario_id, []);
          }
          perfilesPorUsuario.get(perfil.usuario_id).push(perfil);
        }

        const resultado = filasUsuarios.map((fila) => {
          const persona = new BaseModel(recursoUsuario, fila, { desdeBaseDatos: true }).toJSON();
          return {
            ...persona,
            telefonos: telefonosPorUsuario.get(persona.id) || [],
            perfiles_sociales: perfilesPorUsuario.get(persona.id) || []
          };
        });

        res.status(200).json(resultado);
      }
    }
  ]
};

export default recursoUsuario;

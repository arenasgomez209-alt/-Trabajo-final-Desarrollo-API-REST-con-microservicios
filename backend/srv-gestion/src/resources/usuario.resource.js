import { AppError } from '../core/errors/AppError.js';

/**
 * Calcula la edad en años cumplidos a partir de una fecha (Date o string YYYY-MM-DD).
 * @param {Date|string} fechaNacimiento
 * @returns {number|null}
 */
function calcularEdad(fechaNacimiento) {
  if (!fechaNacimiento) return null;

  let anioNac;
  let mesNac;
  let diaNac;

  if (fechaNacimiento instanceof Date) {
    anioNac = fechaNacimiento.getUTCFullYear();
    mesNac = fechaNacimiento.getUTCMonth() + 1;
    diaNac = fechaNacimiento.getUTCDate();
  } else {
    const [a, m, d] = String(fechaNacimiento).slice(0, 10).split('-').map(Number);
    anioNac = a;
    mesNac = m;
    diaNac = d;
  }

  const hoy = new Date();
  const anioHoy = hoy.getFullYear();
  const mesHoy = hoy.getMonth() + 1;
  const diaHoy = hoy.getDate();

  let edad = anioHoy - anioNac;
  if (mesHoy < mesNac || (mesHoy === mesNac && diaHoy < diaNac)) {
    edad -= 1;
  }
  return edad;
}

/**
 * Formatea una fecha Date o string a YYYY-MM-DD.
 * @param {Date|string} valor
 * @returns {string}
 */
function formatearFecha(valor) {
  if (valor instanceof Date) return valor.toISOString().slice(0, 10);
  return String(valor).slice(0, 10);
}

/**
 * Carga teléfonos y perfiles sociales agrupados por usuario_id en solo 2 consultas parametrizadas.
 */
async function cargarHijosPorUsuarios(repository, usuarioIds) {
  if (!usuarioIds.length) {
    return { telefonosPorUsuario: new Map(), perfilesPorUsuario: new Map() };
  }

  const placeholders = usuarioIds.map((_, i) => `$${i + 1}`).join(', ');

  const telefonos = await repository.query(
    `SELECT id, usuario_id, numero, tipo, activo
     FROM personal_management.telefono
     WHERE usuario_id IN (${placeholders})
     ORDER BY id ASC`,
    usuarioIds
  );

  const perfiles = await repository.query(
    `SELECT ps.red_social_id, ps.usuario_id, rs.nombre AS red_social, ps.url_perfil
     FROM personal_management.perfil_social ps
     INNER JOIN personal_management.red_social rs ON rs.id = ps.red_social_id
     WHERE ps.usuario_id IN (${placeholders})
     ORDER BY rs.nombre ASC`,
    usuarioIds
  );

  const telefonosPorUsuario = new Map();
  for (const tel of telefonos) {
    if (!telefonosPorUsuario.has(tel.usuario_id)) {
      telefonosPorUsuario.set(tel.usuario_id, []);
    }
    telefonosPorUsuario.get(tel.usuario_id).push(tel);
  }

  const perfilesPorUsuario = new Map();
  for (const perf of perfiles) {
    if (!perfilesPorUsuario.has(perf.usuario_id)) {
      perfilesPorUsuario.set(perf.usuario_id, []);
    }
    perfilesPorUsuario.get(perf.usuario_id).push(perf);
  }

  return { telefonosPorUsuario, perfilesPorUsuario };
}

export default {
  nombre: 'Persona',
  rutaBase: '/api/usuarios',
  esquema: 'personal_management',
  tabla: 'usuario',
  llavePrimaria: 'id',
  columnas: ['id', 'nombre', 'apellido', 'fecha_nacimiento', 'ciudad', 'estado'],
  ordenPorDefecto: 'id ASC',
  protegido: true,
  borradoLogico: {
    campo: 'estado',
    valorActivo: 1,
    valorInactivo: 0
  },
  camposControlados: ['id', 'estado', 'edad'],
  campos: {
    nombre: {
      tipo: 'string',
      requerido: true,
      maxLength: 100
    },
    apellido: {
      tipo: 'string',
      requerido: true,
      maxLength: 100
    },
    fecha_nacimiento: {
      tipo: 'date',
      requerido: true,
      noFutura: true,
      mensajeNoFutura: 'La fecha de nacimiento no puede ser futura'
    },
    ciudad: {
      tipo: 'string',
      requerido: true,
      maxLength: 100
    },
    estado: {
      tipo: 'smallintFlag',
      soloLectura: true
    }
  },
  camposCalculados: {
    fecha_nacimiento: (datos) => formatearFecha(datos.fecha_nacimiento),
    edad: (datos) => calcularEdad(datos.fecha_nacimiento)
  },
  mensajesError: {
    noEncontrado: 'Persona no encontrada',
    validacion: 'Datos inválidos para el registro de persona'
  },
  mensajesExito: {
    eliminado: 'Persona eliminada lógicamente (estado = 0)'
  },
  hooks: {
    async afterFindById(persona, { repository }) {
      const { telefonosPorUsuario, perfilesPorUsuario } = await cargarHijosPorUsuarios(
        repository,
        [persona.id]
      );
      return {
        ...persona,
        telefonos: telefonosPorUsuario.get(persona.id) || [],
        perfiles: perfilesPorUsuario.get(persona.id) || []
      };
    }
  },
  rutasExtra: [
    {
      metodo: 'GET',
      ruta: '/completo',
      /**
       * Devuelve todas las personas activas con sus teléfonos y perfiles sociales juntos.
       * Consumido por srv-reportes vía HTTPS.
       */
      async handler(_req, res, _next, servicio) {
        const personas = await servicio.listar();
        if (personas.length === 0) {
          return res.status(200).json([]);
        }
        const ids = personas.map((p) => p.id);
        const { telefonosPorUsuario, perfilesPorUsuario } = await cargarHijosPorUsuarios(
          servicio.repository,
          ids
        );
        const completo = personas.map((p) => ({
          ...p,
          telefonos: telefonosPorUsuario.get(p.id) || [],
          perfiles: perfilesPorUsuario.get(p.id) || []
        }));
        return res.status(200).json(completo);
      }
    }
  ]
};

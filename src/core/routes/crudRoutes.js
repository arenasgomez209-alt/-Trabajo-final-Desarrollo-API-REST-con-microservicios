import { Router } from 'express';

/**
 * Construye el sufijo de ruta para llaves simples (/:id) o compuestas (/:redSocialId/:usuarioId).
 * @param {object} definicion
 * @returns {string}
 */
function construirRutaClave(definicion) {
  const pk = definicion.llavePrimaria || 'id';
  if (!Array.isArray(pk)) {
    const param = definicion.parametroRuta || 'id';
    return `/:${param}`;
  }
  const mapa = definicion.parametrosRuta || {};
  return pk.map((col) => `/:${mapa[col] || col}`).join('');
}

/**
 * Genera automáticamente las rutas REST estándar y rutas personalizadas de un recurso.
 * @param {object} definicion
 * @param {import('../services/BaseService.js').BaseService} servicio
 * @param {import('../controllers/BaseController.js').BaseController} controlador
 * @param {Function} [middlewareAuth]
 * @returns {import('express').Router}
 */
export function crearRutasCrud(definicion, servicio, controlador, middlewareAuth) {
  const router = Router();

  if (definicion.protegido !== false && typeof middlewareAuth === 'function') {
    router.use(middlewareAuth);
  }

  // Las rutas extra van primero para que rutas como /completo o /usuario/:usuarioId no choquen con /:id
  if (Array.isArray(definicion.rutasExtra)) {
    for (const extra of definicion.rutasExtra) {
      const metodo = extra.metodo.toLowerCase();
      router[metodo](extra.ruta, async (req, res, next) => {
        try {
          await extra.handler(req, res, next, servicio);
        } catch (err) {
          next(err);
        }
      });
    }
  }

  const operaciones = new Set(
    definicion.operacionesPermitidas || ['listar', 'obtenerPorId', 'crear', 'actualizar', 'eliminar']
  );
  const rutaClave = construirRutaClave(definicion);

  if (operaciones.has('listar')) {
    router.get('/', controlador.listar);
  }
  if (operaciones.has('obtenerPorId')) {
    router.get(rutaClave, controlador.obtenerPorId);
  }
  if (operaciones.has('crear')) {
    router.post('/', controlador.crear);
  }
  if (operaciones.has('actualizar')) {
    router.put(rutaClave, controlador.actualizar);
  }
  if (operaciones.has('eliminar')) {
    router.delete(rutaClave, controlador.eliminar);
  }

  return router;
}

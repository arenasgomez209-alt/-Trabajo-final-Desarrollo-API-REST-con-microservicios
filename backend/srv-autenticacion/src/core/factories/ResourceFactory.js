import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { BaseRepository } from '../repositories/BaseRepository.js';
import { BaseService } from '../services/BaseService.js';
import { BaseController } from '../controllers/BaseController.js';
import { crearRutasCrud } from '../routes/crudRoutes.js';
import { logger } from '../utils/logger.js';

/**
 * Fábrica de recursos (patrón Factory Method).
 * Descubre automáticamente todos los archivos *.resource.js en la carpeta indicada,
 * instancia su repositorio, servicio, controlador y monta sus rutas en Express.
 */
export class ResourceFactory {
  /**
   * Crea las piezas CRUD de un recurso a partir de su configuración declarativa.
   * @param {object} definicion
   * @param {Function} middlewareAuth
   */
  static crearRecurso(definicion, middlewareAuth) {
    const RepositorioClase = definicion.repositorioClase || BaseRepository;
    const ServicioClase = definicion.servicioClase || BaseService;
    const ControladorClase = definicion.controladorClase || BaseController;

    const repository = new RepositorioClase(definicion);
    const service = new ServicioClase(definicion, repository, definicion.hooks || {});
    const controller = new ControladorClase(service, definicion);
    const router = crearRutasCrud(definicion, service, controller, middlewareAuth);

    return { definicion, repository, service, controller, router };
  }

  /**
   * Carga todos los archivos *.resource.js de una carpeta y los registra en la app de Express.
   * @param {import('express').Express} app
   * @param {string} carpetaRecursos Ruta absoluta a src/resources
   * @param {Function} middlewareAuth
   */
  static async montarRecursosDesdeCarpeta(app, carpetaRecursos, middlewareAuth) {
    if (!fs.existsSync(carpetaRecursos)) {
      logger.warn('Carpeta de recursos no encontrada', { carpetaRecursos });
      return [];
    }

    const archivos = fs
      .readdirSync(carpetaRecursos)
      .filter((nombre) => nombre.endsWith('.resource.js'))
      .sort();

    const montados = [];
    for (const archivo of archivos) {
      const rutaArchivo = path.join(carpetaRecursos, archivo);
      const modulo = await import(pathToFileURL(rutaArchivo).href);
      const definicion = modulo.default || modulo.recurso;

      if (!definicion || !definicion.rutaBase) {
        throw new Error(`El archivo de recurso "${archivo}" debe exportar una definición con "rutaBase".`);
      }

      const recurso = ResourceFactory.crearRecurso(definicion, middlewareAuth);
      app.use(definicion.rutaBase, recurso.router);
      montados.push(definicion.rutaBase);
      logger.info('Recurso montado automáticamente', {
        archivo,
        rutaBase: definicion.rutaBase,
        tabla: `${definicion.esquema}.${definicion.tabla}`
      });
    }

    return montados;
  }
}

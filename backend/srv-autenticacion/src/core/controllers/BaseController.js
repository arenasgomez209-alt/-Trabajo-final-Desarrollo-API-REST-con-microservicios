/**
 * Controlador REST genérico. No contiene SQL y delega toda la lógica al servicio.
 */
export class BaseController {
  #service;
  #definicion;

  /**
   * @param {import('../services/BaseService.js').BaseService} service
   * @param {object} definicion
   */
  constructor(service, definicion) {
    this.#service = service;
    this.#definicion = definicion;

    this.listar = this.listar.bind(this);
    this.obtenerPorId = this.obtenerPorId.bind(this);
    this.crear = this.crear.bind(this);
    this.actualizar = this.actualizar.bind(this);
    this.eliminar = this.eliminar.bind(this);
  }

  #extraerClaves(req) {
    const pk = this.#definicion.llavePrimaria || 'id';
    if (!Array.isArray(pk)) {
      const paramNombre = this.#definicion.parametroRuta || 'id';
      return req.params[paramNombre];
    }

    const claves = {};
    const mapa = this.#definicion.parametrosRuta || {};
    for (const col of pk) {
      const paramNombre = mapa[col] || col;
      claves[col] = req.params[paramNombre];
    }
    return claves;
  }

  async listar(req, res, next) {
    try {
      const datos = await this.#service.listar({}, { usuario: req.usuario, query: req.query });
      res.status(200).json(datos);
    } catch (err) {
      next(err);
    }
  }

  async obtenerPorId(req, res, next) {
    try {
      const claves = this.#extraerClaves(req);
      const dato = await this.#service.obtenerPorId(claves, { usuario: req.usuario });
      res.status(200).json(dato);
    } catch (err) {
      next(err);
    }
  }

  async crear(req, res, next) {
    try {
      const creado = await this.#service.crear(req.body, { usuario: req.usuario });
      res.status(201).json(creado);
    } catch (err) {
      next(err);
    }
  }

  async actualizar(req, res, next) {
    try {
      const claves = this.#extraerClaves(req);
      const actualizado = await this.#service.actualizar(claves, req.body, { usuario: req.usuario });
      res.status(200).json(actualizado);
    } catch (err) {
      next(err);
    }
  }

  async eliminar(req, res, next) {
    try {
      const claves = this.#extraerClaves(req);
      const eliminado = await this.#service.eliminar(claves, { usuario: req.usuario });
      res.status(200).json({
        mensaje: this.#definicion.mensajesExito?.eliminado || `${this.#definicion.nombre} eliminado correctamente`,
        registro: eliminado
      });
    } catch (err) {
      next(err);
    }
  }
}

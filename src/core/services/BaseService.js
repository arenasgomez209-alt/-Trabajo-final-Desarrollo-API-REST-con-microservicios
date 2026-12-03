import { AppError } from '../errors/AppError.js';
import { BaseModel } from '../models/BaseModel.js';

/**
 * Servicio genérico CRUD con hooks de ciclo de vida (beforeCreate, afterCreate, etc.).
 * Cada recurso puede declarar hooks propios sin tocar el núcleo.
 */
export class BaseService {
  #definicion;
  #repository;
  #hooks;

  /**
   * @param {object} definicion Configuración del recurso
   * @param {import('../repositories/BaseRepository.js').BaseRepository} repository
   * @param {object} [hooks={}]
   */
  constructor(definicion, repository, hooks = {}) {
    this.#definicion = definicion;
    this.#repository = repository;
    this.#hooks = hooks || {};
  }

  get definicion() {
    return this.#definicion;
  }

  get repository() {
    return this.#repository;
  }

  #validarYNormalizarClaves(clavesBrutas) {
    const pks = this.#repository.llavesPrimarias;
    if (pks.length === 1) {
      const col = pks[0];
      const bruto = typeof clavesBrutas === 'object' && clavesBrutas !== null ? clavesBrutas[col] : clavesBrutas;
      const num = Number(bruto);
      if (!Number.isInteger(num) || num <= 0) {
        throw AppError.badRequest('Identificador inválido', [
          { campo: col, mensaje: `El identificador "${col}" debe ser un entero positivo` }
        ]);
      }
      return num;
    }

    const resultado = {};
    const errores = [];
    for (const col of pks) {
      const num = Number(clavesBrutas?.[col]);
      if (!Number.isInteger(num) || num <= 0) {
        errores.push({ campo: col, mensaje: `El identificador "${col}" debe ser un entero positivo` });
      } else {
        resultado[col] = num;
      }
    }
    if (errores.length > 0) {
      throw AppError.badRequest('Identificadores inválidos', errores);
    }
    return resultado;
  }

  #serializarFila(fila) {
    if (!fila) return null;
    const Modelo = this.#definicion.modeloClase || BaseModel;
    return new Modelo(this.#definicion, fila, { desdeBaseDatos: true }).toJSON();
  }

  async listar(filtros = {}, contexto = {}) {
    const filas = await this.#repository.findAll(filtros);
    let resultado = filas.map((f) => this.#serializarFila(f));
    if (typeof this.#hooks.afterFind === 'function') {
      resultado = await this.#hooks.afterFind(resultado, { filtros, contexto, repository: this.#repository });
    }
    return resultado;
  }

  async obtenerPorId(clavesBrutas, contexto = {}) {
    const claves = this.#validarYNormalizarClaves(clavesBrutas);
    const fila = await this.#repository.findById(claves);
    if (!fila) {
      throw AppError.notFound(
        this.#definicion.mensajesError?.noEncontrado || `${this.#definicion.nombre} no encontrado`
      );
    }
    let resultado = this.#serializarFila(fila);
    if (typeof this.#hooks.afterFindById === 'function') {
      resultado = await this.#hooks.afterFindById(resultado, {
        claves,
        contexto,
        repository: this.#repository
      });
    }
    return resultado;
  }

  async crear(payload, contexto = {}) {
    const Modelo = this.#definicion.modeloClase || BaseModel;
    const modelo = new Modelo(this.#definicion, payload, { esActualizacion: false });
    let datosPersistir = modelo.toPersistence();

    if (typeof this.#hooks.beforeCreate === 'function') {
      const modificado = await this.#hooks.beforeCreate(datosPersistir, {
        payload,
        contexto,
        repository: this.#repository
      });
      if (modificado) datosPersistir = modificado;
    }

    const creada = await this.#repository.create(datosPersistir);
    let resultado = this.#serializarFila(creada);

    if (typeof this.#hooks.afterCreate === 'function') {
      const modificado = await this.#hooks.afterCreate(resultado, {
        payload,
        contexto,
        repository: this.#repository
      });
      if (modificado) resultado = modificado;
    }

    return resultado;
  }

  async actualizar(clavesBrutas, payload, contexto = {}) {
    const claves = this.#validarYNormalizarClaves(clavesBrutas);
    const existente = await this.#repository.findById(claves);
    if (!existente) {
      throw AppError.notFound(
        this.#definicion.mensajesError?.noEncontrado || `${this.#definicion.nombre} no encontrado`
      );
    }

    const Modelo = this.#definicion.modeloClase || BaseModel;
    const modelo = new Modelo(this.#definicion, payload, { esActualizacion: true });
    let datosPersistir = modelo.toPersistence();

    if (typeof this.#hooks.beforeUpdate === 'function') {
      const modificado = await this.#hooks.beforeUpdate(datosPersistir, {
        claves,
        existente,
        payload,
        contexto,
        repository: this.#repository
      });
      if (modificado) datosPersistir = modificado;
    }

    const actualizada = await this.#repository.update(claves, datosPersistir);
    let resultado = this.#serializarFila(actualizada);

    if (typeof this.#hooks.afterUpdate === 'function') {
      const modificado = await this.#hooks.afterUpdate(resultado, {
        claves,
        contexto,
        repository: this.#repository
      });
      if (modificado) resultado = modificado;
    }

    return resultado;
  }

  async eliminar(clavesBrutas, contexto = {}) {
    const claves = this.#validarYNormalizarClaves(clavesBrutas);
    const existente = await this.#repository.findById(claves);
    if (!existente) {
      throw AppError.notFound(
        this.#definicion.mensajesError?.noEncontrado || `${this.#definicion.nombre} no encontrado`
      );
    }

    if (typeof this.#hooks.beforeDelete === 'function') {
      await this.#hooks.beforeDelete(claves, {
        existente,
        contexto,
        repository: this.#repository
      });
    }

    const eliminada = await this.#repository.delete(claves);
    let resultado = this.#serializarFila(eliminada);

    if (typeof this.#hooks.afterDelete === 'function') {
      const modificado = await this.#hooks.afterDelete(resultado, {
        claves,
        contexto,
        repository: this.#repository
      });
      if (modificado) resultado = modificado;
    }

    return resultado;
  }
}

import { getDb } from '../config/db.js';

const IDENTIFICADOR_SQL_REGEX = /^[a-z_][a-z0-9_]*$/;

function validarIdentificador(nombre, tipo) {
  if (!IDENTIFICADOR_SQL_REGEX.test(nombre)) {
    throw new Error(`Identificador SQL inválido para ${tipo}: "${nombre}"`);
  }
  return nombre;
}

/**
 * Repositorio genérico parametrizado para PostgreSQL.
 * Aísla todas las consultas SQL (patrón Repository) y se configura por metadatos del recurso.
 */
export class BaseRepository {
  #definicion;
  #db;
  #tablaCompleta;
  #llavesPrimarias;

  /**
   * @param {object} definicion Configuración del recurso (esquema, tabla, llavePrimaria, columnas, borradoLogico)
   * @param {import('postgres').Sql} [db] Instancia de conexión (opcional, por defecto Singleton getDb())
   */
  constructor(definicion, db = getDb()) {
    this.#definicion = definicion;
    this.#db = db;

    const esquema = validarIdentificador(definicion.esquema, 'esquema');
    const tabla = validarIdentificador(definicion.tabla, 'tabla');
    this.#tablaCompleta = `${esquema}.${tabla}`;

    const pk = definicion.llavePrimaria || 'id';
    this.#llavesPrimarias = (Array.isArray(pk) ? pk : [pk]).map((col) =>
      validarIdentificador(col, 'llavePrimaria')
    );

    for (const col of definicion.columnas || []) {
      validarIdentificador(col, 'columna');
    }
  }

  get db() {
    return this.#db;
  }

  get tablaCompleta() {
    return this.#tablaCompleta;
  }

  get llavesPrimarias() {
    return [...this.#llavesPrimarias];
  }

  #construirWherePk(claves, offsetParam = 1) {
    const valores = [];
    const condiciones = [];
    let idx = offsetParam;

    for (const col of this.#llavesPrimarias) {
      const val = typeof claves === 'object' && claves !== null ? claves[col] : claves;
      condiciones.push(`${col} = $${idx++}`);
      valores.push(val);
    }

    return {
      clausula: condiciones.join(' AND '),
      valores,
      siguienteIndice: idx
    };
  }

  #clausulaActivo(incluirInactivos = false) {
    const logico = this.#definicion.borradoLogico;
    if (!logico || incluirInactivos) return null;
    const campo = validarIdentificador(logico.campo, 'borradoLogico.campo');
    return { campo, valorActivo: logico.valorActivo, valorInactivo: logico.valorInactivo };
  }

  /**
   * Lista registros aplicando filtros parametrizados y borrado lógico si aplica.
   * @param {object} [filtros={}]
   * @param {object} [opciones={}]
   */
  async findAll(filtros = {}, opciones = {}) {
    const columnas = (this.#definicion.columnas || ['*']).join(', ');
    const condiciones = [];
    const params = [];
    let idx = 1;

    const activo = this.#clausulaActivo(opciones.incluirInactivos);
    if (activo) {
      condiciones.push(`${activo.campo} = $${idx++}`);
      params.push(activo.valorActivo);
    }

    for (const [col, val] of Object.entries(filtros || {})) {
      if (val === undefined) continue;
      validarIdentificador(col, 'filtro');
      condiciones.push(`${col} = $${idx++}`);
      params.push(val);
    }

    const whereSql = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
    const orden = this.#definicion.ordenPorDefecto
      ? `ORDER BY ${this.#definicion.ordenPorDefecto}`
      : `ORDER BY ${this.#llavesPrimarias.join(', ')} ASC`;

    const sql = `SELECT ${columnas} FROM ${this.#tablaCompleta} ${whereSql} ${orden}`;
    return this.#db.unsafe(sql, params);
  }

  /**
   * Obtiene un registro por llave primaria simple o compuesta.
   * @param {number|string|object} claves
   * @param {object} [opciones={}]
   */
  async findById(claves, opciones = {}) {
    const columnas = (this.#definicion.columnas || ['*']).join(', ');
    const { clausula, valores, siguienteIndice } = this.#construirWherePk(claves, 1);
    const condiciones = [clausula];
    const params = [...valores];

    const activo = this.#clausulaActivo(opciones.incluirInactivos);
    if (activo) {
      condiciones.push(`${activo.campo} = $${siguienteIndice}`);
      params.push(activo.valorActivo);
    }

    const sql = `SELECT ${columnas} FROM ${this.#tablaCompleta} WHERE ${condiciones.join(' AND ')} LIMIT 1`;
    const filas = await this.#db.unsafe(sql, params);
    return filas[0] || null;
  }

  /**
   * Busca registros por una columna específica usando parámetros.
   * @param {string} campo
   * @param {*} valor
   * @param {object} [opciones={}]
   */
  async findByField(campo, valor, opciones = {}) {
    validarIdentificador(campo, 'campo');
    return this.findAll({ [campo]: valor }, opciones);
  }

  /**
   * Inserta un registro usando INSERT ... RETURNING *.
   * @param {object} datos
   */
  async create(datos) {
    const entradas = Object.entries(datos).filter(([, v]) => v !== undefined);
    const cols = entradas.map(([col]) => validarIdentificador(col, 'columna'));
    const params = entradas.map(([, val]) => val);
    const placeholders = cols.map((_, i) => `$${i + 1}`);

    const sql = `INSERT INTO ${this.#tablaCompleta} (${cols.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`;
    const filas = await this.#db.unsafe(sql, params);
    return filas[0];
  }

  /**
   * Actualiza un registro por llave primaria usando UPDATE ... RETURNING *.
   * @param {number|string|object} claves
   * @param {object} datos
   */
  async update(claves, datos) {
    const entradas = Object.entries(datos).filter(([, v]) => v !== undefined);
    if (entradas.length === 0) {
      return this.findById(claves);
    }

    const sets = [];
    const params = [];
    let idx = 1;

    for (const [col, val] of entradas) {
      validarIdentificador(col, 'columna');
      sets.push(`${col} = $${idx++}`);
      params.push(val);
    }

    const wherePk = this.#construirWherePk(claves, idx);
    params.push(...wherePk.valores);

    const condiciones = [wherePk.clausula];
    const activo = this.#clausulaActivo(false);
    if (activo) {
      condiciones.push(`${activo.campo} = $${wherePk.siguienteIndice}`);
      params.push(activo.valorActivo);
    }

    const sql = `UPDATE ${this.#tablaCompleta} SET ${sets.join(', ')} WHERE ${condiciones.join(' AND ')} RETURNING *`;
    const filas = await this.#db.unsafe(sql, params);
    return filas[0] || null;
  }

  /**
   * Elimina lógica o físicamente un registro según la configuración del recurso.
   * @param {number|string|object} claves
   */
  async delete(claves) {
    const activo = this.#clausulaActivo(false);

    if (activo) {
      const wherePk = this.#construirWherePk(claves, 2);
      const params = [activo.valorInactivo, ...wherePk.valores, activo.valorActivo];
      const sql = `UPDATE ${this.#tablaCompleta} SET ${activo.campo} = $1 WHERE ${wherePk.clausula} AND ${activo.campo} = $${wherePk.siguienteIndice} RETURNING *`;
      const filas = await this.#db.unsafe(sql, params);
      return filas[0] || null;
    }

    const wherePk = this.#construirWherePk(claves, 1);
    const sql = `DELETE FROM ${this.#tablaCompleta} WHERE ${wherePk.clausula} RETURNING *`;
    const filas = await this.#db.unsafe(sql, wherePk.valores);
    return filas[0] || null;
  }

  /**
   * Ejecuta una consulta parametrizada auxiliar.
   * @param {string} sqlText
   * @param {Array} [params=[]]
   */
  async query(sqlText, params = []) {
    return this.#db.unsafe(sqlText, params);
  }
}

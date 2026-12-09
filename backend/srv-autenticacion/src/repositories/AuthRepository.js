import { BaseRepository } from '../core/repositories/BaseRepository.js';
import cuentaDefinicion from '../resources/cuenta.resource.js';

/**
 * Repositorio de autenticación (patrón Repository).
 * Aísla todas las consultas parametrizadas al esquema `authentication`.
 */
export class AuthRepository {
  #cuentaRepo;

  constructor() {
    this.#cuentaRepo = new BaseRepository(cuentaDefinicion);
  }

  async buscarCuentaPorCorreo(correo) {
    const filas = await this.#cuentaRepo.query(
      `SELECT id, correo, nombre, password_hash, verificada, creado_en
       FROM authentication.cuenta
       WHERE LOWER(correo) = LOWER($1)
       LIMIT 1`,
      [correo]
    );
    return filas[0] || null;
  }

  async buscarCuentaPorId(id) {
    return this.#cuentaRepo.findById(id);
  }

  async crearCuenta({ correo, nombre, password_hash = null, verificada = false }) {
    return this.#cuentaRepo.create({
      correo,
      nombre,
      password_hash,
      verificada
    });
  }

  async marcarCuentaVerificada(cuentaId) {
    const filas = await this.#cuentaRepo.query(
      `UPDATE authentication.cuenta
       SET verificada = TRUE
       WHERE id = $1
       RETURNING id, correo, nombre, password_hash, verificada, creado_en`,
      [cuentaId]
    );
    return filas[0] || null;
  }

  async anularPasswordYVerificar(cuentaId) {
    const filas = await this.#cuentaRepo.query(
      `UPDATE authentication.cuenta
       SET password_hash = NULL, verificada = TRUE
       WHERE id = $1
       RETURNING id, correo, nombre, password_hash, verificada, creado_en`,
      [cuentaId]
    );
    return filas[0] || null;
  }

  async buscarIdentidad(proveedor, proveedorUid) {
    const filas = await this.#cuentaRepo.query(
      `SELECT id, cuenta_id, proveedor, proveedor_uid, creado_en
       FROM authentication.identidad_proveedor
       WHERE proveedor = $1 AND proveedor_uid = $2
       LIMIT 1`,
      [proveedor, String(proveedorUid)]
    );
    return filas[0] || null;
  }

  async listarProveedoresDeCuenta(cuentaId) {
    const filas = await this.#cuentaRepo.query(
      `SELECT proveedor, creado_en
       FROM authentication.identidad_proveedor
       WHERE cuenta_id = $1
       ORDER BY proveedor ASC`,
      [cuentaId]
    );
    return filas;
  }

  async vincularIdentidad(cuentaId, proveedor, proveedorUid) {
    const filas = await this.#cuentaRepo.query(
      `INSERT INTO authentication.identidad_proveedor (cuenta_id, proveedor, proveedor_uid)
       VALUES ($1, $2, $3)
       ON CONFLICT (proveedor, proveedor_uid) DO NOTHING
       RETURNING id, cuenta_id, proveedor, proveedor_uid, creado_en`,
      [cuentaId, proveedor, String(proveedorUid)]
    );
    return filas[0] || null;
  }

  async invalidarVerificacionesPendientes(cuentaId) {
    await this.#cuentaRepo.query(
      `UPDATE authentication.codigo_verificacion
       SET usado = TRUE
       WHERE cuenta_id = $1 AND usado = FALSE`,
      [cuentaId]
    );
  }

  async crearCodigoVerificacion({ cuentaId, tipo, hashCodigo, expiraEn }) {
    const filas = await this.#cuentaRepo.query(
      `INSERT INTO authentication.codigo_verificacion (cuenta_id, tipo, hash_codigo, expira_en)
       VALUES ($1, $2, $3, $4)
       RETURNING id, cuenta_id, tipo, expira_en, usado, intentos`,
      [cuentaId, tipo, hashCodigo, expiraEn]
    );
    return filas[0];
  }

  async obtenerUltimoCodigoVerificacionActivo(cuentaId) {
    const filas = await this.#cuentaRepo.query(
      `SELECT id, cuenta_id, tipo, hash_codigo, intentos, expira_en, usado
       FROM authentication.codigo_verificacion
       WHERE cuenta_id = $1 AND tipo = 'codigo' AND usado = FALSE
       ORDER BY creado_en DESC, id DESC
       LIMIT 1`,
      [cuentaId]
    );
    return filas[0] || null;
  }

  async incrementarIntentosVerificacion(id) {
    const filas = await this.#cuentaRepo.query(
      `UPDATE authentication.codigo_verificacion
       SET intentos = intentos + 1,
           usado = CASE WHEN intentos + 1 >= 5 THEN TRUE ELSE usado END
       WHERE id = $1
       RETURNING id, intentos, usado`,
      [id]
    );
    return filas[0] || null;
  }

  async buscarEnlaceVerificacionActivo(hashCodigo) {
    const filas = await this.#cuentaRepo.query(
      `SELECT id, cuenta_id, tipo, hash_codigo, expira_en, usado
       FROM authentication.codigo_verificacion
       WHERE tipo = 'enlace' AND hash_codigo = $1 AND usado = FALSE AND expira_en > NOW()
       LIMIT 1`,
      [hashCodigo]
    );
    return filas[0] || null;
  }

  async guardarOAuthState(state, proveedor, expiraEn) {
    const filas = await this.#cuentaRepo.query(
      `INSERT INTO authentication.oauth_state (state, proveedor, expira_en)
       VALUES ($1, $2, $3)
       RETURNING id, state, proveedor, expira_en`,
      [state, proveedor, expiraEn]
    );
    return filas[0];
  }

  async consumirOAuthState(state, proveedor) {
    const filas = await this.#cuentaRepo.query(
      `UPDATE authentication.oauth_state
       SET usado = TRUE
       WHERE state = $1 AND proveedor = $2 AND usado = FALSE AND expira_en > NOW()
       RETURNING id, state, proveedor`,
      [state, proveedor]
    );
    return filas[0] || null;
  }

  async crearCodigoOAuth(cuentaId, hashCodigo, expiraEn) {
    const filas = await this.#cuentaRepo.query(
      `INSERT INTO authentication.codigo_oauth (cuenta_id, hash_codigo, expira_en)
       VALUES ($1, $2, $3)
       RETURNING id, cuenta_id, expira_en`,
      [cuentaId, hashCodigo, expiraEn]
    );
    return filas[0];
  }

  async consumirCodigoOAuth(hashCodigo) {
    const filas = await this.#cuentaRepo.query(
      `UPDATE authentication.codigo_oauth
       SET usado = TRUE
       WHERE hash_codigo = $1 AND usado = FALSE AND expira_en > NOW()
       RETURNING id, cuenta_id`,
      [hashCodigo]
    );
    return filas[0] || null;
  }
}

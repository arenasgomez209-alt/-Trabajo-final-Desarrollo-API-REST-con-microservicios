import { AppError } from '../errors/AppError.js';

/**
 * Verifica que una cadena tenga formato YYYY-MM-DD y corresponda a una fecha real del calendario.
 * @param {string} valor
 * @returns {boolean}
 */
function esFechaCalendarioReal(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }
  const [anioStr, mesStr, diaStr] = valor.split('-');
  const anio = Number(anioStr);
  const mes = Number(mesStr);
  const dia = Number(diaStr);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
  );
}

/**
 * Obtiene la fecha de hoy en formato YYYY-MM-DD (zona horaria local del servidor).
 * @returns {string}
 */
function obtenerFechaHoyIso() {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

/**
 * Modelo genérico del dominio con campos privados (#), validación declarativa por getters/setters
 * y serialización segura que oculta campos protegidos.
 * No contiene nombres de tablas ni reglas específicas de ningún dominio.
 */
export class BaseModel {
  #definicion;
  #datos = {};

  /**
   * @param {object} definicion Configuración declarativa del recurso
   * @param {object} [datosIniciales={}] Datos de entrada o fila de base de datos
   * @param {object} [opciones={}]
   * @param {boolean} [opciones.esActualizacion=false] Si true, solo valida los campos presentes
   * @param {boolean} [opciones.desdeBaseDatos=false] Si true, hidrata directo desde BD sin validar entrada cliente
   */
  constructor(definicion, datosIniciales = {}, opciones = {}) {
    if (!definicion || !definicion.campos) {
      throw new Error('BaseModel requiere una definición de recurso con la propiedad "campos".');
    }
    this.#definicion = definicion;

    if (opciones.desdeBaseDatos) {
      for (const [clave, valor] of Object.entries(datosIniciales || {})) {
        this.#datos[clave] = valor;
      }
      return;
    }

    this.#cargarYValidarEntrada(datosIniciales || {}, Boolean(opciones.esActualizacion));
  }

  #mensaje(claveMensaje, respaldo) {
    return this.#definicion.mensajesError?.[claveMensaje] || respaldo;
  }

  #cargarYValidarEntrada(entrada, esActualizacion) {
    const errores = [];
    const controlados = new Set(this.#definicion.camposControlados || []);

    for (const [nombreCampo, regla] of Object.entries(this.#definicion.campos)) {
      if (controlados.has(nombreCampo) || regla.soloLectura) {
        continue;
      }

      const tieneValor = Object.prototype.hasOwnProperty.call(entrada, nombreCampo);
      const valorBruto = tieneValor ? entrada[nombreCampo] : undefined;

      if (!tieneValor || valorBruto === undefined || valorBruto === null || valorBruto === '') {
        if (!esActualizacion && regla.requerido) {
          const msg =
            regla.mensajeRequerido ||
            this.#mensaje('requerido', `El campo "${nombreCampo}" es obligatorio`);
          errores.push({ campo: nombreCampo, mensaje: msg });
        }
        continue;
      }

      try {
        this.set(nombreCampo, valorBruto);
      } catch (err) {
        errores.push({ campo: nombreCampo, mensaje: err.message });
      }
    }

    if (esActualizacion && Object.keys(this.#datos).length === 0 && errores.length === 0) {
      errores.push({
        campo: 'cuerpo',
        mensaje: this.#mensaje('sinCamposActualizar', 'Debe enviar al menos un campo válido para actualizar')
      });
    }

    if (errores.length > 0) {
      throw AppError.badRequest(
        this.#mensaje('validacion', 'Error de validación en los datos enviados'),
        errores
      );
    }
  }

  /**
   * Obtiene el valor encapsulado de un campo.
   * @param {string} campo
   */
  get(campo) {
    return this.#datos[campo];
  }

  /**
   * Valida, normaliza y asigna el valor de un campo según la configuración del recurso.
   * @param {string} campo
   * @param {*} valorBruto
   */
  set(campo, valorBruto) {
    const regla = this.#definicion.campos[campo];
    if (!regla) {
      throw new Error(`Campo "${campo}" no definido en el recurso`);
    }

    let valor = valorBruto;

    if (typeof valor === 'string' && regla.recortar !== false && regla.tipo !== 'password') {
      valor = valor.trim();
    }

    valor = this.#validarYNormalizarTipo(campo, valor, regla);

    if (regla.minLength !== undefined && typeof valor === 'string' && valor.length < regla.minLength) {
      throw new Error(
        regla.mensajeLongitud ||
          `El campo "${campo}" debe tener al menos ${regla.minLength} caracteres`
      );
    }

    if (regla.maxLength !== undefined && typeof valor === 'string' && valor.length > regla.maxLength) {
      throw new Error(
        regla.mensajeLongitud ||
          `El campo "${campo}" no puede superar ${regla.maxLength} caracteres`
      );
    }

    if (Array.isArray(regla.valoresPermitidos) && !regla.valoresPermitidos.includes(valor)) {
      throw new Error(
        regla.mensajeValores ||
          `El campo "${campo}" debe ser uno de: ${regla.valoresPermitidos.join(', ')}`
      );
    }

    if (typeof regla.validadorPersonalizado === 'function') {
      const errorCustom = regla.validadorPersonalizado(valor, this.#datos);
      if (errorCustom) {
        throw new Error(errorCustom);
      }
    }

    this.#datos[campo] = valor;
  }

  #validarYNormalizarTipo(campo, valor, regla) {
    switch (regla.tipo) {
      case 'string': {
        if (typeof valor !== 'string' || valor.length === 0) {
          throw new Error(regla.mensajeTipo || `El campo "${campo}" debe ser un texto válido`);
        }
        return valor;
      }
      case 'email': {
        if (typeof valor !== 'string') {
          throw new Error(regla.mensajeTipo || `El campo "${campo}" debe ser un correo electrónico válido`);
        }
        if (/\s/.test(valor)) {
          throw new Error(regla.mensajeTipo || `El campo "${campo}" no puede contener espacios`);
        }
        const normalizado = valor.toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizado)) {
          throw new Error(regla.mensajeTipo || `El campo "${campo}" no tiene un formato de correo válido`);
        }
        return normalizado;
      }
      case 'password': {
        if (typeof valor !== 'string') {
          throw new Error(regla.mensajeTipo || `El campo "${campo}" debe ser una contraseña válida`);
        }
        if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(valor)) {
          throw new Error(
            regla.mensajeTipo ||
              `El campo "${campo}" debe tener mínimo 8 caracteres, con mayúscula, minúscula y número`
          );
        }
        return valor;
      }
      case 'url': {
        if (typeof valor !== 'string' || !/^https?:\/\/.+/i.test(valor)) {
          throw new Error(
            regla.mensajeTipo || `El campo "${campo}" debe empezar por http:// o https://`
          );
        }
        try {
          // Verifica que sea una URL sintácticamente válida
          new URL(valor);
        } catch {
          throw new Error(regla.mensajeTipo || `El campo "${campo}" no es una URL válida`);
        }
        return valor;
      }
      case 'telefono': {
        if (typeof valor !== 'string' || !/^\+?\d{7,15}$/.test(valor)) {
          throw new Error(
            regla.mensajeTipo ||
              `El campo "${campo}" debe tener entre 7 y 15 dígitos (puede iniciar con +)`
          );
        }
        return valor;
      }
      case 'date': {
        if (!esFechaCalendarioReal(valor)) {
          throw new Error(
            regla.mensajeTipo || `El campo "${campo}" debe ser una fecha real en formato AAAA-MM-DD`
          );
        }
        if (regla.noFutura && valor > obtenerFechaHoyIso()) {
          throw new Error(
            regla.mensajeNoFutura || `El campo "${campo}" no puede ser una fecha futura`
          );
        }
        return valor;
      }
      case 'integer': {
        if (typeof valor === 'boolean' || (typeof valor === 'string' && valor.trim() === '')) {
          throw new Error(regla.mensajeTipo || `El campo "${campo}" debe ser un número entero`);
        }
        const numero = Number(valor);
        if (!Number.isInteger(numero)) {
          throw new Error(regla.mensajeTipo || `El campo "${campo}" debe ser un número entero`);
        }
        if (regla.enteroPositivo && numero <= 0) {
          throw new Error(
            regla.mensajePositivo || `El campo "${campo}" debe ser un entero positivo`
          );
        }
        return numero;
      }
      case 'smallintFlag': {
        if (typeof valor === 'boolean' || (typeof valor === 'string' && valor.trim() === '')) {
          throw new Error(regla.mensajeTipo || `El campo "${campo}" debe ser 0 o 1`);
        }
        const numero = Number(valor);
        if (!Number.isInteger(numero) || (numero !== 0 && numero !== 1)) {
          throw new Error(regla.mensajeTipo || `El campo "${campo}" debe ser 0 o 1`);
        }
        return numero;
      }
      case 'boolean': {
        if (typeof valor !== 'boolean') {
          throw new Error(regla.mensajeTipo || `El campo "${campo}" debe ser booleano`);
        }
        return valor;
      }
      default:
        return valor;
    }
  }

  /**
   * Devuelve solo las columnas persistibles en base de datos.
   * @returns {object}
   */
  toPersistence() {
    const controlados = new Set(this.#definicion.camposControlados || []);
    const resultado = {};
    for (const [clave, valor] of Object.entries(this.#datos)) {
      const regla = this.#definicion.campos[clave];
      if (!regla || controlados.has(clave) || regla.soloLectura || valor === undefined) {
        continue;
      }
      resultado[clave] = valor;
    }
    return resultado;
  }

  /**
   * Devuelve la representación pública segura: omite campos protegidos y agrega campos calculados.
   * @returns {object}
   */
  toJSON() {
    const protegidos = new Set(this.#definicion.camposProtegidos || []);
    const salida = {};

    for (const [clave, valor] of Object.entries(this.#datos)) {
      if (protegidos.has(clave)) {
        continue;
      }
      if (valor instanceof Date) {
        const regla = this.#definicion.campos[clave];
        salida[clave] = regla?.tipo === 'date' ? valor.toISOString().slice(0, 10) : valor.toISOString();
      } else {
        salida[clave] = valor;
      }
    }

    if (this.#definicion.camposCalculados) {
      for (const [nombreCalculado, fn] of Object.entries(this.#definicion.camposCalculados)) {
        salida[nombreCalculado] = fn({ ...this.#datos });
      }
    }

    return salida;
  }
}

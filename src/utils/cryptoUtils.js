import crypto from 'node:crypto';
import { promisify } from 'node:util';
import jwt from 'jsonwebtoken';

const scryptAsync = promisify(crypto.scrypt);

/**
 * Genera el hash de una contraseña con sal aleatoria usando crypto.scrypt.
 * @param {string} password
 * @returns {Promise<string>} Formato "salHex:hashHex"
 */
export async function hashearPassword(password) {
  const sal = crypto.randomBytes(16).toString('hex');
  const derivado = await scryptAsync(password, sal, 64);
  return `${sal}:${derivado.toString('hex')}`;
}

/**
 * Verifica una contraseña contra un hash almacenado "salHex:hashHex" en tiempo constante.
 * @param {string} password
 * @param {string} hashAlmacenado
 * @returns {Promise<boolean>}
 */
export async function verificarPassword(password, hashAlmacenado) {
  if (!hashAlmacenado || !hashAlmacenado.includes(':')) return false;
  const [sal, hashHex] = hashAlmacenado.split(':');
  if (!sal || !hashHex) return false;

  const derivado = await scryptAsync(password, sal, 64);
  const bufferAlmacenado = Buffer.from(hashHex, 'hex');
  if (derivado.length !== bufferAlmacenado.length) return false;
  return crypto.timingSafeEqual(derivado, bufferAlmacenado);
}

/**
 * Genera un hash SHA-256 hex para códigos y tokens temporales (nunca se guardan en texto plano).
 * @param {string} valor
 * @returns {string}
 */
export function hashearToken(valor) {
  return crypto.createHash('sha256').update(String(valor)).digest('hex');
}

/**
 * Compara un valor plano contra su hash SHA-256 almacenado usando timingSafeEqual.
 * @param {string} valorPlano
 * @param {string} hashAlmacenado
 * @returns {boolean}
 */
export function compararHashToken(valorPlano, hashAlmacenado) {
  if (!valorPlano || !hashAlmacenado) return false;
  const a = Buffer.from(hashearToken(valorPlano), 'hex');
  const b = Buffer.from(hashAlmacenado, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Genera un código numérico aleatorio de 6 dígitos.
 * @returns {string}
 */
export function generarCodigo6Digitos() {
  return String(crypto.randomInt(100000, 1000000));
}

/**
 * Genera una cadena aleatoria criptográficamente segura en hexadecimal.
 * @param {number} [bytes=32]
 * @returns {string}
 */
export function generarTokenHex(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Firma un JWT HS256 homogéneo para los tres métodos de ingreso (correo, Google, Facebook).
 * @param {{ id: number, correo: string }} cuenta
 * @returns {{ token: string, expiraEn: string }}
 */
export function firmarJwt(cuenta) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET no está configurado en el servidor');
  }
  const expiraEn = process.env.JWT_EXPIRES_IN || '2h';
  const token = jwt.sign(
    {
      sub: cuenta.id,
      id: cuenta.id,
      correo: cuenta.correo
    },
    secret,
    {
      algorithm: 'HS256',
      expiresIn: expiraEn
    }
  );
  return { token, expiraEn };
}

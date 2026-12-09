import postgres from 'postgres';
import { logger } from '../utils/logger.js';

let poolInstancia = null;

/**
 * Construye la configuración del pool de PostgreSQL desde variables de entorno.
 * Usa SSL y desactiva sentencias preparadas automáticamente en puerto 6543 (Vercel Transaction Pooler).
 */
function crearConfiguracionDb() {
  const connectionString = process.env.DATABASE_URL;
  const puerto = Number(process.env.DB_PORT || 5432);
  const usarPrepare =
    process.env.DB_PREPARE === 'false' ||
    (connectionString && connectionString.includes(':6543/')) ||
    puerto === 6543
      ? false
      : true;

  const ssl =
    process.env.DB_SSL === 'false'
      ? false
      : { rejectUnauthorized: false };

  const opcionesBase = {
    ssl,
    prepare: usarPrepare,
    max: Number(process.env.DB_POOL_MAX || 10),
    idle_timeout: 20,
    connect_timeout: 15
  };

  if (connectionString) {
    return postgres(connectionString, opcionesBase);
  }

  if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_PASSWORD) {
    throw new Error('Faltan variables de entorno de base de datos (DATABASE_URL o DB_HOST/DB_USER/DB_PASSWORD).');
  }

  return postgres({
    ...opcionesBase,
    host: process.env.DB_HOST,
    port: puerto,
    database: process.env.DB_NAME || 'postgres',
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD
  });
}

/**
 * Retorna la única instancia compartida del pool de conexiones (patrón Singleton).
 * @returns {import('postgres').Sql}
 */
export function getDb() {
  if (!poolInstancia) {
    poolInstancia = crearConfiguracionDb();
    logger.info('Pool de conexiones PostgreSQL inicializado');
  }
  return poolInstancia;
}

/**
 * Cierra el pool de conexiones de forma ordenada (útil para scripts CLI).
 */
export async function closeDb() {
  if (poolInstancia) {
    await poolInstancia.end({ timeout: 5 });
    poolInstancia = null;
  }
}

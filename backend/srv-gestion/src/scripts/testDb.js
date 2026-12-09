import 'dotenv/config';
import { getDb, closeDb } from '../core/config/db.js';

async function probarConexion() {
  try {
    const db = getDb();
    const resultado = await db`SELECT 1 AS ok, CURRENT_TIMESTAMP AS fecha_servidor`;
    const tablas = await db`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'personal_management'
      ORDER BY table_name
    `;
    console.log('✅ Conexión exitosa a PostgreSQL (Supabase) desde srv-gestion:', resultado[0]);
    console.log(
      '📋 Tablas encontradas en esquema personal_management:',
      tablas.map((t) => t.table_name)
    );
  } catch (err) {
    console.error('❌ Error al conectar a la base de datos:', err.message);
    process.exitCode = 1;
  } finally {
    await closeDb();
  }
}

probarConexion();

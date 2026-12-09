import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { authMiddleware } from './core/middlewares/authMiddleware.js';
import { errorHandler } from './core/middlewares/errorHandler.js';
import { ResourceFactory } from './core/factories/ResourceFactory.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Construye y configura la aplicación Express del microservicio de gestión de personal.
 */
export async function crearApp() {
  const app = express();

  const corsOrigin = process.env.CORS_ORIGIN || '*';
  app.use(
    cors({
      origin: corsOrigin === '*' ? '*' : corsOrigin.split(',').map((o) => o.trim())
    })
  );
  app.use(express.json());

  app.get('/', (_req, res) => {
    res.status(200).json({
      ok: true,
      servicio: 'srv-gestion',
      mensaje: 'Microservicio de gestión de personal activo',
      timestamp: new Date().toISOString()
    });
  });

  // Monta automáticamente todos los recursos definidos en src/resources/*.resource.js
  const carpetaRecursos = path.join(__dirname, 'resources');
  await ResourceFactory.montarRecursosDesdeCarpeta(app, carpetaRecursos, authMiddleware);

  // Ruta no encontrada (404) con formato uniforme
  app.use((_req, res) => {
    res.status(404).json({
      error: 'Ruta no encontrada en el microservicio de gestión de personal',
      detalles: []
    });
  });

  // Manejador centralizado de errores
  app.use(errorHandler);

  return app;
}

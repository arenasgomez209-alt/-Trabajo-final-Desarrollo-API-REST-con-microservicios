import express from 'express';
import cors from 'cors';
import { errorHandler } from './core/middlewares/errorHandler.js';
import { crearRutasReportes } from './routes/reporteRoutes.js';

/**
 * Construye y configura la aplicación Express del microservicio de reportes PDF.
 */
export function crearApp() {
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
      servicio: 'srv-reportes',
      mensaje: 'Microservicio de reportes PDF activo',
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/reportes', crearRutasReportes());

  app.use((_req, res) => {
    res.status(404).json({
      error: 'Ruta no encontrada en el microservicio de reportes',
      detalles: []
    });
  });

  app.use(errorHandler);

  return app;
}

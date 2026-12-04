import { Router } from 'express';
import { authMiddleware } from '../core/middlewares/authMiddleware.js';
import { ReporteController } from '../controllers/ReporteController.js';

export function crearRutasReportes() {
  const router = Router();
  const controlador = new ReporteController();

  router.get('/personas', authMiddleware, controlador.descargarReportePersonas);

  return router;
}

import 'dotenv/config';
import { crearApp } from './app.js';
import { logger } from './core/utils/logger.js';

const PORT = Number(process.env.PORT || process.env.SERVER_PORT || 3001);

const app = crearApp();

if (process.env.VERCEL !== '1') {
  app.listen(PORT, () => {
    logger.info(`Microservicio srv-autenticacion escuchando en puerto ${PORT}`);
  });
}

export default app;

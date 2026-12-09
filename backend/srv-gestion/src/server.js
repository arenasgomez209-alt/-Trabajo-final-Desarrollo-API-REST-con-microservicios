import 'dotenv/config';
import { crearApp } from './app.js';
import { logger } from './core/utils/logger.js';

const PORT = Number(process.env.PORT || process.env.SERVER_PORT || 3000);

const app = await crearApp();

if (process.env.VERCEL !== '1') {
  app.listen(PORT, () => {
    logger.info(`Microservicio srv-gestion escuchando en puerto ${PORT}`);
  });
}

export default app;

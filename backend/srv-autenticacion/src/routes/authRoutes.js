import { Router } from 'express';
import { authMiddleware } from '../core/middlewares/authMiddleware.js';
import { AuthController } from '../controllers/AuthController.js';
import { logger } from '../core/utils/logger.js';

const BOT_CRAWLER_REGEX =
  /facebookexternalhit|facebot|meta-externalagent|twitterbot|slackbot|whatsapp|discordbot|telegrambot|linkedinbot/i;

function protegerCallbackDePrefetch(req, res, next) {
  const secPurpose = String(req.headers['sec-purpose'] || req.headers.purpose || '').toLowerCase();
  const ua = String(req.headers['user-agent'] || '');

  logger.info('Petición OAuth callback', {
    metodo: req.method,
    ruta: req.path,
    secPurpose: secPurpose || null,
    secFetchMode: req.headers['sec-fetch-mode'] || null,
    ua: ua || null
  });

  if (req.method === 'HEAD' || secPurpose.includes('prefetch') || BOT_CRAWLER_REGEX.test(ua)) {
    return res.status(200).type('text/plain').send('OK');
  }
  return next();
}

export function crearRutasAuth() {
  const router = Router();
  const controlador = new AuthController();

  // Autenticación por correo con verificación EmailJS
  router.post('/registro', controlador.registro);
  router.post('/verificar', controlador.verificarCodigo);
  router.get('/verificar', controlador.verificarEnlace);
  router.post('/reenviar-verificacion', controlador.reenviarVerificacion);
  router.post('/login', controlador.login);

  // OAuth 2.0 Google y Facebook
  router.get('/google', controlador.iniciarGoogle);
  router.get('/google/callback', protegerCallbackDePrefetch, controlador.callbackGoogle);
  router.get('/facebook', controlador.iniciarFacebook);
  router.get('/facebook/callback', protegerCallbackDePrefetch, controlador.callbackFacebook);
  router.post('/oauth/token', controlador.intercambiarTokenOAuth);
  router.get('/oauth/resultado', controlador.resultadoOAuth);

  // Perfil protegido por JWT
  router.get('/perfil', authMiddleware, controlador.perfil);

  return router;
}

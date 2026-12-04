import { Router } from 'express';
import { authMiddleware } from '../core/middlewares/authMiddleware.js';
import { AuthController } from '../controllers/AuthController.js';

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
  router.get('/google/callback', controlador.callbackGoogle);
  router.get('/facebook', controlador.iniciarFacebook);
  router.get('/facebook/callback', controlador.callbackFacebook);
  router.post('/oauth/token', controlador.intercambiarTokenOAuth);
  router.get('/oauth/resultado', controlador.resultadoOAuth);

  // Perfil protegido por JWT
  router.get('/perfil', authMiddleware, controlador.perfil);

  return router;
}

import emailjs from '@emailjs/nodejs';
import { logger } from '../core/utils/logger.js';

/**
 * Observador encargado de enviar el correo de verificación desde el backend usando @emailjs/nodejs.
 */
export function registrarObservadorEmail(eventBus) {
  const enviarCorreoVerificacion = async ({
    correo,
    nombre,
    codigo,
    enlaceVerificacion,
    minutosCodigo
  }) => {
    const serviceId = process.env.EMAILJS_SERVICE_ID;
    const templateId = process.env.EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.EMAILJS_PUBLIC_KEY;
    const privateKey = process.env.EMAILJS_PRIVATE_KEY;

    if (!serviceId || !templateId || !publicKey || !privateKey) {
      const msg = 'Faltan variables de entorno de EmailJS en el servidor';
      logger.error(msg);
      throw new Error(msg);
    }

    try {
      const respuesta = await emailjs.send(
        serviceId,
        templateId,
        {
          to_email: correo,
          to_name: nombre,
          app_name: 'Gestión de Personal SENA',
          verification_code: codigo,
          expiration_minutes: String(minutosCodigo),
          verification_link: enlaceVerificacion
        },
        {
          publicKey,
          privateKey
        }
      );

      logger.info('Correo de verificación enviado con EmailJS', {
        status: respuesta?.status,
        correo
      });
      return { enviado: true };
    } catch (err) {
      logger.error('Fallo al enviar correo con EmailJS', {
        correo,
        mensaje: err?.text || err?.message || 'Error desconocido de EmailJS',
        status: err?.status
      });
      throw new Error(err?.text || err?.message || 'Error al enviar correo con EmailJS');
    }
  };

  eventBus.subscribe('cuenta.registrada', enviarCorreoVerificacion);
  eventBus.subscribe('verificacion.reenviada', enviarCorreoVerificacion);
}

import { authApi, gestionApi, reportesApi } from './httpClient';

const COOLDOWN_WAKE_UP_MS = 5 * 60 * 1000;
let ultimoWakeUpTs = 0;

/**
 * Despierta en segundo plano los 3 servicios usando únicamente GET / (con espera de 5 min entre ráfagas).
 */
export function despertarServiciosSilencioso() {
  const ahora = Date.now();
  if (ahora - ultimoWakeUpTs < COOLDOWN_WAKE_UP_MS) {
    return;
  }
  ultimoWakeUpTs = ahora;

  const opts = { _omitirLogout401: true, _sinReintento: true, timeout: 65000 };
  Promise.allSettled([
    authApi.get('/', opts),
    gestionApi.get('/', opts),
    reportesApi.get('/', opts)
  ]).catch(() => {});
}

/**
 * Consulta en vivo GET / en los 3 microservicios para mostrar su estado al usuario.
 */
export async function verificarEstadoServicios() {
  const opts = { _omitirLogout401: true, _sinReintento: true, timeout: 65000 };
  const [authRes, gestionRes, reportesRes] = await Promise.allSettled([
    authApi.get('/', opts),
    gestionApi.get('/', opts),
    reportesApi.get('/', opts)
  ]);

  return {
    auth: authRes.status === 'fulfilled',
    gestion: gestionRes.status === 'fulfilled',
    reportes: reportesRes.status === 'fulfilled'
  };
}

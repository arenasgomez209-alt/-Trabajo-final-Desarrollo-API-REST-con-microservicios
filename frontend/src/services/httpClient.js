import { create } from 'axios';
import { obtenerTokenSeguro } from '../utils/almacenamiento';

function normalizarUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

export const URLS_SERVICIOS = {
  auth: normalizarUrl(process.env.EXPO_PUBLIC_AUTH_URL),
  gestion: normalizarUrl(process.env.EXPO_PUBLIC_GESTION_URL),
  reportes: normalizarUrl(process.env.EXPO_PUBLIC_REPORTES_URL)
};

export const TIMEOUT_COLD_START_MS = 75000;

let tokenMemoria = null;
let onNoAutorizado = null;

export function establecerTokenHttp(token) {
  tokenMemoria = token || null;
}

export function registrarManejadorNoAutorizado(callback) {
  onNoAutorizado = typeof callback === 'function' ? callback : null;
}

/**
 * Traduce los errores del backend ({ error, detalles }) o de red a un objeto claro en español.
 */
export function construirErrorUsuario(error) {
  if (error?.code === 'ECONNABORTED' || String(error?.message || '').toLowerCase().includes('timeout')) {
    const err = new Error(
      'El servidor tardó demasiado en despertar. En el plan gratuito puede tomar hasta un minuto; intenta de nuevo.'
    );
    err.status = 504;
    err.detalles = [];
    err.campos = {};
    return err;
  }

  if (!error?.response) {
    const err = new Error(
      'No se pudo conectar con el servidor. Verifica tu internet o espera unos segundos mientras despierta.'
    );
    err.status = 0;
    err.detalles = [];
    err.campos = {};
    return err;
  }

  const { status, data } = error.response;
  const detalles = Array.isArray(data?.detalles) ? data.detalles : [];
  const campos = {};
  for (const d of detalles) {
    if (d?.campo && d?.mensaje && !campos[d.campo]) {
      campos[d.campo] = d.mensaje;
    }
  }

  let mensaje = data?.error || data?.mensaje;
  if (!mensaje) {
    if (status === 401) mensaje = 'Tu sesión venció o las credenciales son incorrectas.';
    else if (status === 403) mensaje = 'Debes verificar tu correo antes de iniciar sesión.';
    else if (status === 404) mensaje = 'No encontramos el registro solicitado.';
    else if (status === 409) mensaje = 'Ya existe un registro igual o está relacionado con otros datos.';
    else if (status >= 502) mensaje = 'El servicio está despertando o temporalmente caído. Intenta de nuevo.';
    else mensaje = 'Ocurrió un problema inesperado con la solicitud.';
  }

  const err = new Error(mensaje);
  err.status = status;
  err.detalles = detalles;
  err.campos = campos;
  return err;
}

function crearClienteServicio(baseURL) {
  const cliente = create({
    baseURL,
    timeout: TIMEOUT_COLD_START_MS,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    }
  });

  cliente.interceptors.request.use(async (config) => {
    if (!config.baseURL) {
      throw new Error(
        'Falta configurar la dirección del servicio en las variables de entorno (.env).'
      );
    }

    if (!config.headers?.Authorization) {
      const jwt = tokenMemoria || (await obtenerTokenSeguro());
      if (jwt) {
        tokenMemoria = jwt;
        config.headers.Authorization = `Bearer ${jwt}`;
      }
    }
    return config;
  });

  cliente.interceptors.response.use(
    (response) => response,
    async (error) => {
      const status = error?.response?.status;
      if (status === 401 && !error?.config?._omitirLogout401 && onNoAutorizado) {
        onNoAutorizado('Tu sesión venció o dejó de ser válida. Inicia sesión nuevamente.');
      }
      return Promise.reject(construirErrorUsuario(error));
    }
  );

  return cliente;
}

export const authApi = crearClienteServicio(URLS_SERVICIOS.auth);
export const gestionApi = crearClienteServicio(URLS_SERVICIOS.gestion);
export const reportesApi = crearClienteServicio(URLS_SERVICIOS.reportes);

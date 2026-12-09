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
const MAX_REINTENTOS_GET = 1;
const ESPERA_REINTENTO_MS = 1600;

let tokenMemoria = null;
let onNoAutorizado = null;

export function establecerTokenHttp(token) {
  tokenMemoria = token || null;
}

export function registrarManejadorNoAutorizado(callback) {
  onNoAutorizado = typeof callback === 'function' ? callback : null;
}

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function esFalloTransitorioGet(error) {
  const status = error?.response?.status;
  const esErrorRed = !error?.response && error?.code !== 'ECONNABORTED';
  return status === 502 || status === 503 || status === 504 || esErrorRed;
}

/**
 * Traduce los errores del backend ({ error, detalles }) o de red a lenguaje humano en español.
 */
export function construirErrorUsuario(error) {
  if (error?.code === 'ECONNABORTED' || String(error?.message || '').toLowerCase().includes('timeout')) {
    const err = new Error(
      'El servidor tardó demasiado en responder mientras despertaba. Toca Reintentar.'
    );
    err.status = 504;
    err.detalles = [];
    err.campos = {};
    return err;
  }

  if (!error?.response) {
    const err = new Error(
      'Parece que no hay internet o el servidor sigue despertando. Revisa tu conexión e intenta de nuevo.'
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
    else if (status === 404) mensaje = 'No encontramos ese registro.';
    else if (status === 409) mensaje = 'Ya existe un registro igual o está vinculado con otros datos.';
    else if (status >= 502) mensaje = 'El servidor está despertando. Toca Reintentar en unos segundos.';
    else mensaje = 'No pudimos completar la solicitud. Intenta de nuevo.';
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
      const config = error?.config;
      const metodo = String(config?.method || 'get').toLowerCase();
      const intentos = config?._reintentos || 0;

      // Reintento automático suave solo en lecturas GET ante fallos transitorios de despertar
      if (
        config &&
        !config._sinReintento &&
        metodo === 'get' &&
        intentos < MAX_REINTENTOS_GET &&
        esFalloTransitorioGet(error)
      ) {
        config._reintentos = intentos + 1;
        await esperar(ESPERA_REINTENTO_MS);
        return cliente(config);
      }

      const status = error?.response?.status;
      if (status === 401 && !config?._omitirLogout401 && onNoAutorizado) {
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

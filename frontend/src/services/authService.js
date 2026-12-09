import { URLS_SERVICIOS, authApi } from './httpClient';

export function obtenerEsquemaApp() {
  return String(process.env.EXPO_PUBLIC_APP_SCHEME || 'mareaapp').trim();
}

export function obtenerUrlInicioOAuth(proveedor, redirectUri) {
  const base = `${URLS_SERVICIOS.auth}/api/auth/${proveedor}`;
  if (!redirectUri) return base;
  return `${base}?redirect_uri=${encodeURIComponent(redirectUri)}`;
}

export async function registrarCuenta({ correo, nombre, password }) {
  const { data } = await authApi.post(
    '/api/auth/registro',
    { correo, nombre, password },
    { _omitirLogout401: true }
  );
  return data;
}

export async function verificarCodigoCorreo({ correo, codigo }) {
  const { data } = await authApi.post(
    '/api/auth/verificar',
    { correo, codigo },
    { _omitirLogout401: true }
  );
  return data;
}

export async function reenviarVerificacionCorreo({ correo }) {
  const { data } = await authApi.post(
    '/api/auth/reenviar-verificacion',
    { correo },
    { _omitirLogout401: true }
  );
  return data;
}

export async function iniciarSesionCorreo({ correo, password }) {
  const { data } = await authApi.post(
    '/api/auth/login',
    { correo, password },
    { _omitirLogout401: true }
  );
  return data;
}

export async function canjearCodigoOAuth({ codigo }) {
  const { data } = await authApi.post(
    '/api/auth/oauth/token',
    { codigo },
    { _omitirLogout401: true }
  );
  return data;
}

export async function obtenerPerfilCuenta(tokenExplicito) {
  const config = tokenExplicito
    ? { headers: { Authorization: `Bearer ${tokenExplicito}` }, _omitirLogout401: true }
    : {};
  const { data } = await authApi.get('/api/auth/perfil', config);
  return data;
}

export async function probarEstadoAuth() {
  const { data } = await authApi.get('/', { _omitirLogout401: true });
  return data;
}

import { gestionApi } from './httpClient';

// ========================
// PERSONAS (/api/usuarios)
// ========================
export async function listarPersonas() {
  const { data } = await gestionApi.get('/api/usuarios');
  return data;
}

export async function listarPersonasCompleto() {
  const { data } = await gestionApi.get('/api/usuarios/completo');
  return data;
}

export async function obtenerPersonaDetalle(id) {
  const { data } = await gestionApi.get(`/api/usuarios/${id}`);
  return data;
}

export async function crearPersona(payload) {
  const { data } = await gestionApi.post('/api/usuarios', payload);
  return data;
}

export async function actualizarPersona(id, payload) {
  const { data } = await gestionApi.put(`/api/usuarios/${id}`, payload);
  return data;
}

export async function eliminarPersona(id) {
  const { data } = await gestionApi.delete(`/api/usuarios/${id}`);
  return data;
}

// ===========================
// TELÉFONOS (/api/telefonos)
// ===========================
export async function listarTelefonosPorUsuario(usuarioId) {
  const { data } = await gestionApi.get(`/api/telefonos/usuario/${usuarioId}`);
  return data;
}

export async function crearTelefono(payload) {
  const { data } = await gestionApi.post('/api/telefonos', payload);
  return data;
}

export async function actualizarTelefono(id, payload) {
  const { data } = await gestionApi.put(`/api/telefonos/${id}`, payload);
  return data;
}

export async function eliminarTelefono(id) {
  const { data } = await gestionApi.delete(`/api/telefonos/${id}`);
  return data;
}

// ====================================
// REDES SOCIALES (/api/redes-sociales)
// ====================================
export async function listarRedesSociales() {
  const { data } = await gestionApi.get('/api/redes-sociales');
  return data;
}

export async function crearRedSocial(payload) {
  const { data } = await gestionApi.post('/api/redes-sociales', payload);
  return data;
}

export async function actualizarRedSocial(id, payload) {
  const { data } = await gestionApi.put(`/api/redes-sociales/${id}`, payload);
  return data;
}

export async function eliminarRedSocial(id) {
  const { data } = await gestionApi.delete(`/api/redes-sociales/${id}`);
  return data;
}

// ==========================================
// PERFILES SOCIALES (/api/perfiles-sociales)
// ==========================================
export async function listarPerfilesSociales() {
  const { data } = await gestionApi.get('/api/perfiles-sociales');
  return data;
}

export async function listarPerfilesPorUsuario(usuarioId) {
  const { data } = await gestionApi.get(`/api/perfiles-sociales/usuario/${usuarioId}`);
  return data;
}

export async function crearPerfilSocial(payload) {
  const { data } = await gestionApi.post('/api/perfiles-sociales', payload);
  return data;
}

export async function actualizarPerfilSocial(redSocialId, usuarioId, payload) {
  const { data } = await gestionApi.put(
    `/api/perfiles-sociales/${redSocialId}/${usuarioId}`,
    payload
  );
  return data;
}

export async function eliminarPerfilSocial(redSocialId, usuarioId) {
  const { data } = await gestionApi.delete(`/api/perfiles-sociales/${redSocialId}/${usuarioId}`);
  return data;
}

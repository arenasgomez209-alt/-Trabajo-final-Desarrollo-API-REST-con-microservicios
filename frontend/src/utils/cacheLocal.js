import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVES = {
  personas: '@marea_cache_personas',
  redes: '@marea_cache_redes',
  ultimoCorreo: '@marea_ultimo_correo',
  ultimoPdf: '@marea_ultimo_pdf'
};

async function leerJsonSeguro(clave, fallback = null) {
  try {
    const raw = await AsyncStorage.getItem(clave);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function guardarJsonSeguro(clave, valor) {
  try {
    await AsyncStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // La caché nunca debe bloquear la UI si el almacenamiento falla
  }
}

export async function guardarCachePersonas(lista) {
  if (!Array.isArray(lista)) return;
  await guardarJsonSeguro(CLAVES.personas, {
    actualizadoEn: Date.now(),
    datos: lista
  });
}

export async function leerCachePersonas() {
  const entrada = await leerJsonSeguro(CLAVES.personas);
  return Array.isArray(entrada?.datos) ? entrada.datos : null;
}

export async function guardarCacheRedes(lista) {
  if (!Array.isArray(lista)) return;
  await guardarJsonSeguro(CLAVES.redes, {
    actualizadoEn: Date.now(),
    datos: lista
  });
}

export async function leerCacheRedes() {
  const entrada = await leerJsonSeguro(CLAVES.redes);
  return Array.isArray(entrada?.datos) ? entrada.datos : null;
}

/**
 * Recuerda solo el último correo ingresado (nunca guarda contraseñas).
 */
export async function guardarUltimoCorreo(correo) {
  const limpio = String(correo || '').trim().toLowerCase();
  if (!limpio) return;
  try {
    await AsyncStorage.setItem(CLAVES.ultimoCorreo, limpio);
  } catch {
    // Ignorar error de almacenamiento
  }
}

export async function leerUltimoCorreo() {
  try {
    return (await AsyncStorage.getItem(CLAVES.ultimoCorreo)) || '';
  } catch {
    return '';
  }
}

export async function guardarUltimoPdf(info) {
  if (!info?.nombreArchivo) return;
  await guardarJsonSeguro(CLAVES.ultimoPdf, {
    nombreArchivo: info.nombreArchivo,
    uri: info.uri || null,
    fechaIso: new Date().toISOString()
  });
}

export async function leerUltimoPdf() {
  return leerJsonSeguro(CLAVES.ultimoPdf);
}

/**
 * Limpia los datos cacheados de la sesión al cerrar sesión.
 */
export async function limpiarCachesSesion() {
  try {
    await AsyncStorage.multiRemove([CLAVES.personas, CLAVES.redes, CLAVES.ultimoPdf]);
  } catch {
    // Ignorar error al limpiar caché
  }
}

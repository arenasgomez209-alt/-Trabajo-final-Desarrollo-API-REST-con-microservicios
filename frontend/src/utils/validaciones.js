const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGEX_TELEFONO = /^\+?\d{7,15}$/;
const REGEX_FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function validarCorreo(correo) {
  const limpio = String(correo || '').trim();
  if (!limpio) return 'Ingresa tu correo electrónico.';
  if (/\s/.test(limpio) || !REGEX_CORREO.test(limpio)) {
    return 'Escribe un correo válido sin espacios (ej. nombre@correo.com).';
  }
  if (limpio.length > 150) {
    return 'El correo no puede superar 150 caracteres.';
  }
  return '';
}

export function evaluarPassword(password) {
  const valor = String(password || '');
  const longitud = valor.length >= 8;
  const mayuscula = /[A-Z]/.test(valor);
  const minuscula = /[a-z]/.test(valor);
  const numero = /\d/.test(valor);
  const valida = longitud && mayuscula && minuscula && numero;

  let mensaje = '';
  if (!valor) {
    mensaje = 'Ingresa una contraseña.';
  } else if (!valida) {
    mensaje = 'Debe tener mínimo 8 caracteres, con mayúscula, minúscula y número.';
  }

  return {
    valida,
    reglas: { longitud, mayuscula, minuscula, numero },
    mensaje
  };
}

export function validarTextoRequerido(valor, etiqueta, maxLength = 100) {
  const limpio = String(valor || '').trim();
  if (!limpio) return `El campo ${etiqueta} es obligatorio.`;
  if (limpio.length > maxLength) {
    return `${etiqueta} no puede superar ${maxLength} caracteres.`;
  }
  return '';
}

export function validarFechaNoFutura(fechaTexto) {
  const limpio = String(fechaTexto || '').trim();
  if (!limpio) return 'Selecciona la fecha de nacimiento.';
  if (!REGEX_FECHA.test(limpio)) {
    return 'Usa el formato AAAA-MM-DD (ej. 1998-05-14).';
  }

  const [anio, mes, dia] = limpio.split('-').map(Number);
  const fecha = new Date(anio, mes - 1, dia);
  if (
    fecha.getFullYear() !== anio ||
    fecha.getMonth() !== mes - 1 ||
    fecha.getDate() !== dia
  ) {
    return 'Esa fecha no existe en el calendario.';
  }

  const hoy = new Date();
  const hoySoloFecha = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  if (fecha > hoySoloFecha) {
    return 'La fecha de nacimiento no puede ser futura.';
  }

  return '';
}

export function validarNumeroTelefono(numero) {
  const limpio = String(numero || '').trim();
  if (!limpio) return 'Ingresa el número telefónico.';
  if (!REGEX_TELEFONO.test(limpio)) {
    return 'Debe tener entre 7 y 15 dígitos (puede empezar con +).';
  }
  return '';
}

export function validarUrlPerfil(url) {
  const limpio = String(url || '').trim();
  if (!limpio) return 'Ingresa la dirección web del perfil.';
  if (!/^https?:\/\//i.test(limpio)) {
    return 'La dirección debe empezar por http:// o https://';
  }
  try {
    new URL(limpio);
    if (limpio.length > 255) {
      return 'La dirección no puede superar 255 caracteres.';
    }
    return '';
  } catch {
    return 'La dirección ingresada no es una URL válida.';
  }
}

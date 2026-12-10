export const PALETA_CLARA = {
  // Tokens exactos de la nueva paleta clara y suave
  background: '#F7FAFD',
  surface: '#FFFFFF',
  surfaceAlt: '#EAF1F9',
  border: '#DCE6F1',
  primary: '#A9C7EA',
  dark: '#1E2A3B',
  text: '#1E2A3B',
  textMuted: '#5F6E82',
  accent: '#C7C3EE',
  success: '#4A86A8',
  error: '#6B4E9B',

  // Aliases compatibles con los componentes existentes (todos dentro de la paleta suave)
  primario: '#1E2A3B',
  primarioPresionado: '#4A86A8',
  primarioSuave: '#EAF1F9',
  acento: '#C7C3EE',
  personas: '#4A86A8',
  telefonos: '#A9C7EA',
  redes: '#C7C3EE',
  reportes: '#A9C7EA',
  fondo: '#F7FAFD',
  superficie: '#FFFFFF',
  superficieAlta: '#EAF1F9',
  borde: '#DCE6F1',
  texto: '#1E2A3B',
  textoSuave: '#5F6E82',
  exito: '#4A86A8',
  aviso: '#4A86A8',
  errorSuave: '#EAF1F9',
  info: '#4A86A8',
  googleFondo: '#FFFFFF',
  googleBorde: '#DCE6F1',
  facebook: '#A9C7EA',
  textoSobrePrimario: '#FFFFFF',
  textoSobreAcento: '#1E2A3B',
  textoSobreReportes: '#1E2A3B',
  textoSobreFacebook: '#1E2A3B',
  veloModal: 'rgba(30, 42, 59, 0.35)',
  sombraColor: '#1E2A3B'
};

export const PALETA_MAREA = {
  claro: PALETA_CLARA,
  oscuro: PALETA_CLARA
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 20
};

export const objetivoTactil = {
  minHeight: 48,
  minWidth: 48
};

export const franjaModuloAncho = 3;

export const typography = {
  tituloPantalla: {
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 30
  },
  tituloSeccion: {
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 24
  },
  subtitulo: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20
  },
  cuerpo: {
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 22
  },
  etiqueta: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20
  },
  detalle: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16
  }
};

export function obtenerTema() {
  const colors = PALETA_CLARA;

  return {
    esOscuro: false,
    colors,
    spacing,
    radii,
    typography,
    objetivoTactil,
    franjaModuloAncho,
    sombraTarjeta: {
      shadowColor: colors.sombraColor,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.03,
      shadowRadius: 4,
      elevation: 1
    }
  };
}

/**
 * Entrega el tema claro suave unificado.
 */
export function useTemaMarea() {
  return obtenerTema();
}

export default {
  PALETA_CLARA,
  PALETA_MAREA,
  spacing,
  radii,
  typography,
  objetivoTactil,
  franjaModuloAncho,
  obtenerTema,
  useTemaMarea
};

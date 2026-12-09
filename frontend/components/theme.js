import { useColorScheme } from 'react-native';

export const PALETA_MAREA = {
  claro: {
    primario: '#0E7C9B',
    primarioPresionado: '#0A5F78',
    primarioSuave: '#E1F3F8',
    acento: '#F2674A',
    personas: '#0E7C9B',
    telefonos: '#12A683',
    redes: '#7C5CE0',
    reportes: '#F0A021',
    fondo: '#F5F8FB',
    superficie: '#FFFFFF',
    superficieAlta: '#EAF0F6',
    borde: '#DCE5EE',
    texto: '#14212E',
    textoSuave: '#5E7083',
    exito: '#1E9E63',
    aviso: '#F0A021',
    error: '#D64545',
    errorSuave: '#FDECEC',
    info: '#3B82C4',
    googleFondo: '#FFFFFF',
    googleBorde: '#DADCE0',
    facebook: '#1877F2',
    textoSobrePrimario: '#FFFFFF',
    textoSobreAcento: '#FFFFFF',
    textoSobreReportes: '#14212E',
    textoSobreFacebook: '#FFFFFF',
    veloModal: 'rgba(12, 22, 36, 0.55)',
    sombraColor: '#14212E'
  },
  oscuro: {
    primario: '#4FC3E0',
    primarioPresionado: '#38A9C6',
    primarioSuave: '#17344A',
    acento: '#FF8A70',
    personas: '#4FC3E0',
    telefonos: '#3DD6AE',
    redes: '#A58BFF',
    reportes: '#FFC24D',
    fondo: '#0C1624',
    superficie: '#142235',
    superficieAlta: '#1C2F46',
    borde: '#27405C',
    texto: '#EAF1F8',
    textoSuave: '#9DB0C4',
    exito: '#4ADE9A',
    aviso: '#F0A021',
    error: '#FF8A8A',
    errorSuave: '#3A1E24',
    info: '#3B82C4',
    googleFondo: '#142235',
    googleBorde: '#27405C',
    facebook: '#1877F2',
    textoSobrePrimario: '#0C1624',
    textoSobreAcento: '#0C1624',
    textoSobreReportes: '#0C1624',
    textoSobreFacebook: '#FFFFFF',
    veloModal: 'rgba(12, 22, 36, 0.78)',
    sombraColor: '#0C1624'
  }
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

export const franjaModuloAncho = 4;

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

export function obtenerTema(esquema) {
  const esOscuro = esquema === 'dark';
  const colors = esOscuro ? PALETA_MAREA.oscuro : PALETA_MAREA.claro;

  return {
    esOscuro,
    colors,
    spacing,
    radii,
    typography,
    objetivoTactil,
    franjaModuloAncho,
    sombraTarjeta: {
      shadowColor: colors.sombraColor,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: esOscuro ? 0.3 : 0.08,
      shadowRadius: 10,
      elevation: 3
    }
  };
}

/**
 * Hook reactivo que entrega la paleta Marea adaptada al modo claro u oscuro del sistema.
 */
export function useTemaMarea() {
  const esquema = useColorScheme();
  return obtenerTema(esquema);
}

export default {
  PALETA_MAREA,
  spacing,
  radii,
  typography,
  objetivoTactil,
  franjaModuloAncho,
  obtenerTema,
  useTemaMarea
};

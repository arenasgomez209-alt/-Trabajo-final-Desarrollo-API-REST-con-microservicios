import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTemaMarea } from '../theme';
import { IconoMarea } from './icons';

/**
 * Muestra avisos claros de éxito, advertencia (ej. despertar de Render), info o error.
 */
export default function BannerEstado({
  mensaje,
  tipo = 'info', // 'info' | 'exito' | 'aviso' | 'error'
  onCerrar,
  accionTexto,
  onAccion
}) {
  const { colors, radii, spacing, typography, franjaModuloAncho } = useTemaMarea();

  if (!mensaje) return null;

  const mapa = {
    exito: { acento: colors.exito, icono: 'checkmark-circle-outline', fondo: colors.superficie },
    aviso: { acento: colors.aviso, icono: 'time-outline', fondo: colors.superficie },
    error: { acento: colors.error, icono: 'alert-circle-outline', fondo: colors.superficie },
    info: { acento: colors.primario, icono: 'information-circle-outline', fondo: colors.primarioSuave }
  };

  const estilo = mapa[tipo] || mapa.info;

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.banner,
        {
          backgroundColor: estilo.fondo,
          borderRadius: radii.md,
          borderColor: colors.borde,
          borderLeftWidth: franjaModuloAncho,
          borderLeftColor: estilo.acento,
          padding: spacing.md,
          marginBottom: spacing.md,
          gap: spacing.sm
        }
      ]}
    >
      <IconoMarea nombre={estilo.icono} size={22} color={estilo.acento} />
      <View style={styles.cuerpo}>
        <Text style={[typography.subtitulo, { color: colors.texto }]}>{mensaje}</Text>
        {accionTexto && onAccion ? (
          <Pressable
            onPress={onAccion}
            accessibilityRole="button"
            style={[styles.botonAccion, { marginTop: spacing.xs }]}
          >
            <Text style={[typography.etiqueta, { color: colors.primario }]}>{accionTexto}</Text>
          </Pressable>
        ) : null}
      </View>
      {onCerrar ? (
        <Pressable
          onPress={onCerrar}
          accessibilityRole="button"
          accessibilityLabel="Cerrar aviso"
          style={styles.botonCerrar}
        >
          <IconoMarea nombre="close" size={20} color={colors.textoSuave} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1
  },
  cuerpo: {
    flex: 1
  },
  botonAccion: {
    minHeight: 36,
    justifyContent: 'center',
    alignSelf: 'flex-start'
  },
  botonCerrar: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center'
  }
});

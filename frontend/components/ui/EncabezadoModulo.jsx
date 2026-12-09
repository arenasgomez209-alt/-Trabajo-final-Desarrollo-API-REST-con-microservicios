import { StyleSheet, Text, View } from 'react-native';
import { useTemaMarea } from '../theme';

/**
 * Encabezado consistente para cada módulo, adaptable a fuentes grandes.
 */
export default function EncabezadoModulo({
  icono,
  titulo,
  subtitulo,
  colorAcento,
  accionDerecha
}) {
  const { colors, radii, spacing, typography } = useTemaMarea();
  const acento = colorAcento || colors.primario;

  return (
    <View style={[styles.fila, { marginBottom: spacing.md, gap: spacing.sm }]}>
      <View
        style={[
          styles.cajaIcono,
          {
            backgroundColor: colors.superficie,
            borderColor: acento,
            borderRadius: radii.md
          }
        ]}
      >
        {icono}
      </View>

      <View style={styles.textos}>
        <Text
          maxFontSizeMultiplier={1.45}
          accessibilityRole="header"
          style={[typography.tituloPantalla, { color: colors.texto }]}
        >
          {titulo}
        </Text>
        {subtitulo ? (
          <Text
            maxFontSizeMultiplier={1.5}
            style={[typography.subtitulo, { color: colors.textoSuave }]}
          >
            {subtitulo}
          </Text>
        ) : null}
      </View>

      {accionDerecha || null}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap'
  },
  cajaIcono: {
    width: 48,
    height: 48,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  textos: {
    flex: 1,
    minWidth: 160
  }
});

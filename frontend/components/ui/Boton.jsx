import { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTemaMarea } from '../theme';
import { IconoMarea } from './icons';

/**
 * Botón accesible (>= 48 px) con soporte para letra grande y variantes Marea.
 */
export default function Boton({
  titulo,
  onPress,
  variante = 'primario', // 'primario' | 'suave' | 'acento' | 'reportes' | 'peligro' | 'contorno' | 'google' | 'facebook'
  cargando = false,
  deshabilitado = false,
  icono,
  accessibilityLabel,
  accessibilityHint,
  style
}) {
  const tema = useTemaMarea();
  const { colors, radii, spacing, objetivoTactil, typography } = tema;

  const configuracion = useMemo(() => {
    switch (variante) {
      case 'suave':
        return {
          fondo: colors.primarioSuave,
          fondoPresionado: colors.superficieAlta,
          borde: colors.borde,
          texto: colors.primario
        };
      case 'acento':
        return {
          fondo: colors.acento,
          fondoPresionado: colors.primarioPresionado,
          borde: colors.acento,
          texto: colors.textoSobreAcento
        };
      case 'reportes':
        return {
          fondo: colors.reportes,
          fondoPresionado: colors.aviso,
          borde: colors.reportes,
          texto: colors.textoSobreReportes
        };
      case 'peligro':
        return {
          fondo: colors.error,
          fondoPresionado: colors.error,
          borde: colors.error,
          texto: tema.esOscuro ? colors.fondo : colors.superficie
        };
      case 'contorno':
        return {
          fondo: colors.superficie,
          fondoPresionado: colors.superficieAlta,
          borde: colors.borde,
          texto: colors.texto
        };
      case 'google':
        return {
          fondo: colors.googleFondo,
          fondoPresionado: colors.superficieAlta,
          borde: colors.googleBorde,
          texto: colors.texto
        };
      case 'facebook':
        return {
          fondo: colors.facebook,
          fondoPresionado: colors.primarioPresionado,
          borde: colors.facebook,
          texto: colors.textoSobreFacebook
        };
      case 'primario':
      default:
        return {
          fondo: colors.primario,
          fondoPresionado: colors.primarioPresionado,
          borde: colors.primario,
          texto: colors.textoSobrePrimario
        };
    }
  }, [variante, colors, tema.esOscuro]);

  const inactivo = deshabilitado || cargando;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactivo}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || titulo}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: objetivoTactil.minHeight,
          borderRadius: radii.md,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          backgroundColor: pressed ? configuracion.fondoPresionado : configuracion.fondo,
          borderColor: configuracion.borde
        },
        inactivo && styles.deshabilitado,
        pressed && !inactivo && styles.presionado,
        style
      ]}
    >
      {cargando ? (
        <ActivityIndicator size="small" color={configuracion.texto} />
      ) : (
        <View style={[styles.contenido, { gap: spacing.sm }]}>
          {icono ? <IconoMarea nombre={icono} size={20} color={configuracion.texto} /> : null}
          <Text
            maxFontSizeMultiplier={1.45}
            style={[
              typography.etiqueta,
              styles.texto,
              { color: configuracion.texto }
            ]}
          >
            {titulo}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  contenido: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap'
  },
  texto: {
    fontWeight: '700',
    textAlign: 'center'
  },
  presionado: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }]
  },
  deshabilitado: {
    opacity: 0.55
  }
});

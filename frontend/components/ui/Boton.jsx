import { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTemaMarea } from '../theme';
import { IconoMarea } from './icons';

/**
 * Botón accesible (>= 48 px) siguiendo las reglas de la paleta clara suave.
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
      case 'reportes':
      case 'facebook':
        // Botones secundarios: fondo primary (#A9C7EA) con texto dark (#1E2A3B)
        return {
          fondo: colors.primary,
          fondoPresionado: colors.surfaceAlt,
          borde: colors.border,
          texto: colors.dark
        };
      case 'acento':
        // Accent (#C7C3EE) para botones "+" y destacados con icono/texto dark
        return {
          fondo: colors.accent,
          fondoPresionado: colors.primary,
          borde: colors.border,
          texto: colors.dark
        };
      case 'peligro':
        return {
          fondo: colors.error,
          fondoPresionado: colors.dark,
          borde: colors.error,
          texto: colors.surface
        };
      case 'contorno':
      case 'google':
        return {
          fondo: colors.surface,
          fondoPresionado: colors.surfaceAlt,
          borde: colors.border,
          texto: colors.dark
        };
      case 'primario':
      default:
        // Botones principales: fondo dark (#1E2A3B) con texto blanco (#FFFFFF)
        return {
          fondo: colors.dark,
          fondoPresionado: colors.success,
          borde: colors.dark,
          texto: colors.surface
        };
    }
  }, [variante, colors]);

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

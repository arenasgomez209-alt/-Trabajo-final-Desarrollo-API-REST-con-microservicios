import { Pressable, StyleSheet, View } from 'react-native';
import { useTemaMarea } from '../theme';

/**
 * Tarjeta blanca con borde suave y casi sin sombra.
 */
export default function TarjetaMarea({
  modulo = 'personas', // 'personas' | 'telefonos' | 'redes' | 'reportes' | 'primario'
  onPress,
  accessibilityLabel,
  accessibilityHint,
  children,
  style
}) {
  const { colors, radii, spacing, sombraTarjeta } = useTemaMarea();

  const colorFranja =
    modulo === 'telefonos'
      ? colors.primary
      : modulo === 'redes'
        ? colors.accent
        : modulo === 'reportes'
          ? colors.accent
          : modulo === 'personas'
            ? colors.success
            : colors.border;

  const estiloTarjeta = [
    styles.tarjeta,
    sombraTarjeta,
    {
      backgroundColor: colors.surface,
      borderRadius: radii.md,
      borderColor: colors.border,
      borderLeftWidth: 3,
      borderLeftColor: colorFranja,
      padding: spacing.md,
      marginBottom: spacing.md
    },
    style
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        style={({ pressed }) => [...estiloTarjeta, pressed && styles.presionada]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={estiloTarjeta}>{children}</View>;
}

const styles = StyleSheet.create({
  tarjeta: {
    borderWidth: 1
  },
  presionada: {
    opacity: 0.94,
    transform: [{ scale: 0.995 }]
  }
});

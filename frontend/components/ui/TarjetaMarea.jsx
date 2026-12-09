import { Pressable, StyleSheet, View } from 'react-native';
import { useTemaMarea } from '../theme';

/**
 * Tarjeta base con franja lateral de 4 px del color del módulo correspondiente.
 */
export default function TarjetaMarea({
  modulo = 'personas', // 'personas' | 'telefonos' | 'redes' | 'reportes' | 'primario'
  onPress,
  accessibilityLabel,
  accessibilityHint,
  children,
  style
}) {
  const { colors, radii, spacing, franjaModuloAncho, sombraTarjeta } = useTemaMarea();

  const colorFranja =
    modulo === 'telefonos'
      ? colors.telefonos
      : modulo === 'redes'
        ? colors.redes
        : modulo === 'reportes'
          ? colors.reportes
          : modulo === 'personas'
            ? colors.personas
            : colors.primario;

  const estiloTarjeta = [
    styles.tarjeta,
    sombraTarjeta,
    {
      backgroundColor: colors.superficie,
      borderRadius: radii.md,
      borderColor: colors.borde,
      borderLeftWidth: franjaModuloAncho,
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
    opacity: 0.92,
    transform: [{ scale: 0.99 }]
  }
});

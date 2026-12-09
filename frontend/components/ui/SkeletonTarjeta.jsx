import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import { useTemaMarea } from '../theme';

/**
 * Tarjeta esqueleto animada para evitar saltos visuales y respetar "reducir movimiento".
 */
export default function SkeletonTarjeta({ modulo = 'personas', cantidad = 3 }) {
  const { colors, radii, spacing, franjaModuloAncho } = useTemaMarea();
  const [reducirMovimiento, setReducirMovimiento] = useState(false);
  const [opacidad] = useState(() => new Animated.Value(0.6));

  const colorFranja =
    modulo === 'redes'
      ? colors.redes
      : modulo === 'telefonos'
        ? colors.telefonos
        : modulo === 'reportes'
          ? colors.reportes
          : colors.personas;

  useEffect(() => {
    let activo = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((habilitado) => {
        if (activo) setReducirMovimiento(Boolean(habilitado));
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    if (reducirMovimiento) return undefined;
    const animacion = Animated.loop(
      Animated.sequence([
        Animated.timing(opacidad, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacidad, { toValue: 0.45, duration: 700, useNativeDriver: true })
      ])
    );
    animacion.start();
    return () => animacion.stop();
  }, [reducirMovimiento, opacidad]);

  return (
    <View accessibilityLabel="Cargando elementos" accessibilityRole="progressbar">
      {Array.from({ length: cantidad }).map((_, idx) => (
        <Animated.View
          key={idx}
          style={[
            styles.tarjeta,
            {
              opacity: reducirMovimiento ? 0.75 : opacidad,
              backgroundColor: colors.superficie,
              borderColor: colors.borde,
              borderRadius: radii.md,
              borderLeftWidth: franjaModuloAncho,
              borderLeftColor: colorFranja,
              padding: spacing.md,
              marginBottom: spacing.md
            }
          ]}
        >
          <View style={[styles.fila, { gap: spacing.sm }]}>
            <View
              style={[
                styles.avatar,
                { backgroundColor: colors.superficieAlta, borderRadius: radii.md }
              ]}
            />
            <View style={{ flex: 1, gap: spacing.xs }}>
              <View
                style={[
                  styles.linea,
                  { width: '62%', height: 16, backgroundColor: colors.superficieAlta, borderRadius: radii.sm }
                ]}
              />
              <View
                style={[
                  styles.linea,
                  { width: '44%', height: 12, backgroundColor: colors.superficieAlta, borderRadius: radii.sm }
                ]}
              />
              <View
                style={[
                  styles.linea,
                  { width: '55%', height: 10, backgroundColor: colors.superficieAlta, borderRadius: radii.sm }
                ]}
              />
            </View>
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderWidth: 1
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  avatar: {
    width: 48,
    height: 48
  },
  linea: {
    overflow: 'hidden'
  }
});

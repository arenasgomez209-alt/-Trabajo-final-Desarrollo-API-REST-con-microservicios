import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTemaMarea } from '../theme';
import { IconoMarea } from './icons';

/**
 * Notificación rápida en pantalla que no bloquea el flujo del usuario.
 */
export default function ToastMarea({
  visible,
  mensaje,
  tipo = 'exito', // 'exito' | 'info' | 'aviso' | 'error'
  onCerrar,
  duracionMs = 3500
}) {
  const { colors, radii, spacing, typography, sombraTarjeta, franjaModuloAncho } = useTemaMarea();

  useEffect(() => {
    if (!visible || !duracionMs || !onCerrar) return undefined;
    const id = setTimeout(onCerrar, duracionMs);
    return () => clearTimeout(id);
  }, [visible, duracionMs, onCerrar]);

  if (!visible || !mensaje) return null;

  const acento =
    tipo === 'error'
      ? colors.error
      : tipo === 'aviso'
        ? colors.aviso
        : tipo === 'info'
          ? colors.info
          : colors.exito;

  const fondo = tipo === 'error' ? colors.errorSuave : colors.superficie;
  const icono =
    tipo === 'error'
      ? 'alert-circle'
      : tipo === 'aviso'
        ? 'time'
        : tipo === 'info'
          ? 'information-circle'
          : 'checkmark-circle';

  return (
    <View
      pointerEvents="box-none"
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={[styles.contenedor, { paddingHorizontal: spacing.md, bottom: spacing.lg }]}
    >
      <View
        style={[
          styles.toast,
          sombraTarjeta,
          {
            backgroundColor: fondo,
            borderColor: acento,
            borderLeftWidth: franjaModuloAncho,
            borderRadius: radii.md,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            gap: spacing.sm
          }
        ]}
      >
        <IconoMarea nombre={icono} size={20} color={acento} />
        <Text maxFontSizeMultiplier={1.5} style={[typography.etiqueta, { color: colors.texto, flex: 1 }]}>
          {mensaje}
        </Text>
        {onCerrar ? (
          <Pressable
            onPress={onCerrar}
            accessibilityRole="button"
            accessibilityLabel="Cerrar notificación"
            style={styles.cerrarBtn}
          >
            <IconoMarea nombre="close" size={18} color={colors.textoSuave} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 50,
    alignItems: 'center'
  },
  toast: {
    width: '100%',
    maxWidth: 560,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center'
  },
  cerrarBtn: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center'
  }
});

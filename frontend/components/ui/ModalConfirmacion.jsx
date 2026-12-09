import { Modal, StyleSheet, Text, View } from 'react-native';
import { useTemaMarea } from '../theme';
import Boton from './Boton';
import { IconoMarea } from './icons';

/**
 * Diálogo de confirmación accesible para acciones destructivas (funciona igual en móvil y web).
 */
export default function ModalConfirmacion({
  visible,
  titulo = 'Confirmar acción',
  mensaje,
  textoConfirmar = 'Eliminar',
  textoCancelar = 'Cancelar',
  cargando = false,
  onConfirmar,
  onCancelar
}) {
  const { colors, radii, spacing, typography, sombraTarjeta } = useTemaMarea();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancelar}>
      <View style={[styles.velo, { backgroundColor: colors.veloModal, padding: spacing.md }]}>
        <View
          style={[
            styles.tarjeta,
            sombraTarjeta,
            {
              backgroundColor: colors.superficie,
              borderColor: colors.borde,
              borderRadius: radii.lg,
              padding: spacing.lg
            }
          ]}
        >
          <View style={[styles.encabezado, { gap: spacing.sm, marginBottom: spacing.sm }]}>
            <IconoMarea nombre="warning-outline" size={24} color={colors.error} />
            <Text
              maxFontSizeMultiplier={1.45}
              accessibilityRole="header"
              style={[typography.tituloSeccion, { color: colors.texto, flex: 1 }]}
            >
              {titulo}
            </Text>
          </View>

          <Text
            maxFontSizeMultiplier={1.55}
            style={[
              typography.cuerpo,
              { color: colors.textoSuave, marginBottom: spacing.lg }
            ]}
          >
            {mensaje}
          </Text>

          <View style={[styles.acciones, { gap: spacing.sm }]}>
            <Boton
              titulo={textoCancelar}
              variante="contorno"
              onPress={onCancelar}
              deshabilitado={cargando}
              style={styles.flex}
            />
            <Boton
              titulo={textoConfirmar}
              variante="peligro"
              onPress={onConfirmar}
              cargando={cargando}
              style={styles.flex}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  velo: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  tarjeta: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  acciones: {
    flexDirection: 'row'
  },
  flex: {
    flex: 1
  }
});

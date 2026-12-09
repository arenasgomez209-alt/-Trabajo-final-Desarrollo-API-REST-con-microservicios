import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTemaMarea } from '../theme';
import { IconoMarea } from './icons';

/**
 * Modal de formulario pantalla completa inspirado en ModalGenery de storeApp, adaptado a Marea.
 */
export default function ModalFormulario({ visible, onCerrar, titulo, children, pie }) {
  const { colors, radii, spacing, typography } = useTemaMarea();

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCerrar}>
      <SafeAreaView style={[styles.contenedor, { backgroundColor: colors.fondo }]}>
        <View
          style={[
            styles.cabecera,
            {
              backgroundColor: colors.superficie,
              borderBottomColor: colors.borde,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.md
            }
          ]}
        >
          <Text style={[typography.tituloSeccion, { color: colors.texto, flex: 1 }]}>
            {titulo}
          </Text>
          <Pressable
            onPress={onCerrar}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Cerrar ventana"
            style={({ pressed }) => [
              styles.botonCerrar,
              {
                backgroundColor: colors.superficieAlta,
                borderRadius: radii.md
              },
              pressed && styles.presionado
            ]}
          >
            <IconoMarea nombre="close" size={22} color={colors.texto} />
          </Pressable>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.marcoContenido}>{children}</View>
          </ScrollView>

          {pie ? (
            <View
              style={[
                styles.pie,
                {
                  backgroundColor: colors.superficie,
                  borderTopColor: colors.borde,
                  padding: spacing.md
                }
              ]}
            >
              <View style={styles.marcoContenido}>{pie}</View>
            </View>
          ) : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1
  },
  contenedor: {
    flex: 1
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    gap: 12
  },
  botonCerrar: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  pie: {
    borderTopWidth: 1
  },
  marcoContenido: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center'
  },
  presionado: {
    opacity: 0.8
  }
});

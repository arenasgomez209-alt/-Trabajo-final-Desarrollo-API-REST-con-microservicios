import { Picker } from '@react-native-picker/picker';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useTemaMarea } from '../theme';

/**
 * Selector desplegable estilizado con paleta Marea claro/oscuro.
 */
export default function SelectorLista({
  etiqueta,
  valorSeleccionado,
  onValorCambiado,
  opciones = [],
  placeholder = 'Seleccione una opción...',
  habilitado = true,
  error
}) {
  const { colors, radii, spacing, typography, objetivoTactil } = useTemaMarea();

  return (
    <View style={[styles.grupo, { marginTop: spacing.md }]}>
      {etiqueta ? (
        <Text style={[typography.etiqueta, { color: colors.texto, marginBottom: spacing.xs }]}>
          {etiqueta}
        </Text>
      ) : null}

      <View
        style={[
          styles.marco,
          {
            minHeight: objetivoTactil.minHeight,
            borderRadius: radii.md,
            borderColor: error ? colors.error : colors.borde,
            backgroundColor: colors.superficieAlta
          },
          !habilitado && styles.deshabilitado
        ]}
      >
        <Picker
          selectedValue={valorSeleccionado}
          onValueChange={onValorCambiado}
          enabled={habilitado}
          dropdownIconColor={colors.textoSuave}
          style={[
            styles.picker,
            {
              color: colors.texto,
              height: Platform.OS === 'ios' ? 140 : 50
            }
          ]}
        >
          {placeholder !== null ? (
            <Picker.Item label={placeholder} value="" color={colors.textoSuave} />
          ) : null}
          {opciones.map((item) => (
            <Picker.Item
              key={String(item.value)}
              label={item.label}
              value={item.value}
              color={colors.texto}
            />
          ))}
        </Picker>
      </View>

      {error ? (
        <Text style={[typography.detalle, { color: colors.error, marginTop: spacing.xs }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: {
    width: '100%'
  },
  marco: {
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'center'
  },
  deshabilitado: {
    opacity: 0.6
  },
  picker: {
    width: '100%',
    backgroundColor: 'transparent'
  }
});

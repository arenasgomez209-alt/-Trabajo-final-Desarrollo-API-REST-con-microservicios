import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTemaMarea } from '../theme';
import { IconoMarea } from './icons';

/**
 * Campo de texto reutilizable con etiqueta, soporte de contraseña, ayuda y error inline.
 */
export default function CampoTexto({
  etiqueta,
  valor,
  onChangeText,
  placeholder,
  error,
  ayuda,
  esPassword = false,
  multiline = false,
  style,
  ...inputProps
}) {
  const { colors, radii, spacing, typography, objetivoTactil } = useTemaMarea();
  const [mostrarClave, setMostrarClave] = useState(false);

  return (
    <View style={[styles.grupo, { marginTop: spacing.md }]}>
      {etiqueta ? (
        <Text
          style={[
            typography.etiqueta,
            { color: colors.texto, marginBottom: spacing.xs }
          ]}
        >
          {etiqueta}
        </Text>
      ) : null}

      <View
        style={[
          styles.contenedorInput,
          {
            minHeight: objetivoTactil.minHeight,
            borderRadius: radii.md,
            borderColor: error ? colors.error : colors.borde,
            backgroundColor: colors.superficieAlta,
            paddingHorizontal: spacing.md
          },
          multiline && styles.contenedorMultilinea
        ]}
      >
        <TextInput
          value={valor}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textoSuave}
          secureTextEntry={esPassword && !mostrarClave}
          multiline={multiline}
          accessibilityLabel={etiqueta || placeholder}
          style={[
            typography.cuerpo,
            styles.input,
            { color: colors.texto },
            multiline && styles.inputMultilinea,
            style
          ]}
          {...inputProps}
        />

        {esPassword ? (
          <Pressable
            onPress={() => setMostrarClave((prev) => !prev)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={mostrarClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            style={styles.botonOjo}
          >
            <IconoMarea
              nombre={mostrarClave ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color={colors.textoSuave}
            />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.detalle, { color: colors.error, marginTop: spacing.xs }]}
        >
          {error}
        </Text>
      ) : ayuda ? (
        <Text style={[typography.detalle, { color: colors.textoSuave, marginTop: spacing.xs }]}>
          {ayuda}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: {
    width: '100%'
  },
  contenedorInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1
  },
  contenedorMultilinea: {
    alignItems: 'flex-start',
    paddingVertical: 8
  },
  input: {
    flex: 1,
    paddingVertical: 10
  },
  inputMultilinea: {
    minHeight: 84,
    textAlignVertical: 'top'
  },
  botonOjo: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center'
  }
});

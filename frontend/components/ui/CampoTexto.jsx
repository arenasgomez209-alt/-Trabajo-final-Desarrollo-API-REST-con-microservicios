import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTemaMarea } from '../theme';
import { IconoMarea } from './icons';

/**
 * Campo de texto con fondo surfaceAlt, borde border (y borde dark al enfocarse) y error con icono.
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
  inputRef,
  accessibilityHint,
  onFocus,
  onBlur,
  style,
  ...inputProps
}) {
  const { colors, radii, spacing, typography, objetivoTactil } = useTemaMarea();
  const [mostrarClave, setMostrarClave] = useState(false);
  const [enfocado, setEnfocado] = useState(false);

  const colorBorde = error ? colors.error : enfocado ? colors.dark : colors.border;

  return (
    <View style={[styles.grupo, { marginTop: spacing.md }]}>
      {etiqueta ? (
        <Text
          maxFontSizeMultiplier={1.5}
          style={[
            typography.etiqueta,
            { color: colors.text, marginBottom: spacing.xs }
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
            borderColor: colorBorde,
            borderWidth: enfocado ? 1.5 : 1,
            backgroundColor: colors.surfaceAlt,
            paddingHorizontal: spacing.md
          },
          multiline && styles.contenedorMultilinea
        ]}
      >
        <TextInput
          ref={inputRef}
          value={valor}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={esPassword && !mostrarClave}
          multiline={multiline}
          maxFontSizeMultiplier={1.5}
          accessibilityLabel={etiqueta || placeholder}
          accessibilityHint={accessibilityHint}
          onFocus={(e) => {
            setEnfocado(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setEnfocado(false);
            onBlur?.(e);
          }}
          style={[
            typography.cuerpo,
            styles.input,
            { color: colors.text },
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
            accessibilityHint="Alterna la visibilidad de la contraseña"
            style={styles.botonOjo}
          >
            <IconoMarea
              nombre={mostrarClave ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color={colors.textMuted}
            />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <View style={[styles.filaError, { marginTop: spacing.xs, gap: spacing.xs }]}>
          <IconoMarea nombre="alert-circle-outline" size={16} color={colors.error} />
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={1.5}
            style={[typography.detalle, { color: colors.error, flex: 1 }]}
          >
            {error}
          </Text>
        </View>
      ) : ayuda ? (
        <Text
          maxFontSizeMultiplier={1.5}
          style={[typography.detalle, { color: colors.textMuted, marginTop: spacing.xs }]}
        >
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
    alignItems: 'center'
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
  },
  filaError: {
    flexDirection: 'row',
    alignItems: 'center'
  }
});

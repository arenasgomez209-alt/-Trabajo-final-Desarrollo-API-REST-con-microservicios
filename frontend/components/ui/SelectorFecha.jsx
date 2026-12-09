import DateTimePicker from '@react-native-community/datetimepicker';
import { createElement, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTemaMarea } from '../theme';
import Boton from './Boton';
import { IconoMarea } from './icons';

function formatearFechaISO(date) {
  const anio = date.getFullYear();
  const mes = String(date.getMonth() + 1).padStart(2, '0');
  const dia = String(date.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function parsearFechaLocal(valor) {
  if (!valor || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return new Date(2000, 0, 1);
  }
  const [anio, mes, dia] = valor.split('-').map(Number);
  return new Date(anio, mes - 1, dia);
}

/**
 * Selector visual de fecha (calendario nativo en Web, iOS y Android) con salida AAAA-MM-DD.
 */
export default function SelectorFecha({ etiqueta, valor, onChangeFecha, error }) {
  const { colors, radii, spacing, typography, objetivoTactil, esOscuro } = useTemaMarea();
  const [mostrarPicker, setMostrarPicker] = useState(false);

  const hoy = new Date();
  const hoyISO = formatearFechaISO(hoy);

  return (
    <View style={[styles.grupo, { marginTop: spacing.md }]}>
      {etiqueta ? (
        <Text style={[typography.etiqueta, { color: colors.texto, marginBottom: spacing.xs }]}>
          {etiqueta}
        </Text>
      ) : null}

      {Platform.OS === 'web' ? (
        <View
          style={[
            styles.campo,
            {
              minHeight: objetivoTactil.minHeight,
              borderRadius: radii.md,
              borderColor: error ? colors.error : colors.borde,
              backgroundColor: colors.superficieAlta,
              paddingHorizontal: spacing.md
            }
          ]}
        >
          <IconoMarea nombre="calendar-outline" size={20} color={colors.primario} />
          <View style={[styles.webInputWrap, { marginLeft: spacing.sm }]}>
            {createElement('input', {
              type: 'date',
              value: valor || '',
              max: hoyISO,
              'aria-label': etiqueta || 'Fecha de nacimiento',
              onChange: (e) => onChangeFecha(e?.target?.value || ''),
              style: {
                width: '100%',
                minHeight: 40,
                border: 'none',
                outline: 'none',
                backgroundColor: 'transparent',
                color: colors.texto,
                fontSize: 15,
                fontFamily: 'inherit',
                colorScheme: esOscuro ? 'dark' : 'light'
              }
            })}
          </View>
        </View>
      ) : (
        <>
          <Pressable
            onPress={() => setMostrarPicker((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={etiqueta || 'Seleccionar fecha'}
            style={({ pressed }) => [
              styles.campo,
              {
                minHeight: objetivoTactil.minHeight,
                borderRadius: radii.md,
                borderColor: error ? colors.error : colors.borde,
                backgroundColor: colors.superficieAlta,
                paddingHorizontal: spacing.md
              },
              pressed && styles.presionado
            ]}
          >
            <IconoMarea nombre="calendar-outline" size={20} color={colors.primario} />
            <Text
              style={[
                typography.cuerpo,
                styles.textoFecha,
                {
                  color: valor ? colors.texto : colors.textoSuave,
                  marginLeft: spacing.sm
                }
              ]}
            >
              {valor || 'Toca para elegir en el calendario'}
            </Text>
            <IconoMarea nombre="chevron-down" size={18} color={colors.textoSuave} />
          </Pressable>

          {mostrarPicker ? (
            <View style={{ marginTop: spacing.sm }}>
              <DateTimePicker
                value={parsearFechaLocal(valor)}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                maximumDate={hoy}
                onChange={(event, fechaSeleccionada) => {
                  if (Platform.OS === 'android') {
                    setMostrarPicker(false);
                  }
                  if (event?.type === 'dismissed') return;
                  if (fechaSeleccionada) {
                    onChangeFecha(formatearFechaISO(fechaSeleccionada));
                  }
                }}
              />
              {Platform.OS === 'ios' ? (
                <Boton
                  titulo="Listo"
                  variante="suave"
                  onPress={() => setMostrarPicker(false)}
                  style={{ marginTop: spacing.xs }}
                />
              ) : null}
            </View>
          ) : null}
        </>
      )}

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
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1
  },
  webInputWrap: {
    flex: 1,
    justifyContent: 'center'
  },
  textoFecha: {
    flex: 1
  },
  presionado: {
    opacity: 0.9
  }
});

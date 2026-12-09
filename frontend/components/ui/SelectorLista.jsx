import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTemaMarea } from '../theme';
import { IconoMarea } from './icons';

/**
 * Selector desplegable con modal propio tematizado Marea (claro/oscuro en Web, iOS y Android).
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
  const { colors, radii, spacing, typography, objetivoTactil, sombraTarjeta } = useTemaMarea();
  const [abierto, setAbierto] = useState(false);

  const opcionActiva = useMemo(
    () => opciones.find((op) => String(op.value) === String(valorSeleccionado)),
    [opciones, valorSeleccionado]
  );

  const textoMostrar = opcionActiva?.label || placeholder || 'Seleccione una opción...';

  return (
    <View style={[styles.grupo, { marginTop: spacing.md }]}>
      {etiqueta ? (
        <Text style={[typography.etiqueta, { color: colors.texto, marginBottom: spacing.xs }]}>
          {etiqueta}
        </Text>
      ) : null}

      <Pressable
        onPress={() => {
          if (habilitado) setAbierto(true);
        }}
        disabled={!habilitado}
        accessibilityRole="button"
        accessibilityLabel={etiqueta || placeholder}
        accessibilityState={{ disabled: !habilitado, expanded: abierto }}
        style={({ pressed }) => [
          styles.campo,
          {
            minHeight: objetivoTactil.minHeight,
            borderRadius: radii.md,
            borderColor: error ? colors.error : colors.borde,
            backgroundColor: colors.superficieAlta,
            paddingHorizontal: spacing.md
          },
          !habilitado && styles.deshabilitado,
          pressed && habilitado && styles.presionado
        ]}
      >
        <Text
          numberOfLines={1}
          style={[
            typography.cuerpo,
            styles.textoCampo,
            { color: opcionActiva ? colors.texto : colors.textoSuave }
          ]}
        >
          {textoMostrar}
        </Text>
        <IconoMarea name="chevron-down" size={20} color={colors.textoSuave} />
      </Pressable>

      {error ? (
        <Text style={[typography.detalle, { color: colors.error, marginTop: spacing.xs }]}>
          {error}
        </Text>
      ) : null}

      <Modal
        visible={abierto}
        transparent
        animationType="fade"
        onRequestClose={() => setAbierto(false)}
      >
        <Pressable
          onPress={() => setAbierto(false)}
          style={[styles.velo, { backgroundColor: colors.veloModal, padding: spacing.md }]}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.tarjetaModal,
              sombraTarjeta,
              {
                backgroundColor: colors.superficie,
                borderColor: colors.borde,
                borderRadius: radii.lg
              }
            ]}
          >
            <View
              style={[
                styles.cabeceraModal,
                {
                  borderBottomColor: colors.borde,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.md
                }
              ]}
            >
              <Text style={[typography.tituloSeccion, { color: colors.texto, flex: 1 }]}>
                {etiqueta || 'Selecciona una opción'}
              </Text>
              <Pressable
                onPress={() => setAbierto(false)}
                accessibilityRole="button"
                accessibilityLabel="Cerrar lista"
                style={[
                  styles.botonCerrar,
                  { backgroundColor: colors.superficieAlta, borderRadius: radii.sm }
                ]}
              >
                <IconoMarea nombre="close" size={20} color={colors.texto} />
              </Pressable>
            </View>

            <ScrollView style={styles.listaScroll}>
              {placeholder !== null ? (
                <Pressable
                  onPress={() => {
                    onValorCambiado('');
                    setAbierto(false);
                  }}
                  style={({ pressed }) => [
                    styles.opcionFila,
                    {
                      borderBottomColor: colors.borde,
                      paddingHorizontal: spacing.md,
                      backgroundColor: pressed ? colors.superficieAlta : colors.superficie
                    }
                  ]}
                >
                  <Text style={[typography.cuerpo, { color: colors.textoSuave, flex: 1 }]}>
                    {placeholder}
                  </Text>
                </Pressable>
              ) : null}

              {opciones.length === 0 ? (
                <View style={{ padding: spacing.lg, alignItems: 'center' }}>
                  <Text style={[typography.subtitulo, { color: colors.textoSuave }]}>
                    No hay opciones disponibles
                  </Text>
                </View>
              ) : (
                opciones.map((item) => {
                  const activa = String(item.value) === String(valorSeleccionado);
                  return (
                    <Pressable
                      key={String(item.value)}
                      onPress={() => {
                        onValorCambiado(item.value);
                        setAbierto(false);
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: activa }}
                      style={({ pressed }) => [
                        styles.opcionFila,
                        {
                          borderBottomColor: colors.borde,
                          paddingHorizontal: spacing.md,
                          backgroundColor: activa
                            ? colors.primarioSuave
                            : pressed
                              ? colors.superficieAlta
                              : colors.superficie
                        }
                      ]}
                    >
                      <Text
                        style={[
                          typography.cuerpo,
                          {
                            color: activa ? colors.primario : colors.texto,
                            fontWeight: activa ? '700' : '500',
                            flex: 1
                          }
                        ]}
                      >
                        {item.label}
                      </Text>
                      {activa ? (
                        <IconoMarea nombre="checkmark-circle" size={20} color={colors.primario} />
                      ) : null}
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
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
    borderWidth: 1,
    gap: 8
  },
  textoCampo: {
    flex: 1
  },
  deshabilitado: {
    opacity: 0.6
  },
  presionado: {
    opacity: 0.9
  },
  velo: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  tarjetaModal: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '72%',
    borderWidth: 1,
    overflow: 'hidden'
  },
  cabeceraModal: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    gap: 8
  },
  botonCerrar: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center'
  },
  listaScroll: {
    width: '100%'
  },
  opcionFila: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 8
  }
});

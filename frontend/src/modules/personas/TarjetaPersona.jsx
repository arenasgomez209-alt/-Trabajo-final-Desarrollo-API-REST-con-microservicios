import { memo } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTemaMarea } from '../../../components/theme';
import TarjetaMarea from '../../../components/ui/TarjetaMarea';
import { IconoMarea } from '../../../components/ui/icons';

function abrirTelefono(numero) {
  const limpio = String(numero || '').replace(/\s+/g, '');
  if (!limpio) return;
  Linking.openURL(`tel:${limpio}`).catch(() => {});
}

function abrirUrlPerfil(url) {
  const limpia = String(url || '').trim();
  if (!/^https?:\/\//i.test(limpia)) return;
  Linking.openURL(limpia).catch(() => {});
}

function TarjetaPersonaBase({ item, onPress }) {
  const { colors, radii, spacing, typography } = useTemaMarea();
  const telefonos = Array.isArray(item.telefonos) ? item.telefonos : [];
  const perfiles = Array.isArray(item.perfiles) ? item.perfiles : [];

  return (
    <TarjetaMarea modulo="personas">
      <Pressable
        onPress={() => onPress(item.id)}
        accessibilityRole="button"
        accessibilityLabel={`Persona ${item.nombre} ${item.apellido}, ${item.ciudad}, ${item.edad} años`}
        accessibilityHint="Toca para editar sus datos o gestionar sus teléfonos y redes"
        style={({ pressed }) => [styles.filaEntre, pressed && styles.presionado]}
      >
        <View
          style={[
            styles.avatar,
            {
              backgroundColor: colors.primarioSuave,
              borderRadius: radii.md
            }
          ]}
        >
          <Text maxFontSizeMultiplier={1.4} style={[typography.tituloSeccion, { color: colors.personas }]}>
            {String(item.nombre || '?').charAt(0).toUpperCase()}
          </Text>
        </View>

        <View style={styles.flex}>
          <Text maxFontSizeMultiplier={1.45} style={[typography.tituloSeccion, { color: colors.texto }]}>
            {item.nombre} {item.apellido}
          </Text>
          <Text maxFontSizeMultiplier={1.5} style={[typography.subtitulo, { color: colors.textoSuave }]}>
            {item.ciudad} · {item.edad} años
          </Text>
          <Text maxFontSizeMultiplier={1.5} style={[typography.detalle, { color: colors.textoSuave }]}>
            Nacimiento: {item.fecha_nacimiento}
          </Text>
        </View>

        <IconoMarea nombre="chevron-forward" size={20} color={colors.textoSuave} />
      </Pressable>

      <View
        style={[
          styles.seccionExtra,
          {
            borderTopColor: colors.borde,
            marginTop: spacing.sm,
            paddingTop: spacing.sm,
            gap: spacing.xs
          }
        ]}
      >
        {/* Teléfonos interactivos */}
        <View style={[styles.bloqueRelacion, { gap: spacing.xs }]}>
          <IconoMarea nombre="call-outline" size={16} color={colors.telefonos} />
          <View style={styles.flex}>
            {telefonos.length === 0 ? (
              <Text maxFontSizeMultiplier={1.5} style={[typography.detalle, { color: colors.textoSuave }]}>
                Sin teléfonos registrados
              </Text>
            ) : (
              <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
                {telefonos.map((tel) => (
                  <Pressable
                    key={tel.id}
                    onPress={() => abrirTelefono(tel.numero)}
                    accessibilityRole="button"
                    accessibilityLabel={`Llamar al ${tel.numero} (${tel.tipo})`}
                    accessibilityHint="Abre el marcador telefónico"
                    style={({ pressed }) => [
                      styles.chipDato,
                      {
                        backgroundColor: pressed ? colors.primarioSuave : colors.superficieAlta,
                        borderColor: colors.telefonos,
                        borderRadius: radii.sm
                      }
                    ]}
                  >
                    <Text maxFontSizeMultiplier={1.45} style={[typography.detalle, { color: colors.texto }]}>
                      {tel.numero} ({tel.tipo})
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </View>

        {/* Perfiles sociales interactivos */}
        <View style={[styles.bloqueRelacion, { gap: spacing.xs }]}>
          <IconoMarea nombre="share-social-outline" size={16} color={colors.redes} />
          <View style={styles.flex}>
            {perfiles.length === 0 ? (
              <Text maxFontSizeMultiplier={1.5} style={[typography.detalle, { color: colors.textoSuave }]}>
                Sin perfiles sociales
              </Text>
            ) : (
              <View style={{ gap: spacing.xs }}>
                {perfiles.map((perf) => (
                  <Pressable
                    key={`${perf.red_social_id}-${perf.usuario_id}`}
                    onPress={() => abrirUrlPerfil(perf.url_perfil)}
                    accessibilityRole="link"
                    accessibilityLabel={`Abrir ${perf.red_social}: ${perf.url_perfil}`}
                    style={({ pressed }) => [
                      styles.perfilFila,
                      {
                        backgroundColor: pressed ? colors.primarioSuave : colors.superficieAlta,
                        borderColor: colors.redes,
                        borderRadius: radii.sm
                      }
                    ]}
                  >
                    <Text maxFontSizeMultiplier={1.45} style={[typography.detalle, { color: colors.redes }]}>
                      {perf.red_social}:
                    </Text>
                    <Text
                      numberOfLines={1}
                      maxFontSizeMultiplier={1.45}
                      style={[typography.detalle, { color: colors.textoSuave, flex: 1 }]}
                    >
                      {perf.url_perfil}
                    </Text>
                    <IconoMarea nombre="open-outline" size={14} color={colors.redes} />
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </View>
      </View>
    </TarjetaMarea>
  );
}

const TarjetaPersona = memo(TarjetaPersonaBase);
export default TarjetaPersona;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  filaEntre: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  presionado: { opacity: 0.85 },
  avatar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  seccionExtra: { borderTopWidth: 1 },
  bloqueRelacion: { flexDirection: 'row', alignItems: 'flex-start' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  chipDato: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
    minHeight: 34,
    justifyContent: 'center'
  },
  perfilFila: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
    minHeight: 34,
    gap: 6
  }
});

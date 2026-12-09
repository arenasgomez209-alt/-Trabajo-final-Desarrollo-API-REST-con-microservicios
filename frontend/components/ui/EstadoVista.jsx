import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTemaMarea } from '../theme';
import Boton from './Boton';
import { IconoMarea } from './icons';

/**
 * Representa estados globales de lista: cargando (con aviso de Render), error o vacío con acción.
 */
export default function EstadoVista({
  tipo = 'vacio', // 'cargando' | 'vacio' | 'error'
  titulo,
  mensaje,
  icono = 'folder-open-outline',
  accionTexto,
  onAccion,
  colorModulo
}) {
  const { colors, radii, spacing, typography } = useTemaMarea();
  const acento = colorModulo || colors.primario;

  if (tipo === 'cargando') {
    return (
      <View
        style={[
          styles.caja,
          {
            backgroundColor: colors.superficie,
            borderColor: colors.borde,
            borderRadius: radii.lg,
            padding: spacing.lg,
            marginTop: spacing.md
          }
        ]}
      >
        <ActivityIndicator size="large" color={acento} />
        <Text
          style={[
            typography.tituloSeccion,
            { color: colors.texto, marginTop: spacing.md, textAlign: 'center' }
          ]}
        >
          {titulo || 'Cargando información...'}
        </Text>
        {mensaje ? (
          <Text
            style={[
              typography.subtitulo,
              { color: colors.textoSuave, marginTop: spacing.xs, textAlign: 'center' }
            ]}
          >
            {mensaje}
          </Text>
        ) : null}
      </View>
    );
  }

  const esError = tipo === 'error';
  const iconoFinal = esError ? 'cloud-offline-outline' : icono;
  const colorIcono = esError ? colors.error : acento;

  return (
    <View
      style={[
        styles.caja,
        {
          backgroundColor: colors.superficie,
          borderColor: colors.borde,
          borderRadius: radii.lg,
          padding: spacing.lg,
          marginTop: spacing.md
        }
      ]}
    >
      <View
        style={[
          styles.circulo,
          {
            backgroundColor: colors.superficieAlta,
            borderRadius: radii.lg
          }
        ]}
      >
        <IconoMarea nombre={iconoFinal} size={28} color={colorIcono} />
      </View>

      <Text
        style={[
          typography.tituloSeccion,
          { color: colors.texto, marginTop: spacing.md, textAlign: 'center' }
        ]}
      >
        {titulo || (esError ? 'No pudimos conectar con el servidor' : 'Aún no hay registros')}
      </Text>

      {mensaje ? (
        <Text
          style={[
            typography.subtitulo,
            { color: colors.textoSuave, marginTop: spacing.xs, textAlign: 'center' }
          ]}
        >
          {mensaje}
        </Text>
      ) : null}

      {accionTexto && onAccion ? (
        <Boton
          titulo={accionTexto}
          variante={esError ? 'primario' : 'suave'}
          onPress={onAccion}
          style={{ marginTop: spacing.md, minWidth: 180 }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  caja: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  circulo: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center'
  }
});

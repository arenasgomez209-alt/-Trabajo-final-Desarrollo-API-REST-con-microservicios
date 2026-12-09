import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTemaMarea } from '../../../components/theme';
import BannerEstado from '../../../components/ui/BannerEstado';
import Boton from '../../../components/ui/Boton';
import EncabezadoModulo from '../../../components/ui/EncabezadoModulo';
import EstadoVista from '../../../components/ui/EstadoVista';
import ModalConfirmacion from '../../../components/ui/ModalConfirmacion';
import TarjetaMarea from '../../../components/ui/TarjetaMarea';
import { IconPerfil, IconoMarea } from '../../../components/ui/icons';
import { useAuth } from '../../context/AuthContext';

export default function PerfilModule() {
  const { colors, radii, spacing, typography, esOscuro } = useTemaMarea();
  const { usuario, refrescarPerfil, cerrarSesion } = useAuth();

  const [cargando, setCargando] = useState(!usuario);
  const [refrescando, setRefrescando] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [confirmSalir, setConfirmSalir] = useState(false);

  const cargarPerfil = useCallback(
    async (esRefresh = false) => {
      if (!esRefresh) setCargando(true);
      setErrorCarga('');
      try {
        await refrescarPerfil();
      } catch (err) {
        setErrorCarga(err.message);
      } finally {
        setCargando(false);
        setRefrescando(false);
      }
    },
    [refrescarPerfil]
  );

  useEffect(() => {
    let activo = true;
    (async () => {
      try {
        await refrescarPerfil();
      } catch (err) {
        if (activo) setErrorCarga(err.message);
      } finally {
        if (activo) setCargando(false);
      }
    })();
    return () => {
      activo = false;
    };
  }, [refrescarPerfil]);

  const proveedores = Array.isArray(usuario?.proveedores) ? usuario.proveedores : [];

  return (
    <SafeAreaView style={[styles.seguro, { backgroundColor: colors.fondo }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={() => {
              setRefrescando(true);
              cargarPerfil(true);
            }}
          />
        }
      >
        <View style={styles.marco}>
          <EncabezadoModulo
            icono={<IconPerfil size={24} activo />}
            titulo="Mi Perfil"
            subtitulo="Información de tu cuenta y seguridad"
            colorAcento={colors.primario}
          />

          {errorCarga ? (
            <BannerEstado
              tipo="error"
              mensaje={errorCarga}
              accionTexto="Reintentar"
              onAccion={() => cargarPerfil(false)}
              onCerrar={() => setErrorCarga('')}
            />
          ) : null}

          {cargando && !usuario ? (
            <EstadoVista tipo="cargando" titulo="Cargando perfil de cuenta..." />
          ) : !usuario ? (
            <EstadoVista
              tipo="error"
              titulo="No pudimos obtener tus datos"
              mensaje={errorCarga || 'Intenta actualizar nuevamente.'}
              accionTexto="Reintentar"
              onAccion={() => cargarPerfil(false)}
            />
          ) : (
            <>
              <TarjetaMarea modulo="primario">
                <View style={[styles.filaPerfil, { gap: spacing.md }]}>
                  <View
                    style={[
                      styles.avatar,
                      {
                        backgroundColor: colors.primarioSuave,
                        borderRadius: radii.lg
                      }
                    ]}
                  >
                    <Text style={[typography.tituloPantalla, { color: colors.primario }]}>
                      {String(usuario.nombre || 'U').charAt(0).toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.flex}>
                    <Text style={[typography.tituloSeccion, { color: colors.texto }]}>
                      {usuario.nombre}
                    </Text>
                    <Text style={[typography.subtitulo, { color: colors.textoSuave }]}>
                      {usuario.correo}
                    </Text>
                    <View style={[styles.estadoFila, { marginTop: spacing.xs, gap: spacing.xs }]}>
                      <IconoMarea
                        nombre={usuario.verificada ? 'shield-checkmark' : 'time-outline'}
                        size={16}
                        color={usuario.verificada ? colors.exito : colors.aviso}
                      />
                      <Text
                        style={[
                          typography.detalle,
                          { color: usuario.verificada ? colors.exito : colors.aviso }
                        ]}
                      >
                        {usuario.verificada ? 'Cuenta verificada' : 'Pendiente de verificación'}
                      </Text>
                    </View>
                  </View>
                </View>
              </TarjetaMarea>

              <TarjetaMarea modulo="redes">
                <Text style={[typography.tituloSeccion, { color: colors.texto }]}>
                  Métodos de acceso vinculados
                </Text>
                <Text
                  style={[
                    typography.subtitulo,
                    { color: colors.textoSuave, marginBottom: spacing.sm }
                  ]}
                >
                  Proveedores habilitados para esta cuenta
                </Text>

                <View style={[styles.chipsFila, { gap: spacing.sm }]}>
                  {(proveedores.length > 0 ? proveedores : ['correo']).map((prov) => (
                    <View
                      key={prov}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: colors.primarioSuave,
                          borderColor: colors.borde,
                          borderRadius: radii.md,
                          paddingHorizontal: spacing.md,
                          paddingVertical: spacing.sm
                        }
                      ]}
                    >
                      <IconoMarea
                        nombre={
                          prov === 'google'
                            ? 'logo-google'
                            : prov === 'facebook'
                              ? 'logo-facebook'
                              : 'mail-outline'
                        }
                        size={16}
                        color={colors.primario}
                      />
                      <Text style={[typography.etiqueta, { color: colors.primario }]}>
                        {prov.charAt(0).toUpperCase() + prov.slice(1)}
                      </Text>
                    </View>
                  ))}
                </View>
              </TarjetaMarea>

              <TarjetaMarea modulo="primario">
                <Text style={[typography.tituloSeccion, { color: colors.texto }]}>
                  Apariencia y sesión
                </Text>
                <Text style={[typography.subtitulo, { color: colors.textoSuave, marginTop: spacing.xs }]}>
                  Tema actual: {esOscuro ? 'Modo oscuro (Marea)' : 'Modo claro (Marea)'} según la
                  configuración de tu dispositivo.
                </Text>
                <Text style={[typography.detalle, { color: colors.textoSuave, marginTop: spacing.xs }]}>
                  Tu sesión se guarda cifrada con almacenamiento seguro y nunca almacenamos tu
                  contraseña.
                </Text>
              </TarjetaMarea>

              <Boton
                titulo="Cerrar sesión"
                variante="peligro"
                icono="log-out-outline"
                onPress={() => setConfirmSalir(true)}
                style={{ marginTop: spacing.sm }}
              />
            </>
          )}
        </View>
      </ScrollView>

      <ModalConfirmacion
        visible={confirmSalir}
        titulo="Cerrar sesión"
        mensaje="¿Seguro que quieres salir de tu cuenta en este dispositivo?"
        textoConfirmar="Cerrar sesión"
        onCancelar={() => setConfirmSalir(false)}
        onConfirmar={async () => {
          setConfirmSalir(false);
          await cerrarSesion();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  seguro: { flex: 1 },
  flex: { flex: 1 },
  marco: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  filaPerfil: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  estadoFila: { flexDirection: 'row', alignItems: 'center' },
  chipsFila: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, gap: 6 }
});

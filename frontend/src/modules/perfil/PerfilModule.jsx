import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTemaMarea } from '../../../components/theme';
import BannerEstado from '../../../components/ui/BannerEstado';
import Boton from '../../../components/ui/Boton';
import EncabezadoModulo from '../../../components/ui/EncabezadoModulo';
import EstadoVista from '../../../components/ui/EstadoVista';
import ModalConfirmacion from '../../../components/ui/ModalConfirmacion';
import SkeletonTarjeta from '../../../components/ui/SkeletonTarjeta';
import TarjetaMarea from '../../../components/ui/TarjetaMarea';
import { IconPerfil, IconoMarea } from '../../../components/ui/icons';
import { useAuth } from '../../context/AuthContext';
import { verificarEstadoServicios } from '../../services/wakeUpService';

export default function PerfilModule() {
  const { colors, radii, spacing, typography, esOscuro } = useTemaMarea();
  const { usuario, refrescarPerfil, cerrarSesion } = useAuth();

  const [cargando, setCargando] = useState(!usuario);
  const [refrescando, setRefrescando] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [confirmSalir, setConfirmSalir] = useState(false);
  const [estadoServicios, setEstadoServicios] = useState(null);
  const [probandoServicios, setProbandoServicios] = useState(false);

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

  async function comprobarServicios() {
    setProbandoServicios(true);
    try {
      const res = await verificarEstadoServicios();
      setEstadoServicios(res);
    } finally {
      setProbandoServicios(false);
    }
  }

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
            <SkeletonTarjeta modulo="personas" cantidad={2} />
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
                    <Text maxFontSizeMultiplier={1.4} style={[typography.tituloPantalla, { color: colors.primario }]}>
                      {String(usuario.nombre || 'U').charAt(0).toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.flex}>
                    <Text maxFontSizeMultiplier={1.45} style={[typography.tituloSeccion, { color: colors.texto }]}>
                      {usuario.nombre}
                    </Text>
                    <Text maxFontSizeMultiplier={1.5} style={[typography.subtitulo, { color: colors.textoSuave }]}>
                      {usuario.correo}
                    </Text>
                    <View style={[styles.estadoFila, { marginTop: spacing.xs, gap: spacing.xs }]}>
                      <IconoMarea
                        nombre={usuario.verificada ? 'shield-checkmark' : 'time-outline'}
                        size={16}
                        color={usuario.verificada ? colors.exito : colors.aviso}
                      />
                      <Text
                        maxFontSizeMultiplier={1.45}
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
                <Text maxFontSizeMultiplier={1.45} style={[typography.tituloSeccion, { color: colors.texto }]}>
                  Métodos de acceso vinculados
                </Text>
                <Text
                  maxFontSizeMultiplier={1.5}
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
                      <Text maxFontSizeMultiplier={1.45} style={[typography.etiqueta, { color: colors.primario }]}>
                        {prov.charAt(0).toUpperCase() + prov.slice(1)}
                      </Text>
                    </View>
                  ))}
                </View>
              </TarjetaMarea>

              <TarjetaMarea modulo="primario">
                <Text maxFontSizeMultiplier={1.45} style={[typography.tituloSeccion, { color: colors.texto }]}>
                  Estado de los servicios
                </Text>
                <Text
                  maxFontSizeMultiplier={1.5}
                  style={[typography.subtitulo, { color: colors.textoSuave, marginTop: spacing.xs }]}
                >
                  Tema actual: {esOscuro ? 'Modo oscuro (Marea)' : 'Modo claro (Marea)'}. Si algún
                  servidor estaba dormido, puedes despertarlo aquí.
                </Text>

                {estadoServicios ? (
                  <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
                    {[
                      { nombre: 'Autenticación', ok: estadoServicios.auth },
                      { nombre: 'Gestión de Personal', ok: estadoServicios.gestion },
                      { nombre: 'Reportes PDF', ok: estadoServicios.reportes }
                    ].map((srv) => (
                      <View key={srv.nombre} style={styles.filaServicio}>
                        <Text maxFontSizeMultiplier={1.45} style={[typography.etiqueta, { color: colors.texto }]}>
                          {srv.nombre}
                        </Text>
                        <Text
                          maxFontSizeMultiplier={1.45}
                          style={[
                            typography.detalle,
                            { color: srv.ok ? colors.success : colors.error }
                          ]}
                        >
                          {srv.ok ? 'En línea' : 'Despertando / Sin respuesta'}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <Boton
                  titulo="Comprobar y despertar servidores"
                  variante="suave"
                  icono="pulse-outline"
                  onPress={comprobarServicios}
                  cargando={probandoServicios}
                  style={{ marginTop: spacing.md }}
                />
              </TarjetaMarea>

              <Boton
                titulo="Cerrar sesión"
                variante="peligro"
                icono="log-out-outline"
                onPress={() => setConfirmSalir(true)}
                accessibilityHint="Cierra tu sesión y limpia la caché local"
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
  chip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, gap: 6 },
  filaServicio: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4
  }
});

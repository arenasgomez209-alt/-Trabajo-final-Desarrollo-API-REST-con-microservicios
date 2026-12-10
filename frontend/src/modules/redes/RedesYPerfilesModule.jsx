import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTemaMarea } from '../../../components/theme';
import BannerEstado from '../../../components/ui/BannerEstado';
import Boton from '../../../components/ui/Boton';
import CampoTexto from '../../../components/ui/CampoTexto';
import EncabezadoModulo from '../../../components/ui/EncabezadoModulo';
import EstadoVista from '../../../components/ui/EstadoVista';
import ModalConfirmacion from '../../../components/ui/ModalConfirmacion';
import ModalFormulario from '../../../components/ui/ModalFormulario';
import SkeletonTarjeta from '../../../components/ui/SkeletonTarjeta';
import TarjetaMarea from '../../../components/ui/TarjetaMarea';
import ToastMarea from '../../../components/ui/ToastMarea';
import { IconRedes, IconoMarea } from '../../../components/ui/icons';
import {
  actualizarRedSocial,
  crearRedSocial,
  eliminarRedSocial,
  listarRedesSociales
} from '../../services/gestionService';
import { guardarCacheRedes, leerCacheRedes } from '../../utils/cacheLocal';
import { validarTextoRequerido } from '../../utils/validaciones';

export default function RedesYPerfilesModule() {
  const { colors, radii, spacing, typography } = useTemaMarea();

  const [redes, setRedes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [busquedaEnfocada, setBusquedaEnfocada] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [avisoColdStart, setAvisoColdStart] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [aviso, setAviso] = useState(null);
  const [toast, setToast] = useState(null);

  // Modal Red Social
  const [modalRedVisible, setModalRedVisible] = useState(false);
  const [redEditandoId, setRedEditandoId] = useState(null);
  const [nombreInicial, setNombreInicial] = useState('');
  const [nombreRed, setNombreRed] = useState('');
  const [errorRed, setErrorRed] = useState('');
  const [guardandoRed, setGuardandoRed] = useState(false);
  const [confirmDescartar, setConfirmDescartar] = useState(false);

  // Confirmación eliminar
  const [redAEliminar, setRedAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const timerColdRef = useRef(null);

  const cargarDatos = useCallback(async (esRefresh = false) => {
    if (!esRefresh) setCargando(true);
    setErrorCarga('');
    clearTimeout(timerColdRef.current);
    timerColdRef.current = setTimeout(() => setAvisoColdStart(true), 4000);

    try {
      const listaRedes = await listarRedesSociales();
      const limpia = Array.isArray(listaRedes) ? listaRedes : [];
      setRedes(limpia);
      await guardarCacheRedes(limpia);
    } catch (err) {
      setErrorCarga(err.message);
    } finally {
      clearTimeout(timerColdRef.current);
      setAvisoColdStart(false);
      setCargando(false);
      setRefrescando(false);
    }
  }, []);

  useEffect(() => {
    let activo = true;
    const coldTimer = setTimeout(() => {
      if (activo) setAvisoColdStart(true);
    }, 4000);

    (async () => {
      const cache = await leerCacheRedes();
      if (activo && cache && cache.length > 0) {
        setRedes(cache);
        setCargando(false);
      }

      try {
        const listaRedes = await listarRedesSociales();
        if (activo) {
          const limpia = Array.isArray(listaRedes) ? listaRedes : [];
          setErrorCarga('');
          setRedes(limpia);
          await guardarCacheRedes(limpia);
        }
      } catch (err) {
        if (activo && (!cache || cache.length === 0)) {
          setErrorCarga(err.message);
        }
      } finally {
        clearTimeout(coldTimer);
        if (activo) {
          setAvisoColdStart(false);
          setCargando(false);
        }
      }
    })();

    return () => {
      activo = false;
      clearTimeout(coldTimer);
      clearTimeout(timerColdRef.current);
    };
  }, []);

  const redesFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return redes;
    return redes.filter((r) => String(r.nombre || '').toLowerCase().includes(q));
  }, [redes, busqueda]);

  const abrirCrearRed = useCallback(() => {
    setRedEditandoId(null);
    setNombreInicial('');
    setNombreRed('');
    setErrorRed('');
    setModalRedVisible(true);
  }, []);

  const abrirEditarRed = useCallback((red) => {
    setRedEditandoId(red.id);
    const val = red.nombre || '';
    setNombreInicial(val);
    setNombreRed(val);
    setErrorRed('');
    setModalRedVisible(true);
  }, []);

  function intentarCerrarModalRed() {
    if (guardandoRed) return;
    if (nombreRed !== nombreInicial) {
      setConfirmDescartar(true);
      return;
    }
    setModalRedVisible(false);
  }

  async function guardarRed() {
    const err = validarTextoRequerido(nombreRed, 'nombre', 60);
    if (err) {
      setErrorRed(err);
      return;
    }

    setGuardandoRed(true);
    setAviso(null);
    try {
      if (redEditandoId) {
        await actualizarRedSocial(redEditandoId, { nombre: nombreRed.trim() });
        setToast({ tipo: 'exito', texto: 'Red social actualizada.' });
      } else {
        await crearRedSocial({ nombre: nombreRed.trim() });
        setToast({ tipo: 'exito', texto: 'Red social agregada al catálogo.' });
      }
      setModalRedVisible(false);
      await cargarDatos(true);
    } catch (errApi) {
      setErrorRed(errApi.message);
    } finally {
      setGuardandoRed(false);
    }
  }

  async function ejecutarEliminacion() {
    if (!redAEliminar) return;
    const objetivo = redAEliminar;
    const respaldo = redes;

    setEliminando(true);
    setAviso(null);
    setRedAEliminar(null);
    const nuevaLista = redes.filter((r) => r.id !== objetivo.id);
    setRedes(nuevaLista);

    try {
      await eliminarRedSocial(objetivo.id);
      await guardarCacheRedes(nuevaLista);
      setToast({ tipo: 'exito', texto: `Red "${objetivo.nombre}" eliminada.` });
    } catch (err) {
      setRedes(respaldo);
      if (err.status === 409) {
        setAviso({
          tipo: 'error',
          texto: `No se puede eliminar "${objetivo.nombre}" porque hay personas que tienen un perfil en esa red.`
        });
      } else {
        setAviso({ tipo: 'error', texto: err.message });
      }
    } finally {
      setEliminando(false);
    }
  }

  const keyExtractor = useCallback((item) => `red-${item.id}`, []);
  const renderItem = useCallback(
    ({ item }) => (
      <View style={styles.marco}>
        <TarjetaMarea modulo="redes">
          <View style={styles.filaEntre}>
            <View style={styles.flex}>
              <Text maxFontSizeMultiplier={1.45} style={[typography.tituloSeccion, { color: colors.texto }]}>
                {item.nombre}
              </Text>
              <Text maxFontSizeMultiplier={1.5} style={[typography.detalle, { color: colors.textoSuave }]}>
                ID #{item.id}
              </Text>
            </View>
            <View style={[styles.accionesMini, { gap: spacing.xs }]}>
              <Pressable
                onPress={() => abrirEditarRed(item)}
                accessibilityRole="button"
                accessibilityLabel={`Editar red ${item.nombre}`}
                style={[
                  styles.btnMini,
                  { backgroundColor: colors.superficieAlta, borderRadius: radii.sm }
                ]}
              >
                <IconoMarea nombre="pencil-outline" size={20} color={colors.primario} />
              </Pressable>
              <Pressable
                onPress={() => setRedAEliminar(item)}
                accessibilityRole="button"
                accessibilityLabel={`Eliminar red ${item.nombre}`}
                style={[
                  styles.btnMini,
                  { backgroundColor: colors.superficieAlta, borderRadius: radii.sm }
                ]}
              >
                <IconoMarea nombre="trash-outline" size={20} color={colors.error} />
              </Pressable>
            </View>
          </View>
        </TarjetaMarea>
      </View>
    ),
    [colors, radii, spacing, typography, abrirEditarRed]
  );

  return (
    <SafeAreaView style={[styles.seguro, { backgroundColor: colors.fondo }]} edges={['top']}>
      <View style={[styles.marco, { paddingHorizontal: spacing.md, paddingTop: spacing.md }]}>
        <EncabezadoModulo
          icono={<IconRedes size={24} activo />}
          titulo="Catálogo de Redes"
          subtitulo={`${redes.length} redes disponibles para asignar a personas`}
          colorAcento={colors.redes}
          accionDerecha={<Boton titulo="+ Red" variante="acento" onPress={abrirCrearRed} />}
        />

        <BannerEstado
          tipo="info"
          mensaje="Los perfiles sociales de cada persona se ven y gestionan directo en la pestaña Personas."
        />

        <View
          style={[
            styles.buscador,
            {
              backgroundColor: colors.surfaceAlt,
              borderColor: busquedaEnfocada ? colors.dark : colors.border,
              borderWidth: busquedaEnfocada ? 1.5 : 1,
              borderRadius: radii.md,
              paddingHorizontal: spacing.md,
              marginBottom: spacing.md
            }
          ]}
        >
          <IconoMarea nombre="search-outline" size={20} color={colors.textMuted} />
          <TextInput
            value={busqueda}
            onChangeText={setBusqueda}
            onFocus={() => setBusquedaEnfocada(true)}
            onBlur={() => setBusquedaEnfocada(false)}
            placeholder="Buscar red social..."
            placeholderTextColor={colors.textMuted}
            maxFontSizeMultiplier={1.5}
            accessibilityLabel="Buscar red social"
            style={[typography.cuerpo, styles.buscadorInput, { color: colors.text }]}
          />
          {busqueda ? (
            <Pressable
              onPress={() => setBusqueda('')}
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
              style={styles.limpiarBtn}
            >
              <IconoMarea nombre="close-circle" size={20} color={colors.textoSuave} />
            </Pressable>
          ) : null}
        </View>

        {avisoColdStart && cargando ? (
          <BannerEstado
            tipo="aviso"
            mensaje="Despertando el servidor, esto puede tardar hasta un minuto..."
          />
        ) : null}

        <BannerEstado
          tipo={aviso?.tipo}
          mensaje={aviso?.texto}
          onCerrar={() => setAviso(null)}
        />
      </View>

      {cargando ? (
        <View style={[styles.marco, { paddingHorizontal: spacing.md }]}>
          <SkeletonTarjeta modulo="redes" cantidad={4} />
        </View>
      ) : errorCarga ? (
        <View style={[styles.marco, { paddingHorizontal: spacing.md }]}>
          <EstadoVista
            tipo="error"
            titulo="No pudimos cargar las redes"
            mensaje={errorCarga}
            accionTexto="Reintentar"
            onAccion={() => cargarDatos(false)}
          />
        </View>
      ) : (
        <FlatList
          data={redesFiltradas}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          refreshing={refrescando}
          onRefresh={() => {
            setRefrescando(true);
            cargarDatos(true);
          }}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews={Platform.OS !== 'web'}
          contentContainerStyle={{
            paddingHorizontal: spacing.md,
            paddingBottom: spacing.xl
          }}
          ListEmptyComponent={
            <View style={styles.marco}>
              <EstadoVista
                tipo="vacio"
                icono="share-social-outline"
                colorModulo={colors.redes}
                titulo="No hay redes sociales para mostrar"
                mensaje="Crea la primera red social del catálogo (ej. LinkedIn, GitHub)."
                accionTexto={busqueda ? 'Limpiar búsqueda' : 'Crear red social'}
                onAccion={busqueda ? () => setBusqueda('') : abrirCrearRed}
              />
            </View>
          }
        />
      )}

      <ModalFormulario
        visible={modalRedVisible}
        onCerrar={intentarCerrarModalRed}
        titulo={redEditandoId ? 'Editar red social' : 'Nueva red social'}
        pie={
          <Boton
            titulo={redEditandoId ? 'Actualizar red social' : 'Guardar red social'}
            onPress={guardarRed}
            cargando={guardandoRed}
          />
        }
      >
        <CampoTexto
          etiqueta="Nombre de la red social"
          valor={nombreRed}
          onChangeText={(v) => {
            setNombreRed(v);
            if (errorRed) setErrorRed('');
          }}
          placeholder="Ej. GitHub, LinkedIn, Instagram"
          returnKeyType="done"
          onSubmitEditing={guardarRed}
          error={errorRed}
        />
      </ModalFormulario>

      <ModalConfirmacion
        visible={confirmDescartar}
        titulo="¿Descartar cambios?"
        mensaje="Tienes cambios sin guardar. Si cierras ahora, se perderán."
        textoConfirmar="Descartar"
        textoCancelar="Seguir editando"
        onCancelar={() => setConfirmDescartar(false)}
        onConfirmar={() => {
          setConfirmDescartar(false);
          setModalRedVisible(false);
        }}
      />

      <ModalConfirmacion
        visible={Boolean(redAEliminar)}
        titulo="Confirmar eliminación"
        mensaje={
          redAEliminar
            ? `¿Seguro que quieres eliminar la red social "${redAEliminar.nombre}"?`
            : ''
        }
        cargando={eliminando}
        onCancelar={() => setRedAEliminar(null)}
        onConfirmar={ejecutarEliminacion}
      />

      <ToastMarea
        visible={Boolean(toast)}
        mensaje={toast?.texto}
        tipo={toast?.tipo}
        onCerrar={() => setToast(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  seguro: { flex: 1 },
  flex: { flex: 1 },
  marco: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 48,
    gap: 8
  },
  buscadorInput: { flex: 1, paddingVertical: 10 },
  limpiarBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  filaEntre: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  accionesMini: { flexDirection: 'row' },
  btnMini: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }
});

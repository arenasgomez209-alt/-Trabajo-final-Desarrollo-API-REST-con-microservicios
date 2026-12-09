import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTemaMarea } from '../../../components/theme';
import BannerEstado from '../../../components/ui/BannerEstado';
import Boton from '../../../components/ui/Boton';
import CampoTexto from '../../../components/ui/CampoTexto';
import EncabezadoModulo from '../../../components/ui/EncabezadoModulo';
import EstadoVista from '../../../components/ui/EstadoVista';
import ModalConfirmacion from '../../../components/ui/ModalConfirmacion';
import ModalFormulario from '../../../components/ui/ModalFormulario';
import SelectorLista from '../../../components/ui/SelectorLista';
import TarjetaMarea from '../../../components/ui/TarjetaMarea';
import { IconRedes, IconoMarea } from '../../../components/ui/icons';
import {
  actualizarPerfilSocial,
  actualizarRedSocial,
  crearPerfilSocial,
  crearRedSocial,
  eliminarPerfilSocial,
  eliminarRedSocial,
  listarPerfilesSociales,
  listarPersonas,
  listarRedesSociales
} from '../../services/gestionService';
import { validarTextoRequerido, validarUrlPerfil } from '../../utils/validaciones';

export default function RedesYPerfilesModule() {
  const { colors, radii, spacing, typography } = useTemaMarea();

  const [vista, setVista] = useState('redes'); // 'redes' | 'perfiles'
  const [redes, setRedes] = useState([]);
  const [perfiles, setPerfiles] = useState([]);
  const [personas, setPersonas] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [avisoColdStart, setAvisoColdStart] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [aviso, setAviso] = useState(null);

  // Modal Red Social
  const [modalRedVisible, setModalRedVisible] = useState(false);
  const [redEditandoId, setRedEditandoId] = useState(null);
  const [nombreRed, setNombreRed] = useState('');
  const [errorRed, setErrorRed] = useState('');
  const [guardandoRed, setGuardandoRed] = useState(false);

  // Modal Perfil Social
  const [modalPerfilVisible, setModalPerfilVisible] = useState(false);
  const [perfilOriginal, setPerfilOriginal] = useState(null); // { red_social_id, usuario_id }
  const [perfilRedId, setPerfilRedId] = useState('');
  const [perfilUsuarioId, setPerfilUsuarioId] = useState('');
  const [urlPerfil, setUrlPerfil] = useState('');
  const [erroresPerfil, setErroresPerfil] = useState({});
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);

  // Confirmación eliminar
  const [confirmEliminar, setConfirmEliminar] = useState(null); // { tipo: 'red' | 'perfil', ... }
  const [eliminando, setEliminando] = useState(false);

  const timerColdRef = useRef(null);

  const cargarDatos = useCallback(async (esRefresh = false) => {
    if (!esRefresh) setCargando(true);
    setErrorCarga('');
    clearTimeout(timerColdRef.current);
    timerColdRef.current = setTimeout(() => setAvisoColdStart(true), 4000);

    try {
      const [listaRedes, listaPerfiles, listaPersonas] = await Promise.all([
        listarRedesSociales(),
        listarPerfilesSociales(),
        listarPersonas()
      ]);
      setRedes(Array.isArray(listaRedes) ? listaRedes : []);
      setPerfiles(Array.isArray(listaPerfiles) ? listaPerfiles : []);
      setPersonas(Array.isArray(listaPersonas) ? listaPersonas : []);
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
      try {
        const [listaRedes, listaPerfiles, listaPersonas] = await Promise.all([
          listarRedesSociales(),
          listarPerfilesSociales(),
          listarPersonas()
        ]);
        if (activo) {
          setErrorCarga('');
          setRedes(Array.isArray(listaRedes) ? listaRedes : []);
          setPerfiles(Array.isArray(listaPerfiles) ? listaPerfiles : []);
          setPersonas(Array.isArray(listaPersonas) ? listaPersonas : []);
        }
      } catch (err) {
        if (activo) setErrorCarga(err.message);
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

  const mapaPersonas = useMemo(() => {
    const mapa = new Map();
    for (const p of personas) {
      mapa.set(p.id, `${p.nombre} ${p.apellido}`);
    }
    return mapa;
  }, [personas]);

  const elementosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (vista === 'redes') {
      if (!q) return redes;
      return redes.filter((r) => String(r.nombre || '').toLowerCase().includes(q));
    }
    if (!q) return perfiles;
    return perfiles.filter((perf) => {
      const personaNombre = mapaPersonas.get(perf.usuario_id) || '';
      return `${personaNombre} ${perf.red_social || ''} ${perf.url_perfil || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [vista, redes, perfiles, busqueda, mapaPersonas]);

  function abrirCrearRed() {
    setRedEditandoId(null);
    setNombreRed('');
    setErrorRed('');
    setModalRedVisible(true);
  }

  function abrirEditarRed(red) {
    setRedEditandoId(red.id);
    setNombreRed(red.nombre || '');
    setErrorRed('');
    setModalRedVisible(true);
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
        setAviso({ tipo: 'exito', texto: 'Red social actualizada correctamente.' });
      } else {
        await crearRedSocial({ nombre: nombreRed.trim() });
        setAviso({ tipo: 'exito', texto: 'Red social creada correctamente.' });
      }
      setModalRedVisible(false);
      await cargarDatos(true);
    } catch (errApi) {
      setErrorRed(errApi.message);
    } finally {
      setGuardandoRed(false);
    }
  }

  function abrirCrearPerfil() {
    setPerfilOriginal(null);
    setPerfilRedId(redes[0] ? String(redes[0].id) : '');
    setPerfilUsuarioId(personas[0] ? String(personas[0].id) : '');
    setUrlPerfil('');
    setErroresPerfil({});
    setModalPerfilVisible(true);
  }

  function abrirEditarPerfil(perf) {
    setPerfilOriginal({ red_social_id: perf.red_social_id, usuario_id: perf.usuario_id });
    setPerfilRedId(String(perf.red_social_id));
    setPerfilUsuarioId(String(perf.usuario_id));
    setUrlPerfil(perf.url_perfil || '');
    setErroresPerfil({});
    setModalPerfilVisible(true);
  }

  async function guardarPerfil() {
    const errPersona = perfilUsuarioId ? '' : 'Selecciona una persona.';
    const errRed = perfilRedId ? '' : 'Selecciona una red social.';
    const errUrl = validarUrlPerfil(urlPerfil);

    if (errPersona || errRed || errUrl) {
      setErroresPerfil({
        usuario_id: errPersona,
        red_social_id: errRed,
        url_perfil: errUrl
      });
      return;
    }

    setGuardandoPerfil(true);
    setAviso(null);
    try {
      const payload = {
        usuario_id: Number(perfilUsuarioId),
        red_social_id: Number(perfilRedId),
        url_perfil: urlPerfil.trim()
      };

      if (perfilOriginal) {
        await actualizarPerfilSocial(
          perfilOriginal.red_social_id,
          perfilOriginal.usuario_id,
          payload
        );
        setAviso({ tipo: 'exito', texto: 'Perfil social actualizado correctamente.' });
      } else {
        await crearPerfilSocial(payload);
        setAviso({ tipo: 'exito', texto: 'Perfil social agregado correctamente.' });
      }
      setModalPerfilVisible(false);
      await cargarDatos(true);
    } catch (errApi) {
      if (errApi.status === 409) {
        setErroresPerfil({
          red_social_id: 'Esta persona ya tiene un perfil registrado en esa red social.'
        });
      } else if (errApi.campos && Object.keys(errApi.campos).length > 0) {
        setErroresPerfil(errApi.campos);
      } else {
        setErroresPerfil({ url_perfil: errApi.message });
      }
    } finally {
      setGuardandoPerfil(false);
    }
  }

  async function ejecutarEliminacion() {
    if (!confirmEliminar) return;
    setEliminando(true);
    setAviso(null);
    try {
      if (confirmEliminar.tipo === 'red') {
        await eliminarRedSocial(confirmEliminar.id);
        setAviso({ tipo: 'exito', texto: 'Red social eliminada correctamente.' });
      } else {
        await eliminarPerfilSocial(confirmEliminar.redSocialId, confirmEliminar.usuarioId);
        setAviso({ tipo: 'exito', texto: 'Perfil social eliminado correctamente.' });
      }
      setConfirmEliminar(null);
      await cargarDatos(true);
    } catch (err) {
      setConfirmEliminar(null);
      if (err.status === 409 && confirmEliminar.tipo === 'red') {
        setAviso({
          tipo: 'error',
          texto: 'Esta red tiene perfiles asociados y no se puede eliminar.'
        });
      } else {
        setAviso({ tipo: 'error', texto: err.message });
      }
    } finally {
      setEliminando(false);
    }
  }

  return (
    <SafeAreaView style={[styles.seguro, { backgroundColor: colors.fondo }]} edges={['top']}>
      <View style={[styles.marco, { paddingHorizontal: spacing.md, paddingTop: spacing.md }]}>
        <EncabezadoModulo
          icono={<IconRedes size={24} activo />}
          titulo="Redes y Perfiles"
          subtitulo={
            vista === 'redes'
              ? `${redes.length} redes en catálogo`
              : `${perfiles.length} perfiles vinculados`
          }
          colorAcento={colors.redes}
          accionDerecha={
            <Boton
              titulo={vista === 'redes' ? '+ Red' : '+ Perfil'}
              onPress={vista === 'redes' ? abrirCrearRed : abrirCrearPerfil}
            />
          }
        />

        {/* Selector de sub-vista */}
        <View style={[styles.segmento, { gap: spacing.sm, marginBottom: spacing.md }]}>
          {[
            { id: 'redes', label: `Catálogo (${redes.length})` },
            { id: 'perfiles', label: `Perfiles (${perfiles.length})` }
          ].map((tab) => {
            const activo = vista === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => {
                  setVista(tab.id);
                  setBusqueda('');
                }}
                accessibilityRole="button"
                style={[
                  styles.segmentoBtn,
                  {
                    backgroundColor: activo ? colors.redes : colors.superficie,
                    borderColor: activo ? colors.redes : colors.borde,
                    borderRadius: radii.md
                  }
                ]}
              >
                <Text
                  style={[
                    typography.etiqueta,
                    { color: activo ? colors.textoSobrePrimario : colors.texto }
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View
          style={[
            styles.buscador,
            {
              backgroundColor: colors.superficie,
              borderColor: colors.borde,
              borderRadius: radii.md,
              paddingHorizontal: spacing.md,
              marginBottom: spacing.md
            }
          ]}
        >
          <IconoMarea nombre="search-outline" size={20} color={colors.textoSuave} />
          <TextInput
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder={
              vista === 'redes' ? 'Buscar red social...' : 'Buscar por persona, red o URL...'
            }
            placeholderTextColor={colors.textoSuave}
            accessibilityLabel="Buscar redes o perfiles"
            style={[typography.cuerpo, styles.buscadorInput, { color: colors.texto }]}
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
          <EstadoVista
            tipo="cargando"
            titulo="Cargando redes y perfiles..."
            colorModulo={colors.redes}
          />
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
          data={elementosFiltrados}
          keyExtractor={(item) =>
            vista === 'redes'
              ? `red-${item.id}`
              : `perf-${item.red_social_id}-${item.usuario_id}`
          }
          refreshing={refrescando}
          onRefresh={() => {
            setRefrescando(true);
            cargarDatos(true);
          }}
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
                titulo={
                  vista === 'redes'
                    ? 'No hay redes sociales para mostrar'
                    : 'No hay perfiles sociales para mostrar'
                }
                mensaje={
                  vista === 'redes'
                    ? 'Crea la primera red social del catálogo (ej. LinkedIn, GitHub).'
                    : 'Vincula un perfil social a alguna persona registrada.'
                }
                accionTexto={
                  busqueda
                    ? 'Limpiar búsqueda'
                    : vista === 'redes'
                      ? 'Crear red social'
                      : 'Crear perfil social'
                }
                onAccion={
                  busqueda
                    ? () => setBusqueda('')
                    : vista === 'redes'
                      ? abrirCrearRed
                      : abrirCrearPerfil
                }
              />
            </View>
          }
          renderItem={({ item }) =>
            vista === 'redes' ? (
              <View style={styles.marco}>
                <TarjetaMarea modulo="redes">
                  <View style={styles.filaEntre}>
                    <View style={styles.flex}>
                      <Text style={[typography.tituloSeccion, { color: colors.texto }]}>
                        {item.nombre}
                      </Text>
                      <Text style={[typography.detalle, { color: colors.textoSuave }]}>
                        ID #{item.id}
                      </Text>
                    </View>
                    <View style={[styles.accionesMini, { gap: spacing.xs }]}>
                      <Pressable
                        onPress={() => abrirEditarRed(item)}
                        accessibilityRole="button"
                        accessibilityLabel={`Editar ${item.nombre}`}
                        style={[
                          styles.btnMini,
                          { backgroundColor: colors.superficieAlta, borderRadius: radii.sm }
                        ]}
                      >
                        <IconoMarea nombre="pencil-outline" size={20} color={colors.primario} />
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          setConfirmEliminar({
                            tipo: 'red',
                            id: item.id,
                            mensaje: `¿Seguro que quieres eliminar la red social "${item.nombre}"?`
                          })
                        }
                        accessibilityRole="button"
                        accessibilityLabel={`Eliminar ${item.nombre}`}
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
            ) : (
              <View style={styles.marco}>
                <TarjetaMarea modulo="redes">
                  <View style={styles.filaEntre}>
                    <View style={styles.flex}>
                      <Text style={[typography.tituloSeccion, { color: colors.texto }]}>
                        {mapaPersonas.get(item.usuario_id) || `Persona #${item.usuario_id}`}
                      </Text>
                      <Text style={[typography.etiqueta, { color: colors.redes }]}>
                        {item.red_social || `Red #${item.red_social_id}`}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[typography.subtitulo, { color: colors.textoSuave }]}
                      >
                        {item.url_perfil}
                      </Text>
                    </View>
                    <View style={[styles.accionesMini, { gap: spacing.xs }]}>
                      <Pressable
                        onPress={() => abrirEditarPerfil(item)}
                        accessibilityRole="button"
                        accessibilityLabel="Editar perfil social"
                        style={[
                          styles.btnMini,
                          { backgroundColor: colors.superficieAlta, borderRadius: radii.sm }
                        ]}
                      >
                        <IconoMarea nombre="pencil-outline" size={20} color={colors.primario} />
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          setConfirmEliminar({
                            tipo: 'perfil',
                            redSocialId: item.red_social_id,
                            usuarioId: item.usuario_id,
                            mensaje: `¿Seguro que quieres eliminar el perfil de ${
                              item.red_social || 'esta red'
                            }?`
                          })
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Eliminar perfil social"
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
            )
          }
        />
      )}

      {/* Modal Red Social */}
      <ModalFormulario
        visible={modalRedVisible}
        onCerrar={() => setModalRedVisible(false)}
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
          error={errorRed}
        />
      </ModalFormulario>

      {/* Modal Perfil Social */}
      <ModalFormulario
        visible={modalPerfilVisible}
        onCerrar={() => setModalPerfilVisible(false)}
        titulo={perfilOriginal ? 'Editar perfil social' : 'Nuevo perfil social'}
        pie={
          <Boton
            titulo={perfilOriginal ? 'Actualizar perfil' : 'Guardar perfil'}
            onPress={guardarPerfil}
            cargando={guardandoPerfil}
          />
        }
      >
        <SelectorLista
          etiqueta="Persona"
          valorSeleccionado={perfilUsuarioId}
          onValorCambiado={(v) => {
            setPerfilUsuarioId(String(v));
            if (erroresPerfil.usuario_id) setErroresPerfil((p) => ({ ...p, usuario_id: '' }));
          }}
          opciones={personas.map((p) => ({
            label: `${p.nombre} ${p.apellido}`,
            value: String(p.id)
          }))}
          error={erroresPerfil.usuario_id}
        />

        <SelectorLista
          etiqueta="Red social"
          valorSeleccionado={perfilRedId}
          onValorCambiado={(v) => {
            setPerfilRedId(String(v));
            if (erroresPerfil.red_social_id) {
              setErroresPerfil((p) => ({ ...p, red_social_id: '' }));
            }
          }}
          opciones={redes.map((r) => ({ label: r.nombre, value: String(r.id) }))}
          error={erroresPerfil.red_social_id}
        />

        <CampoTexto
          etiqueta="URL del perfil"
          valor={urlPerfil}
          onChangeText={(v) => {
            setUrlPerfil(v);
            if (erroresPerfil.url_perfil) setErroresPerfil((p) => ({ ...p, url_perfil: '' }));
          }}
          placeholder="https://linkedin.com/in/usuario"
          autoCapitalize="none"
          keyboardType="url"
          ayuda="Debe comenzar con http:// o https://"
          error={erroresPerfil.url_perfil}
        />
      </ModalFormulario>

      <ModalConfirmacion
        visible={Boolean(confirmEliminar)}
        titulo="Confirmar eliminación"
        mensaje={confirmEliminar?.mensaje}
        cargando={eliminando}
        onCancelar={() => setConfirmEliminar(null)}
        onConfirmar={ejecutarEliminacion}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  seguro: { flex: 1 },
  flex: { flex: 1 },
  marco: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  segmento: { flexDirection: 'row' },
  segmentoBtn: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12
  },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 48,
    gap: 8
  },
  buscadorInput: { flex: 1, paddingVertical: 10 },
  limpiarBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  filaEntre: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  accionesMini: { flexDirection: 'row' },
  btnMini: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }
});

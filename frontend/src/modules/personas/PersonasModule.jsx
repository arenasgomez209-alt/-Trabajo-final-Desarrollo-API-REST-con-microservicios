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
import SelectorFecha from '../../../components/ui/SelectorFecha';
import SkeletonTarjeta from '../../../components/ui/SkeletonTarjeta';
import ToastMarea from '../../../components/ui/ToastMarea';
import { IconPersonas, IconoMarea } from '../../../components/ui/icons';
import {
  actualizarPersona,
  crearPersona,
  eliminarPersona,
  listarPersonasCompleto
} from '../../services/gestionService';
import { guardarCachePersonas, leerCachePersonas } from '../../utils/cacheLocal';
import { validarFechaNoFutura, validarTextoRequerido } from '../../utils/validaciones';
import PersonaDetalleModal from './PersonaDetalleModal';
import TarjetaPersona from './TarjetaPersona';

const FILTROS_PERSONAS = [
  { id: 'todas', label: 'Todas' },
  { id: 'telefono', label: 'Con teléfono' },
  { id: 'redes', label: 'Con redes' }
];

export default function PersonasModule() {
  const { colors, radii, spacing, typography } = useTemaMarea();

  const [personas, setPersonas] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroActivo, setFiltroActivo] = useState('todas');
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [avisoColdStart, setAvisoColdStart] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [toast, setToast] = useState(null);

  // Modal crear/editar persona
  const [modalFormVisible, setModalFormVisible] = useState(false);
  const [personaEditandoId, setPersonaEditandoId] = useState(null);
  const [inicialForm, setInicialForm] = useState({
    nombre: '',
    apellido: '',
    fechaNacimiento: '',
    ciudad: ''
  });
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [erroresForm, setErroresForm] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [confirmDescartar, setConfirmDescartar] = useState(false);

  // Detalle y confirmación de eliminar
  const [detalleId, setDetalleId] = useState(null);
  const [personaAEliminar, setPersonaAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const timerColdRef = useRef(null);
  const apellidoRef = useRef(null);
  const ciudadRef = useRef(null);

  const cargarPersonas = useCallback(async (esRefresh = false) => {
    if (!esRefresh) setCargando(true);
    setErrorCarga('');
    clearTimeout(timerColdRef.current);
    timerColdRef.current = setTimeout(() => setAvisoColdStart(true), 4000);

    try {
      const lista = await listarPersonasCompleto();
      const limpia = Array.isArray(lista) ? lista : [];
      setPersonas(limpia);
      await guardarCachePersonas(limpia);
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
      const cache = await leerCachePersonas();
      if (activo && cache && cache.length > 0) {
        setPersonas(cache);
        setCargando(false);
      }

      try {
        const lista = await listarPersonasCompleto();
        if (activo) {
          const limpia = Array.isArray(lista) ? lista : [];
          setErrorCarga('');
          setPersonas(limpia);
          await guardarCachePersonas(limpia);
        }
      } catch (err) {
        if (activo && (!cache || cache.length === 0)) {
          setErrorCarga(err.message);
        } else if (activo) {
          setToast({ tipo: 'aviso', texto: 'Mostrando datos guardados. Desliza para actualizar.' });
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

  const personasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return personas.filter((p) => {
      if (filtroActivo === 'telefono' && (!p.telefonos || p.telefonos.length === 0)) return false;
      if (filtroActivo === 'redes' && (!p.perfiles || p.perfiles.length === 0)) return false;
      if (!q) return true;
      const telefonosTxt = (p.telefonos || []).map((t) => `${t.numero} ${t.tipo}`).join(' ');
      const perfilesTxt = (p.perfiles || [])
        .map((perf) => `${perf.red_social} ${perf.url_perfil}`)
        .join(' ');
      return `${p.nombre} ${p.apellido} ${p.ciudad} ${telefonosTxt} ${perfilesTxt}`
        .toLowerCase()
        .includes(q);
    });
  }, [personas, busqueda, filtroActivo]);

  const hayCambiosSinGuardar =
    nombre !== inicialForm.nombre ||
    apellido !== inicialForm.apellido ||
    fechaNacimiento !== inicialForm.fechaNacimiento ||
    ciudad !== inicialForm.ciudad;

  const abrirCrear = useCallback(() => {
    setPersonaEditandoId(null);
    const vacio = { nombre: '', apellido: '', fechaNacimiento: '', ciudad: '' };
    setInicialForm(vacio);
    setNombre('');
    setApellido('');
    setFechaNacimiento('');
    setCiudad('');
    setErroresForm({});
    setModalFormVisible(true);
  }, []);

  const abrirEditar = useCallback((persona) => {
    setDetalleId(null);
    setPersonaEditandoId(persona.id);
    const fec = String(persona.fecha_nacimiento || '').slice(0, 10);
    const base = {
      nombre: persona.nombre || '',
      apellido: persona.apellido || '',
      fechaNacimiento: fec,
      ciudad: persona.ciudad || ''
    };
    setInicialForm(base);
    setNombre(base.nombre);
    setApellido(base.apellido);
    setFechaNacimiento(base.fechaNacimiento);
    setCiudad(base.ciudad);
    setErroresForm({});
    setModalFormVisible(true);
  }, []);

  function intentarCerrarModalForm() {
    if (guardando) return;
    if (hayCambiosSinGuardar) {
      setConfirmDescartar(true);
      return;
    }
    setModalFormVisible(false);
  }

  async function guardarPersona() {
    const errNom = validarTextoRequerido(nombre, 'nombre', 100);
    const errApe = validarTextoRequerido(apellido, 'apellido', 100);
    const errFec = validarFechaNoFutura(fechaNacimiento);
    const errCiu = validarTextoRequerido(ciudad, 'ciudad', 100);

    if (errNom || errApe || errFec || errCiu) {
      setErroresForm({
        nombre: errNom,
        apellido: errApe,
        fecha_nacimiento: errFec,
        ciudad: errCiu
      });
      return;
    }

    setGuardando(true);
    try {
      // Nunca enviamos la edad: la calcula el servidor
      const payload = {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        fecha_nacimiento: fechaNacimiento.trim(),
        ciudad: ciudad.trim()
      };

      if (personaEditandoId) {
        await actualizarPersona(personaEditandoId, payload);
        setToast({ tipo: 'exito', texto: 'Persona actualizada correctamente.' });
      } else {
        await crearPersona(payload);
        setToast({ tipo: 'exito', texto: 'Persona registrada correctamente.' });
      }
      setModalFormVisible(false);
      await cargarPersonas(true);
    } catch (err) {
      if (err.campos && Object.keys(err.campos).length > 0) {
        setErroresForm(err.campos);
      } else {
        setErroresForm({ nombre: err.message });
      }
    } finally {
      setGuardando(false);
    }
  }

  async function confirmarEliminacion() {
    if (!personaAEliminar) return;
    const objetivo = personaAEliminar;
    const respaldoLista = personas;

    // Actualización optimista inmediata con rollback si falla
    setEliminando(true);
    setPersonaAEliminar(null);
    setDetalleId(null);
    const nuevaLista = personas.filter((p) => p.id !== objetivo.id);
    setPersonas(nuevaLista);

    try {
      await eliminarPersona(objetivo.id);
      await guardarCachePersonas(nuevaLista);
      setToast({
        tipo: 'exito',
        texto: `${objetivo.nombre} ${objetivo.apellido} fue desactivado.`
      });
    } catch (err) {
      setPersonas(respaldoLista);
      setToast({ tipo: 'error', texto: err.message });
    } finally {
      setEliminando(false);
    }
  }

  const keyExtractor = useCallback((item) => String(item.id), []);
  const renderItem = useCallback(
    ({ item }) => (
      <View style={styles.marco}>
        <TarjetaPersona item={item} onPress={setDetalleId} />
      </View>
    ),
    []
  );

  return (
    <SafeAreaView style={[styles.seguro, { backgroundColor: colors.fondo }]} edges={['top']}>
      <View style={[styles.marco, { paddingHorizontal: spacing.md, paddingTop: spacing.md }]}>
        <EncabezadoModulo
          icono={<IconPersonas size={24} activo />}
          titulo="Personas"
          subtitulo={`${personas.length} ${personas.length === 1 ? 'registro activo' : 'registros activos'}`}
          colorAcento={colors.personas}
          accionDerecha={
            <Boton
              titulo="+ Nueva"
              onPress={abrirCrear}
              accessibilityHint="Abre el formulario para registrar una nueva persona"
            />
          }
        />

        <View
          style={[
            styles.buscador,
            {
              backgroundColor: colors.superficie,
              borderColor: colors.borde,
              borderRadius: radii.md,
              paddingHorizontal: spacing.md,
              marginBottom: spacing.sm
            }
          ]}
        >
          <IconoMarea nombre="search-outline" size={20} color={colors.textoSuave} />
          <TextInput
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Buscar por nombre, ciudad, teléfono o red..."
            placeholderTextColor={colors.textoSuave}
            maxFontSizeMultiplier={1.5}
            accessibilityLabel="Buscar personas"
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

        {/* Chips de filtro rápido */}
        <View style={[styles.filtrosFila, { gap: spacing.xs, marginBottom: spacing.md }]}>
          {FILTROS_PERSONAS.map((f) => {
            const activo = filtroActivo === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => setFiltroActivo(f.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: activo }}
                style={[
                  styles.chipFiltro,
                  {
                    backgroundColor: activo ? colors.primarioSuave : colors.superficie,
                    borderColor: activo ? colors.primario : colors.borde,
                    borderRadius: radii.lg,
                    paddingHorizontal: spacing.md
                  }
                ]}
              >
                <Text
                  maxFontSizeMultiplier={1.4}
                  style={[
                    typography.detalle,
                    { color: activo ? colors.primario : colors.textoSuave }
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {avisoColdStart && cargando ? (
          <BannerEstado
            tipo="aviso"
            mensaje="Despertando el servidor, esto puede tardar hasta un minuto..."
          />
        ) : null}
      </View>

      {cargando ? (
        <View style={[styles.marco, { paddingHorizontal: spacing.md }]}>
          <SkeletonTarjeta modulo="personas" cantidad={4} />
        </View>
      ) : errorCarga ? (
        <View style={[styles.marco, { paddingHorizontal: spacing.md }]}>
          <EstadoVista
            tipo="error"
            titulo="No pudimos cargar las personas"
            mensaje={errorCarga}
            accionTexto="Reintentar"
            onAccion={() => cargarPersonas(false)}
          />
        </View>
      ) : (
        <FlatList
          data={personasFiltradas}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          refreshing={refrescando}
          onRefresh={() => {
            setRefrescando(true);
            cargarPersonas(true);
          }}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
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
                icono="people-outline"
                colorModulo={colors.personas}
                titulo={
                  busqueda || filtroActivo !== 'todas'
                    ? 'Sin coincidencias para este filtro'
                    : 'Aún no hay personas registradas'
                }
                mensaje={
                  busqueda || filtroActivo !== 'todas'
                    ? 'Prueba limpiar el filtro o buscar con otro término.'
                    : 'Crea la primera persona para empezar a gestionar sus teléfonos y redes.'
                }
                accionTexto={
                  busqueda || filtroActivo !== 'todas' ? 'Mostrar todas' : 'Crear primera persona'
                }
                onAccion={
                  busqueda || filtroActivo !== 'todas'
                    ? () => {
                        setBusqueda('');
                        setFiltroActivo('todas');
                      }
                    : abrirCrear
                }
              />
            </View>
          }
        />
      )}

      {/* Modal Crear / Editar Persona */}
      <ModalFormulario
        visible={modalFormVisible}
        onCerrar={intentarCerrarModalForm}
        titulo={personaEditandoId ? 'Editar persona' : 'Nueva persona'}
        pie={
          <Boton
            titulo={personaEditandoId ? 'Actualizar persona' : 'Guardar persona'}
            onPress={guardarPersona}
            cargando={guardando}
          />
        }
      >
        <CampoTexto
          etiqueta="Nombre"
          valor={nombre}
          onChangeText={(v) => {
            setNombre(v);
            if (erroresForm.nombre) setErroresForm((p) => ({ ...p, nombre: '' }));
          }}
          placeholder="Ej. Matías"
          returnKeyType="next"
          onSubmitEditing={() => apellidoRef.current?.focus()}
          error={erroresForm.nombre}
        />

        <CampoTexto
          inputRef={apellidoRef}
          etiqueta="Apellido"
          valor={apellido}
          onChangeText={(v) => {
            setApellido(v);
            if (erroresForm.apellido) setErroresForm((p) => ({ ...p, apellido: '' }));
          }}
          placeholder="Ej. Arenas"
          returnKeyType="next"
          onSubmitEditing={() => ciudadRef.current?.focus()}
          error={erroresForm.apellido}
        />

        <SelectorFecha
          etiqueta="Fecha de nacimiento (AAAA-MM-DD)"
          valor={fechaNacimiento}
          onChangeFecha={(v) => {
            setFechaNacimiento(v);
            if (erroresForm.fecha_nacimiento) {
              setErroresForm((p) => ({ ...p, fecha_nacimiento: '' }));
            }
          }}
          error={erroresForm.fecha_nacimiento}
        />

        <CampoTexto
          inputRef={ciudadRef}
          etiqueta="Ciudad"
          valor={ciudad}
          onChangeText={(v) => {
            setCiudad(v);
            if (erroresForm.ciudad) setErroresForm((p) => ({ ...p, ciudad: '' }));
          }}
          placeholder="Ej. Medellín"
          returnKeyType="done"
          onSubmitEditing={guardarPersona}
          error={erroresForm.ciudad}
        />
      </ModalFormulario>

      {/* Modal Detalle con Teléfonos y Perfiles */}
      <PersonaDetalleModal
        personaId={detalleId}
        visible={Boolean(detalleId)}
        onCerrar={() => setDetalleId(null)}
        onEditarPersona={abrirEditar}
        onSolicitarEliminarPersona={(p) => setPersonaAEliminar(p)}
        onDatosActualizados={() => cargarPersonas(true)}
      />

      <ModalConfirmacion
        visible={confirmDescartar}
        titulo="¿Descartar cambios?"
        mensaje="Tienes cambios sin guardar en este formulario. Si sales ahora, se perderán."
        textoConfirmar="Descartar"
        textoCancelar="Seguir editando"
        onCancelar={() => setConfirmDescartar(false)}
        onConfirmar={() => {
          setConfirmDescartar(false);
          setModalFormVisible(false);
        }}
      />

      <ModalConfirmacion
        visible={Boolean(personaAEliminar)}
        titulo="Eliminar persona"
        mensaje={
          personaAEliminar
            ? `¿Seguro que quieres desactivar a ${personaAEliminar.nombre} ${personaAEliminar.apellido}?`
            : ''
        }
        cargando={eliminando}
        onCancelar={() => setPersonaAEliminar(null)}
        onConfirmar={confirmarEliminacion}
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
  filtrosFila: { flexDirection: 'row', flexWrap: 'wrap' },
  chipFiltro: {
    borderWidth: 1,
    minHeight: 38,
    justifyContent: 'center',
    paddingVertical: 6
  }
});

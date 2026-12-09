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
import SelectorFecha from '../../../components/ui/SelectorFecha';
import TarjetaMarea from '../../../components/ui/TarjetaMarea';
import { IconPersonas, IconoMarea } from '../../../components/ui/icons';
import {
  actualizarPersona,
  crearPersona,
  eliminarPersona,
  listarPersonas
} from '../../services/gestionService';
import { validarFechaNoFutura, validarTextoRequerido } from '../../utils/validaciones';
import PersonaDetalleModal from './PersonaDetalleModal';

export default function PersonasModule() {
  const { colors, radii, spacing, typography } = useTemaMarea();

  const [personas, setPersonas] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [avisoColdStart, setAvisoColdStart] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [aviso, setAviso] = useState(null);

  // Modal crear/editar persona
  const [modalFormVisible, setModalFormVisible] = useState(false);
  const [personaEditandoId, setPersonaEditandoId] = useState(null);
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [erroresForm, setErroresForm] = useState({});
  const [guardando, setGuardando] = useState(false);

  // Detalle y confirmación de eliminar
  const [detalleId, setDetalleId] = useState(null);
  const [personaAEliminar, setPersonaAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const timerColdRef = useRef(null);

  const cargarPersonas = useCallback(async (esRefresh = false) => {
    if (!esRefresh) setCargando(true);
    setErrorCarga('');
    clearTimeout(timerColdRef.current);
    timerColdRef.current = setTimeout(() => setAvisoColdStart(true), 4000);

    try {
      const lista = await listarPersonas();
      setPersonas(Array.isArray(lista) ? lista : []);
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
        const lista = await listarPersonas();
        if (activo) {
          setErrorCarga('');
          setPersonas(Array.isArray(lista) ? lista : []);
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

  const personasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return personas;
    return personas.filter((p) =>
      `${p.nombre} ${p.apellido} ${p.ciudad}`.toLowerCase().includes(q)
    );
  }, [personas, busqueda]);

  function abrirCrear() {
    setPersonaEditandoId(null);
    setNombre('');
    setApellido('');
    setFechaNacimiento('');
    setCiudad('');
    setErroresForm({});
    setModalFormVisible(true);
  }

  function abrirEditar(persona) {
    setDetalleId(null);
    setPersonaEditandoId(persona.id);
    setNombre(persona.nombre || '');
    setApellido(persona.apellido || '');
    setFechaNacimiento(String(persona.fecha_nacimiento || '').slice(0, 10));
    setCiudad(persona.ciudad || '');
    setErroresForm({});
    setModalFormVisible(true);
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
    setAviso(null);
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
        setAviso({ tipo: 'exito', texto: 'Persona actualizada correctamente.' });
      } else {
        await crearPersona(payload);
        setAviso({ tipo: 'exito', texto: 'Persona registrada correctamente.' });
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
    setEliminando(true);
    try {
      await eliminarPersona(personaAEliminar.id);
      setPersonaAEliminar(null);
      setDetalleId(null);
      setAviso({ tipo: 'exito', texto: 'La persona fue desactivada correctamente.' });
      await cargarPersonas(true);
    } catch (err) {
      setPersonaAEliminar(null);
      setAviso({ tipo: 'error', texto: err.message });
    } finally {
      setEliminando(false);
    }
  }

  return (
    <SafeAreaView style={[styles.seguro, { backgroundColor: colors.fondo }]} edges={['top']}>
      <View style={[styles.marco, { paddingHorizontal: spacing.md, paddingTop: spacing.md }]}>
        <EncabezadoModulo
          icono={<IconPersonas size={24} activo />}
          titulo="Personas"
          subtitulo={`${personas.length} ${personas.length === 1 ? 'registro activo' : 'registros activos'}`}
          colorAcento={colors.personas}
          accionDerecha={<Boton titulo="+ Nueva" onPress={abrirCrear} />}
        />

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
            placeholder="Buscar por nombre, apellido o ciudad..."
            placeholderTextColor={colors.textoSuave}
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
            titulo="Cargando personas..."
            mensaje={
              avisoColdStart
                ? 'El servicio gratuito de Render está despertando...'
                : 'Consultando el listado en el servidor.'
            }
            colorModulo={colors.personas}
          />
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
          keyExtractor={(item) => String(item.id)}
          refreshing={refrescando}
          onRefresh={() => {
            setRefrescando(true);
            cargarPersonas(true);
          }}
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
                  busqueda
                    ? 'Sin coincidencias para tu búsqueda'
                    : 'Aún no hay personas registradas'
                }
                mensaje={
                  busqueda
                    ? 'Prueba con otro nombre o limpia el filtro.'
                    : 'Crea la primera persona para empezar a gestionar sus teléfonos y redes.'
                }
                accionTexto={busqueda ? 'Limpiar búsqueda' : 'Crear primera persona'}
                onAccion={busqueda ? () => setBusqueda('') : abrirCrear}
              />
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.marco}>
              <TarjetaMarea
                modulo="personas"
                onPress={() => setDetalleId(item.id)}
                accessibilityLabel={`Ver detalle de ${item.nombre} ${item.apellido}`}
              >
                <View style={styles.filaEntre}>
                  <View
                    style={[
                      styles.avatar,
                      {
                        backgroundColor: colors.primarioSuave,
                        borderRadius: radii.md
                      }
                    ]}
                  >
                    <Text style={[typography.tituloSeccion, { color: colors.personas }]}>
                      {String(item.nombre || '?').charAt(0).toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.flex}>
                    <Text style={[typography.tituloSeccion, { color: colors.texto }]}>
                      {item.nombre} {item.apellido}
                    </Text>
                    <Text style={[typography.subtitulo, { color: colors.textoSuave }]}>
                      {item.ciudad} · {item.edad} años
                    </Text>
                    <Text style={[typography.detalle, { color: colors.textoSuave }]}>
                      Nacimiento: {item.fecha_nacimiento}
                    </Text>
                  </View>

                  <IconoMarea nombre="chevron-forward" size={20} color={colors.textoSuave} />
                </View>
              </TarjetaMarea>
            </View>
          )}
        />
      )}

      {/* Modal Crear / Editar Persona */}
      <ModalFormulario
        visible={modalFormVisible}
        onCerrar={() => setModalFormVisible(false)}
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
          error={erroresForm.nombre}
        />

        <CampoTexto
          etiqueta="Apellido"
          valor={apellido}
          onChangeText={(v) => {
            setApellido(v);
            if (erroresForm.apellido) setErroresForm((p) => ({ ...p, apellido: '' }));
          }}
          placeholder="Ej. Arenas"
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
          etiqueta="Ciudad"
          valor={ciudad}
          onChangeText={(v) => {
            setCiudad(v);
            if (erroresForm.ciudad) setErroresForm((p) => ({ ...p, ciudad: '' }));
          }}
          placeholder="Ej. Medellín"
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
  limpiarBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  filaEntre: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }
});

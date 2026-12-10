import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useTemaMarea } from '../../../components/theme';
import BannerEstado from '../../../components/ui/BannerEstado';
import Boton from '../../../components/ui/Boton';
import CampoTexto from '../../../components/ui/CampoTexto';
import EstadoVista from '../../../components/ui/EstadoVista';
import ModalConfirmacion from '../../../components/ui/ModalConfirmacion';
import ModalFormulario from '../../../components/ui/ModalFormulario';
import SelectorLista from '../../../components/ui/SelectorLista';
import SkeletonTarjeta from '../../../components/ui/SkeletonTarjeta';
import TarjetaMarea from '../../../components/ui/TarjetaMarea';
import { IconRedes, IconTelefonos, IconoMarea } from '../../../components/ui/icons';
import {
  actualizarPerfilSocial,
  actualizarTelefono,
  crearPerfilSocial,
  crearTelefono,
  eliminarPerfilSocial,
  eliminarTelefono,
  listarRedesSociales,
  obtenerPersonaDetalle
} from '../../services/gestionService';
import { validarNumeroTelefono, validarUrlPerfil } from '../../utils/validaciones';

const OPCIONES_TIPO_TELEFONO = [
  { label: 'Celular', value: 'Celular' },
  { label: 'Fijo', value: 'Fijo' },
  { label: 'Trabajo', value: 'Trabajo' },
  { label: 'Otro', value: 'Otro' }
];

export default function PersonaDetalleModal({
  personaId,
  visible,
  onCerrar,
  onEditarPersona,
  onSolicitarEliminarPersona,
  onDatosActualizados
}) {
  const { colors, radii, spacing, typography } = useTemaMarea();

  const [persona, setPersona] = useState(null);
  const [redesCatalogo, setRedesCatalogo] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [aviso, setAviso] = useState(null);

  // Formulario de teléfono
  const [modalTelVisible, setModalTelVisible] = useState(false);
  const [telEditandoId, setTelEditandoId] = useState(null);
  const [numeroTel, setNumeroTel] = useState('');
  const [tipoTel, setTipoTel] = useState('Celular');
  const [activoTel, setActivoTel] = useState(true);
  const [erroresTel, setErroresTel] = useState({});
  const [guardandoTel, setGuardandoTel] = useState(false);

  // Formulario de perfil social
  const [modalPerfilVisible, setModalPerfilVisible] = useState(false);
  const [perfilOriginalRedId, setPerfilOriginalRedId] = useState(null);
  const [redSocialId, setRedSocialId] = useState('');
  const [urlPerfil, setUrlPerfil] = useState('');
  const [erroresPerfil, setErroresPerfil] = useState({});
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);

  // Confirmación eliminar teléfono o perfil
  const [confirmEliminar, setConfirmEliminar] = useState(null); // { tipo: 'tel' | 'perfil', id, etiqueta }
  const [eliminandoItem, setEliminandoItem] = useState(false);

  const cargarDetalle = async () => {
    if (!personaId) return;
    setCargando(true);
    setErrorCarga('');
    try {
      const [det, redes] = await Promise.all([
        obtenerPersonaDetalle(personaId),
        listarRedesSociales()
      ]);
      setPersona(det);
      const listaRedes = Array.isArray(redes) ? redes : [];
      setRedesCatalogo(listaRedes);
      if (listaRedes.length > 0 && !redSocialId) {
        setRedSocialId(String(listaRedes[0].id));
      }
    } catch (err) {
      setErrorCarga(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (!visible || !personaId) return undefined;
    let activo = true;
    (async () => {
      try {
        const [det, redes] = await Promise.all([
          obtenerPersonaDetalle(personaId),
          listarRedesSociales()
        ]);
        if (!activo) return;
        setErrorCarga('');
        setAviso(null);
        setPersona(det);
        const listaRedes = Array.isArray(redes) ? redes : [];
        setRedesCatalogo(listaRedes);
        if (listaRedes.length > 0) {
          setRedSocialId((prev) => prev || String(listaRedes[0].id));
        }
      } catch (err) {
        if (activo) setErrorCarga(err.message);
      } finally {
        if (activo) setCargando(false);
      }
    })();
    return () => {
      activo = false;
    };
  }, [visible, personaId]);

  function abrirCrearTelefono() {
    setTelEditandoId(null);
    setNumeroTel('');
    setTipoTel('Celular');
    setActivoTel(true);
    setErroresTel({});
    setModalTelVisible(true);
  }

  function abrirEditarTelefono(tel) {
    setTelEditandoId(tel.id);
    setNumeroTel(tel.numero || '');
    setTipoTel(tel.tipo || 'Celular');
    setActivoTel(tel.activo !== 0);
    setErroresTel({});
    setModalTelVisible(true);
  }

  async function guardarTelefono() {
    const errNum = validarNumeroTelefono(numeroTel);
    const errTipo = tipoTel ? '' : 'Selecciona el tipo de teléfono.';
    if (errNum || errTipo) {
      setErroresTel({ numero: errNum, tipo: errTipo });
      return;
    }

    setGuardandoTel(true);
    setAviso(null);
    try {
      const payload = {
        usuario_id: persona.id,
        numero: numeroTel.trim(),
        tipo: tipoTel,
        activo: activoTel ? 1 : 0
      };
      if (telEditandoId) {
        await actualizarTelefono(telEditandoId, payload);
        setAviso({ tipo: 'exito', texto: 'Teléfono actualizado correctamente.' });
      } else {
        await crearTelefono(payload);
        setAviso({ tipo: 'exito', texto: 'Teléfono agregado correctamente.' });
      }
      setModalTelVisible(false);
      await cargarDetalle();
      onDatosActualizados?.();
    } catch (err) {
      if (err.campos && Object.keys(err.campos).length > 0) {
        setErroresTel(err.campos);
      } else {
        setErroresTel({ numero: err.message });
      }
    } finally {
      setGuardandoTel(false);
    }
  }

  function abrirCrearPerfil() {
    setPerfilOriginalRedId(null);
    setRedSocialId(redesCatalogo[0] ? String(redesCatalogo[0].id) : '');
    setUrlPerfil('');
    setErroresPerfil({});
    setModalPerfilVisible(true);
  }

  function abrirEditarPerfil(perf) {
    setPerfilOriginalRedId(perf.red_social_id);
    setRedSocialId(String(perf.red_social_id));
    setUrlPerfil(perf.url_perfil || '');
    setErroresPerfil({});
    setModalPerfilVisible(true);
  }

  async function guardarPerfil() {
    const errRed = redSocialId ? '' : 'Selecciona una red social.';
    const errUrl = validarUrlPerfil(urlPerfil);
    if (errRed || errUrl) {
      setErroresPerfil({ red_social_id: errRed, url_perfil: errUrl });
      return;
    }

    setGuardandoPerfil(true);
    setAviso(null);
    try {
      const payload = {
        red_social_id: Number(redSocialId),
        usuario_id: persona.id,
        url_perfil: urlPerfil.trim()
      };
      if (perfilOriginalRedId) {
        await actualizarPerfilSocial(perfilOriginalRedId, persona.id, payload);
        setAviso({ tipo: 'exito', texto: 'Perfil social actualizado correctamente.' });
      } else {
        await crearPerfilSocial(payload);
        setAviso({ tipo: 'exito', texto: 'Perfil social agregado correctamente.' });
      }
      setModalPerfilVisible(false);
      await cargarDetalle();
      onDatosActualizados?.();
    } catch (err) {
      if (err.status === 409) {
        setErroresPerfil({
          red_social_id: 'Esta persona ya tiene un perfil registrado en esa red social.'
        });
      } else if (err.campos && Object.keys(err.campos).length > 0) {
        setErroresPerfil(err.campos);
      } else {
        setErroresPerfil({ url_perfil: err.message });
      }
    } finally {
      setGuardandoPerfil(false);
    }
  }

  async function ejecutarEliminacion() {
    if (!confirmEliminar || !persona) return;
    setEliminandoItem(true);
    try {
      if (confirmEliminar.tipo === 'tel') {
        await eliminarTelefono(confirmEliminar.id);
        setAviso({ tipo: 'exito', texto: 'Teléfono eliminado.' });
      } else {
        await eliminarPerfilSocial(confirmEliminar.id, persona.id);
        setAviso({ tipo: 'exito', texto: 'Perfil social eliminado.' });
      }
      setConfirmEliminar(null);
      await cargarDetalle();
      onDatosActualizados?.();
    } catch (err) {
      setConfirmEliminar(null);
      setAviso({ tipo: 'error', texto: err.message });
    } finally {
      setEliminandoItem(false);
    }
  }

  return (
    <>
      <ModalFormulario
        visible={visible}
        onCerrar={onCerrar}
        titulo={
          persona && persona.id === personaId
            ? `${persona.nombre} ${persona.apellido}`
            : 'Detalle de persona'
        }
      >
        {(cargando || !persona || persona.id !== personaId) && !errorCarga ? (
          <SkeletonTarjeta modulo="personas" cantidad={3} />
        ) : errorCarga ? (
          <EstadoVista
            tipo="error"
            titulo="No pudimos cargar el detalle"
            mensaje={errorCarga}
            accionTexto="Reintentar"
            onAccion={cargarDetalle}
          />
        ) : persona ? (
          <View>
            <BannerEstado
              tipo={aviso?.tipo}
              mensaje={aviso?.texto}
              onCerrar={() => setAviso(null)}
            />

            {/* Tarjeta resumen persona */}
            <TarjetaMarea modulo="personas">
              <Text style={[typography.tituloSeccion, { color: colors.texto }]}>
                {persona.nombre} {persona.apellido}
              </Text>
              <Text style={[typography.subtitulo, { color: colors.textoSuave, marginTop: spacing.xs }]}>
                Ciudad: {persona.ciudad}
              </Text>
              <Text style={[typography.subtitulo, { color: colors.textoSuave }]}>
                Edad calculada por el servidor: {persona.edad} años
              </Text>
              <Text style={[typography.detalle, { color: colors.textoSuave, marginTop: spacing.xs }]}>
                Fecha de nacimiento: {persona.fecha_nacimiento}
              </Text>

              <View style={[styles.filaBotones, { marginTop: spacing.md, gap: spacing.sm }]}>
                <Boton
                  titulo="Editar persona"
                  variante="suave"
                  icono="pencil-outline"
                  onPress={() => onEditarPersona(persona)}
                  style={styles.flex}
                />
                <Boton
                  titulo="Eliminar"
                  variante="peligro"
                  icono="trash-outline"
                  onPress={() => onSolicitarEliminarPersona(persona)}
                  style={styles.flex}
                />
              </View>
            </TarjetaMarea>

            {/* Sección Teléfonos */}
            <View style={[styles.filaCabecera, { marginTop: spacing.sm, marginBottom: spacing.sm }]}>
              <View style={[styles.tituloIcono, { gap: spacing.xs }]}>
                <IconTelefonos size={20} activo />
                <Text style={[typography.tituloSeccion, { color: colors.texto }]}>
                  Teléfonos ({persona.telefonos?.length || 0})
                </Text>
              </View>
              <Boton
                titulo="+ Agregar"
                variante="acento"
                onPress={abrirCrearTelefono}
                style={{ minHeight: 44 }}
              />
            </View>

            {(persona.telefonos || []).length === 0 ? (
              <EstadoVista
                tipo="vacio"
                icono="call-outline"
                colorModulo={colors.telefonos}
                titulo="Sin teléfonos registrados"
                mensaje="Agrega un número de celular, fijo o trabajo para esta persona."
                accionTexto="Agregar teléfono"
                onAccion={abrirCrearTelefono}
              />
            ) : (
              (persona.telefonos || []).map((tel) => (
                <TarjetaMarea key={tel.id} modulo="telefonos">
                  <View style={styles.filaEntre}>
                    <Pressable
                      onPress={() => Linking.openURL(`tel:${String(tel.numero || '').replace(/\s+/g, '')}`).catch(() => {})}
                      accessibilityRole="button"
                      accessibilityLabel={`Llamar al ${tel.numero}`}
                      accessibilityHint="Abre el marcador telefónico"
                      style={styles.flex}
                    >
                      <Text maxFontSizeMultiplier={1.45} style={[typography.tituloSeccion, { color: colors.texto }]}>
                        {tel.numero}
                      </Text>
                      <Text maxFontSizeMultiplier={1.5} style={[typography.subtitulo, { color: colors.textoSuave }]}>
                        {tel.tipo} · {tel.activo === 1 ? 'Activo' : 'Inactivo'} · Toca para llamar
                      </Text>
                    </Pressable>
                    <View style={[styles.accionesMini, { gap: spacing.xs }]}>
                      <Pressable
                        onPress={() => abrirEditarTelefono(tel)}
                        accessibilityRole="button"
                        accessibilityLabel={`Editar teléfono ${tel.numero}`}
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
                            tipo: 'tel',
                            id: tel.id,
                            etiqueta: `¿Seguro que quieres eliminar el número ${tel.numero}?`
                          })
                        }
                        accessibilityRole="button"
                        accessibilityLabel={`Eliminar teléfono ${tel.numero}`}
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
              ))
            )}

            {/* Sección Perfiles sociales */}
            <View style={[styles.filaCabecera, { marginTop: spacing.md, marginBottom: spacing.sm }]}>
              <View style={[styles.tituloIcono, { gap: spacing.xs }]}>
                <IconRedes size={20} activo />
                <Text style={[typography.tituloSeccion, { color: colors.texto }]}>
                  Perfiles sociales ({persona.perfiles?.length || 0})
                </Text>
              </View>
              <Boton
                titulo="+ Agregar"
                variante="acento"
                onPress={abrirCrearPerfil}
                deshabilitado={redesCatalogo.length === 0}
                style={{ minHeight: 44 }}
              />
            </View>

            {(persona.perfiles || []).length === 0 ? (
              <EstadoVista
                tipo="vacio"
                icono="share-social-outline"
                colorModulo={colors.redes}
                titulo="Sin perfiles sociales"
                mensaje={
                  redesCatalogo.length > 0
                    ? 'Vincula un enlace de red social a esta persona.'
                    : 'Crea primero una red social en la pestaña Redes.'
                }
                accionTexto={redesCatalogo.length > 0 ? 'Agregar perfil' : undefined}
                onAccion={redesCatalogo.length > 0 ? abrirCrearPerfil : undefined}
              />
            ) : (
              (persona.perfiles || []).map((perf) => (
                <TarjetaMarea
                  key={`${perf.red_social_id}-${perf.usuario_id}`}
                  modulo="redes"
                >
                  <View style={styles.filaEntre}>
                    <Pressable
                      onPress={() => {
                        if (/^https?:\/\//i.test(String(perf.url_perfil || ''))) {
                          Linking.openURL(perf.url_perfil).catch(() => {});
                        }
                      }}
                      accessibilityRole="link"
                      accessibilityLabel={`Abrir ${perf.red_social}: ${perf.url_perfil}`}
                      style={styles.flex}
                    >
                      <Text maxFontSizeMultiplier={1.45} style={[typography.tituloSeccion, { color: colors.texto }]}>
                        {perf.red_social}
                      </Text>
                      <Text
                        numberOfLines={1}
                        maxFontSizeMultiplier={1.5}
                        style={[typography.subtitulo, { color: colors.success }]}
                      >
                        {perf.url_perfil}
                      </Text>
                    </Pressable>
                    <View style={[styles.accionesMini, { gap: spacing.xs }]}>
                      <Pressable
                        onPress={() => abrirEditarPerfil(perf)}
                        accessibilityRole="button"
                        accessibilityLabel={`Editar perfil de ${perf.red_social}`}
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
                            id: perf.red_social_id,
                            etiqueta: `¿Seguro que quieres quitar el perfil de ${perf.red_social}?`
                          })
                        }
                        accessibilityRole="button"
                        accessibilityLabel={`Eliminar perfil de ${perf.red_social}`}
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
              ))
            )}
          </View>
        ) : null}
      </ModalFormulario>

      {/* Modal crear/editar teléfono */}
      <ModalFormulario
        visible={modalTelVisible}
        onCerrar={() => setModalTelVisible(false)}
        titulo={telEditandoId ? 'Editar teléfono' : 'Nuevo teléfono'}
        pie={
          <Boton
            titulo={telEditandoId ? 'Actualizar teléfono' : 'Guardar teléfono'}
            onPress={guardarTelefono}
            cargando={guardandoTel}
          />
        }
      >
        <CampoTexto
          etiqueta="Número telefónico"
          valor={numeroTel}
          onChangeText={(v) => {
            setNumeroTel(v);
            if (erroresTel.numero) setErroresTel((p) => ({ ...p, numero: '' }));
          }}
          placeholder="+573001234567"
          keyboardType="phone-pad"
          ayuda="Entre 7 y 15 dígitos (admite + al inicio)"
          error={erroresTel.numero}
        />

        <SelectorLista
          etiqueta="Tipo de teléfono"
          valorSeleccionado={tipoTel}
          onValorCambiado={(v) => {
            setTipoTel(v);
            if (erroresTel.tipo) setErroresTel((p) => ({ ...p, tipo: '' }));
          }}
          opciones={OPCIONES_TIPO_TELEFONO}
          placeholder={null}
          error={erroresTel.tipo}
        />

        <View style={[styles.filaSwitch, { marginTop: spacing.md }]}>
          <Text style={[typography.etiqueta, { color: colors.texto }]}>Teléfono activo</Text>
          <Switch
            value={activoTel}
            onValueChange={setActivoTel}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.surface}
          />
        </View>
      </ModalFormulario>

      {/* Modal agregar/editar perfil social */}
      <ModalFormulario
        visible={modalPerfilVisible}
        onCerrar={() => setModalPerfilVisible(false)}
        titulo={perfilOriginalRedId ? 'Editar perfil social' : 'Agregar perfil social'}
        pie={
          <Boton
            titulo={perfilOriginalRedId ? 'Actualizar perfil social' : 'Guardar perfil social'}
            onPress={guardarPerfil}
            cargando={guardandoPerfil}
          />
        }
      >
        <SelectorLista
          etiqueta="Red social"
          valorSeleccionado={redSocialId}
          onValorCambiado={(v) => {
            setRedSocialId(String(v));
            if (erroresPerfil.red_social_id) {
              setErroresPerfil((p) => ({ ...p, red_social_id: '' }));
            }
          }}
          opciones={redesCatalogo.map((r) => ({ label: r.nombre, value: String(r.id) }))}
          error={erroresPerfil.red_social_id}
        />

        <CampoTexto
          etiqueta="URL del perfil"
          valor={urlPerfil}
          onChangeText={(v) => {
            setUrlPerfil(v);
            if (erroresPerfil.url_perfil) {
              setErroresPerfil((p) => ({ ...p, url_perfil: '' }));
            }
          }}
          placeholder="https://github.com/usuario"
          autoCapitalize="none"
          keyboardType="url"
          ayuda="Debe comenzar con http:// o https://"
          error={erroresPerfil.url_perfil}
        />
      </ModalFormulario>

      <ModalConfirmacion
        visible={Boolean(confirmEliminar)}
        titulo="Confirmar eliminación"
        mensaje={confirmEliminar?.etiqueta}
        cargando={eliminandoItem}
        onCancelar={() => setConfirmEliminar(null)}
        onConfirmar={ejecutarEliminacion}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  filaBotones: { flexDirection: 'row' },
  filaCabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  tituloIcono: { flexDirection: 'row', alignItems: 'center' },
  filaEntre: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  accionesMini: { flexDirection: 'row' },
  btnMini: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  filaSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48
  }
});

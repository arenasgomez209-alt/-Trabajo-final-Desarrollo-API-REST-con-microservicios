import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTemaMarea } from '../../../components/theme';
import BannerEstado from '../../../components/ui/BannerEstado';
import Boton from '../../../components/ui/Boton';
import CampoTexto from '../../../components/ui/CampoTexto';
import TarjetaMarea from '../../../components/ui/TarjetaMarea';
import { IconoMarea } from '../../../components/ui/icons';
import { registrarCuenta } from '../../services/authService';
import { guardarUltimoCorreo } from '../../utils/cacheLocal';
import {
  evaluarPassword,
  validarCorreo,
  validarTextoRequerido
} from '../../utils/validaciones';

export default function RegistroModule() {
  const params = useLocalSearchParams();
  const { colors, spacing, typography } = useTemaMarea();

  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState(String(params?.correo || ''));
  const [password, setPassword] = useState('');
  const [tocado, setTocado] = useState({ nombre: false, correo: false, password: false });
  const [erroresServidor, setErroresServidor] = useState({});
  const [cargando, setCargando] = useState(false);
  const [avisoColdStart, setAvisoColdStart] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  const timerRef = useRef(null);
  const correoInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  const estadoPassword = evaluarPassword(password);
  const errorNombre =
    erroresServidor.nombre || (tocado.nombre ? validarTextoRequerido(nombre, 'nombre', 100) : '');
  const errorCorreo =
    erroresServidor.correo || (tocado.correo ? validarCorreo(correo) : '');
  const errorPassword =
    erroresServidor.password || (tocado.password ? estadoPassword.mensaje : '');

  async function manejarRegistro() {
    setTocado({ nombre: true, correo: true, password: true });
    setErroresServidor({});
    setErrorGeneral('');

    const eNom = validarTextoRequerido(nombre, 'nombre', 100);
    const eCor = validarCorreo(correo);
    const ePass = estadoPassword.mensaje;

    if (eNom || eCor || ePass) {
      return;
    }

    setCargando(true);
    timerRef.current = setTimeout(() => setAvisoColdStart(true), 4000);

    try {
      const correoLimpio = correo.trim().toLowerCase();
      const resp = await registrarCuenta({
        nombre: nombre.trim(),
        correo: correoLimpio,
        password
      });
      await guardarUltimoCorreo(correoLimpio);
      router.replace({
        pathname: '/verificar',
        params: {
          correo: correoLimpio,
          enviado: resp?.correoEnviado ? '1' : '0'
        }
      });
    } catch (err) {
      if (err.campos && Object.keys(err.campos).length > 0) {
        setErroresServidor(err.campos);
      }
      setErrorGeneral(err.message);
    } finally {
      clearTimeout(timerRef.current);
      setAvisoColdStart(false);
      setCargando(false);
    }
  }

  const reglas = [
    { texto: 'Mínimo 8 caracteres', ok: estadoPassword.reglas.longitud },
    { texto: 'Al menos una mayúscula', ok: estadoPassword.reglas.mayuscula },
    { texto: 'Al menos una minúscula', ok: estadoPassword.reglas.minuscula },
    { texto: 'Al menos un número', ok: estadoPassword.reglas.numero }
  ];

  return (
    <SafeAreaView style={[styles.seguro, { backgroundColor: colors.fondo }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.marco}>
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Volver al inicio de sesión"
              style={[styles.volverBtn, { marginBottom: spacing.sm, gap: spacing.xs }]}
            >
              <IconoMarea nombre="arrow-back" size={20} color={colors.primario} />
              <Text style={[typography.etiqueta, { color: colors.primario }]}>
                Volver al inicio de sesión
              </Text>
            </Pressable>

            <Text style={[typography.tituloPantalla, { color: colors.texto }]}>
              Crear cuenta
            </Text>
            <Text style={[typography.subtitulo, { color: colors.textoSuave, marginBottom: spacing.md }]}>
              Te enviaremos un código de 6 dígitos a tu correo para activar tu cuenta.
            </Text>

            {avisoColdStart ? (
              <BannerEstado
                tipo="aviso"
                mensaje="Despertando el servidor, esto puede tardar hasta un minuto..."
              />
            ) : null}

            {errorGeneral ? (
              <BannerEstado
                tipo="error"
                mensaje={errorGeneral}
                accionTexto="Reintentar"
                onAccion={manejarRegistro}
                onCerrar={() => setErrorGeneral('')}
              />
            ) : null}

            <TarjetaMarea modulo="primario">
              <CampoTexto
                etiqueta="Nombre completo"
                valor={nombre}
                onChangeText={(v) => {
                  setNombre(v);
                  setTocado((p) => ({ ...p, nombre: true }));
                  if (erroresServidor.nombre) setErroresServidor((p) => ({ ...p, nombre: '' }));
                }}
                placeholder="Ej. Laura Gómez"
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
                onSubmitEditing={() => correoInputRef.current?.focus()}
                error={errorNombre}
              />

              <CampoTexto
                inputRef={correoInputRef}
                etiqueta="Correo electrónico"
                valor={correo}
                onChangeText={(v) => {
                  setCorreo(v);
                  setTocado((p) => ({ ...p, correo: true }));
                  if (erroresServidor.correo) setErroresServidor((p) => ({ ...p, correo: '' }));
                }}
                placeholder="nombre@correo.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => passwordInputRef.current?.focus()}
                error={errorCorreo}
              />

              <CampoTexto
                inputRef={passwordInputRef}
                etiqueta="Contraseña"
                valor={password}
                onChangeText={(v) => {
                  setPassword(v);
                  setTocado((p) => ({ ...p, password: true }));
                  if (erroresServidor.password) setErroresServidor((p) => ({ ...p, password: '' }));
                }}
                placeholder="Crea una contraseña segura"
                esPassword
                autoCapitalize="none"
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="done"
                onSubmitEditing={manejarRegistro}
                error={errorPassword}
              />

              <View
                accessibilityLabel={`Requisitos de contraseña cumplidos: ${
                  reglas.filter((r) => r.ok).length
                } de ${reglas.length}`}
                style={{ marginTop: spacing.sm, gap: spacing.xs }}
              >
                {reglas.map((regla) => (
                  <View key={regla.texto} style={[styles.reglaFila, { gap: spacing.xs }]}>
                    <IconoMarea
                      nombre={regla.ok ? 'checkmark-circle' : 'ellipse-outline'}
                      size={16}
                      color={regla.ok ? colors.exito : colors.textoSuave}
                    />
                    <Text
                      style={[
                        typography.detalle,
                        { color: regla.ok ? colors.exito : colors.textoSuave }
                      ]}
                    >
                      {regla.texto}
                    </Text>
                  </View>
                ))}
              </View>

              <Boton
                titulo="Crear cuenta y enviar código"
                onPress={manejarRegistro}
                cargando={cargando}
                style={{ marginTop: spacing.lg }}
              />
            </TarjetaMarea>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  seguro: { flex: 1 },
  marco: { width: '100%', maxWidth: 540, alignSelf: 'center' },
  volverBtn: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  reglaFila: { flexDirection: 'row', alignItems: 'center' }
});

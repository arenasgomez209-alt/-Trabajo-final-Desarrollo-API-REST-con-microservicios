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
import {
  reenviarVerificacionCorreo,
  verificarCodigoCorreo
} from '../../services/authService';
import { validarCorreo } from '../../utils/validaciones';

const ESPERA_REENVIO_SEG = 30;

export default function VerificarModule() {
  const params = useLocalSearchParams();
  const { colors, spacing, typography } = useTemaMarea();

  const [correo, setCorreo] = useState(String(params?.correo || ''));
  const [codigo, setCodigo] = useState('');
  const [erroresCampo, setErroresCampo] = useState({});
  const [cargando, setCargando] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [segundosEspera, setSegundosEspera] = useState(params?.enviado === '1' ? ESPERA_REENVIO_SEG : 0);
  const [avisoColdStart, setAvisoColdStart] = useState(false);
  const [aviso, setAviso] = useState(() => {
    if (params?.pendiente === '1') {
      return {
        tipo: 'aviso',
        texto: 'Tu cuenta aún no está verificada. Ingresa el código de 6 dígitos o solicita uno nuevo.'
      };
    }
    if (params?.enviado === '1') {
      return {
        tipo: 'exito',
        texto: 'Enviamos un código de 6 dígitos a tu correo (vence en 15 minutos, máximo 5 intentos).'
      };
    }
    if (params?.enviado === '0') {
      return {
        tipo: 'aviso',
        texto: 'Tu cuenta fue creada, pero el correo tardó en enviarse. Usa "Reenviar código".'
      };
    }
    return null;
  });

  const timerColdRef = useRef(null);
  const codigoInputRef = useRef(null);

  useEffect(() => {
    if (segundosEspera <= 0) return undefined;
    const id = setInterval(() => {
      setSegundosEspera((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [segundosEspera]);

  useEffect(() => {
    return () => clearTimeout(timerColdRef.current);
  }, []);

  async function manejarVerificar() {
    setAviso(null);
    const errCorreo = validarCorreo(correo);
    const codigoLimpio = codigo.trim();
    const errCodigo =
      codigoLimpio.length !== 6 || !/^\d{6}$/.test(codigoLimpio)
        ? 'Ingresa el código numérico de 6 dígitos.'
        : '';

    if (errCorreo || errCodigo) {
      setErroresCampo({ correo: errCorreo, codigo: errCodigo });
      return;
    }

    setErroresCampo({});
    setCargando(true);
    timerColdRef.current = setTimeout(() => setAvisoColdStart(true), 4000);

    try {
      await verificarCodigoCorreo({
        correo: correo.trim().toLowerCase(),
        codigo: codigoLimpio
      });
      router.replace({
        pathname: '/login',
        params: { correo: correo.trim().toLowerCase(), verificada: '1' }
      });
    } catch (err) {
      setAviso({
        tipo: 'error',
        texto: `${err.message} Si venció o agotaste los 5 intentos, solicita un código nuevo.`
      });
    } finally {
      clearTimeout(timerColdRef.current);
      setAvisoColdStart(false);
      setCargando(false);
    }
  }

  async function manejarReenviar() {
    setAviso(null);
    const errCorreo = validarCorreo(correo);
    if (errCorreo) {
      setErroresCampo({ correo: errCorreo });
      return;
    }

    setErroresCampo({});
    setReenviando(true);
    timerColdRef.current = setTimeout(() => setAvisoColdStart(true), 4000);

    try {
      const resp = await reenviarVerificacionCorreo({ correo: correo.trim().toLowerCase() });
      setSegundosEspera(ESPERA_REENVIO_SEG);
      setAviso({
        tipo: 'exito',
        texto: resp?.mensaje || 'Enviamos un nuevo código de 6 dígitos a tu correo.'
      });
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message });
    } finally {
      clearTimeout(timerColdRef.current);
      setAvisoColdStart(false);
      setReenviando(false);
    }
  }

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
              onPress={() => router.replace('/login')}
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
              Verificar correo
            </Text>
            <Text style={[typography.subtitulo, { color: colors.textoSuave, marginBottom: spacing.md }]}>
              Escribe el código de 6 dígitos que enviamos a tu bandeja de entrada.
            </Text>

            {avisoColdStart ? (
              <BannerEstado
                tipo="aviso"
                mensaje="Despertando el servidor, esto puede tardar hasta un minuto..."
              />
            ) : null}

            {aviso ? (
              <BannerEstado
                tipo={aviso.tipo}
                mensaje={aviso.texto}
                onCerrar={() => setAviso(null)}
              />
            ) : null}

            <TarjetaMarea modulo="primario">
              <CampoTexto
                etiqueta="Correo electrónico"
                valor={correo}
                onChangeText={setCorreo}
                placeholder="nombre@correo.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => codigoInputRef.current?.focus()}
                error={erroresCampo.correo}
              />

              <CampoTexto
                inputRef={codigoInputRef}
                etiqueta="Código de verificación (6 dígitos)"
                valor={codigo}
                onChangeText={(v) => {
                  setCodigo(v.replace(/\D/g, ''));
                  if (erroresCampo.codigo) setErroresCampo((p) => ({ ...p, codigo: '' }));
                }}
                placeholder="000000"
                keyboardType="number-pad"
                maxLength={6}
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                returnKeyType="done"
                onSubmitEditing={manejarVerificar}
                ayuda="Revisa también spam o promociones. Vence en 15 minutos (máx. 5 intentos)."
                style={styles.inputCodigo}
                error={erroresCampo.codigo}
              />

              <Boton
                titulo="Verificar cuenta"
                onPress={manejarVerificar}
                cargando={cargando}
                style={{ marginTop: spacing.lg }}
              />

              <Boton
                titulo={
                  segundosEspera > 0
                    ? `Reenviar código (${segundosEspera}s)`
                    : 'Reenviar código al correo'
                }
                variante="suave"
                onPress={manejarReenviar}
                cargando={reenviando}
                deshabilitado={segundosEspera > 0 || cargando}
                style={{ marginTop: spacing.sm }}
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
  inputCodigo: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 6,
    textAlign: 'center'
  }
});

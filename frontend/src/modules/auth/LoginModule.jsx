import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useRef, useState } from 'react';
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
import { useAuth } from '../../context/AuthContext';
import {
  canjearCodigoOAuth,
  iniciarSesionCorreo,
  obtenerUrlInicioOAuth
} from '../../services/authService';
import { guardarUltimoCorreo, leerUltimoCorreo } from '../../utils/cacheLocal';
import { validarCorreo } from '../../utils/validaciones';

WebBrowser.maybeCompleteAuthSession();

function extraerCodigoOAuth(url) {
  if (!url) return null;
  const match = String(url).match(/[?&]codigo=([^&#]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export default function LoginModule() {
  const params = useLocalSearchParams();
  const { colors, radii, spacing, typography } = useTemaMarea();
  const { iniciarSesionConToken, avisoSesion, limpiarAvisoSesion } = useAuth();

  const [correo, setCorreo] = useState(String(params?.correo || ''));
  const [password, setPassword] = useState('');
  const [erroresCampo, setErroresCampo] = useState({});
  const [cargando, setCargando] = useState(false);
  const [avisoColdStart, setAvisoColdStart] = useState(false);
  const [aviso, setAviso] = useState(() => {
    if (params?.codigo) {
      return {
        tipo: 'info',
        texto: 'Completando inicio de sesión con tu cuenta social...'
      };
    }
    if (params?.verificada === '1') {
      return {
        tipo: 'exito',
        texto: 'Tu correo ya quedó verificado. Ahora inicia sesión con tu cuenta.'
      };
    }
    return null;
  });
  const [mostrarCanjeManual, setMostrarCanjeManual] = useState(false);
  const [codigoOAuth, setCodigoOAuth] = useState(String(params?.codigo || ''));
  const timerColdStartRef = useRef(null);
  const passwordInputRef = useRef(null);

  useEffect(() => {
    if (params?.correo) return undefined;
    let activo = true;
    (async () => {
      const ultimo = await leerUltimoCorreo();
      if (activo && ultimo) {
        setCorreo((prev) => prev || ultimo);
      }
    })();
    return () => {
      activo = false;
    };
  }, [params?.correo]);

  const iniciarTemporizadorColdStart = useCallback(() => {
    clearTimeout(timerColdStartRef.current);
    setAvisoColdStart(false);
    timerColdStartRef.current = setTimeout(() => {
      setAvisoColdStart(true);
    }, 4000);
  }, []);

  const detenerTemporizadorColdStart = useCallback(() => {
    clearTimeout(timerColdStartRef.current);
    setAvisoColdStart(false);
  }, []);

  const procesarCanjeOAuth = useCallback(
    async (codigoRecibido) => {
      const limpio = String(codigoRecibido || '').trim();
      if (!limpio) {
        setAviso({ tipo: 'error', texto: 'Pega el código OAuth recibido para continuar.' });
        return;
      }

      setCargando(true);
      setAviso(null);
      iniciarTemporizadorColdStart();
      try {
        const resp = await canjearCodigoOAuth({ codigo: limpio });
        await iniciarSesionConToken(resp.token, resp.usuario);
      } catch (err) {
        setAviso({ tipo: 'error', texto: err.message });
      } finally {
        detenerTemporizadorColdStart();
        setCargando(false);
      }
    },
    [iniciarSesionConToken, iniciarTemporizadorColdStart, detenerTemporizadorColdStart]
  );

  useEffect(() => {
    const cod = String(params?.codigo || '').trim();
    if (!cod) return undefined;
    let activo = true;
    (async () => {
      try {
        const resp = await canjearCodigoOAuth({ codigo: cod });
        if (activo) {
          await iniciarSesionConToken(resp.token, resp.usuario);
        }
      } catch (err) {
        if (activo) {
          setAviso({ tipo: 'error', texto: err.message });
        }
      }
    })();
    return () => {
      activo = false;
    };
  }, [params?.codigo, iniciarSesionConToken]);

  useEffect(() => {
    const manejarUrl = (url) => {
      const cod = extraerCodigoOAuth(url);
      if (cod) {
        setCodigoOAuth(cod);
        procesarCanjeOAuth(cod);
      }
    };

    Linking.getInitialURL().then((urlInicial) => {
      if (urlInicial) manejarUrl(urlInicial);
    });

    const suscripcion = Linking.addEventListener('url', ({ url }) => manejarUrl(url));
    return () => {
      suscripcion.remove();
      detenerTemporizadorColdStart();
    };
  }, [procesarCanjeOAuth, detenerTemporizadorColdStart]);

  async function manejarLogin() {
    limpiarAvisoSesion();
    setAviso(null);

    const errorCorreo = validarCorreo(correo);
    const errorPassword = password ? '' : 'Ingresa tu contraseña.';
    if (errorCorreo || errorPassword) {
      setErroresCampo({ correo: errorCorreo, password: errorPassword });
      return;
    }

    setErroresCampo({});
    setCargando(true);
    iniciarTemporizadorColdStart();

    try {
      const correoLimpio = correo.trim().toLowerCase();
      const resp = await iniciarSesionCorreo({
        correo: correoLimpio,
        password
      });
      await guardarUltimoCorreo(correoLimpio);
      await iniciarSesionConToken(resp.token, resp.usuario);
    } catch (err) {
      if (err.status === 403) {
        router.push({
          pathname: '/verificar',
          params: { correo: correo.trim().toLowerCase(), pendiente: '1' }
        });
        return;
      }
      if (err.campos && Object.keys(err.campos).length > 0) {
        setErroresCampo(err.campos);
      }
      setAviso({ tipo: 'error', texto: err.message });
    } finally {
      detenerTemporizadorColdStart();
      setCargando(false);
    }
  }

  async function manejarOAuth(proveedor) {
    limpiarAvisoSesion();
    setAviso(null);

    try {
      const urlRetorno = Linking.createURL('auth');
      const urlInicio = obtenerUrlInicioOAuth(proveedor, urlRetorno);

      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && window.location) {
          if (window.self !== window.top && typeof window.open === 'function') {
            window.open(urlInicio, '_blank');
            setMostrarCanjeManual(true);
            setAviso({
              tipo: 'info',
              texto:
                'Abrimos una pestaña nueva para iniciar sesión (Google no permite abrirse dentro de simuladores/marcos). Al volver, continuarás en la app.'
            });
            return;
          }
          window.location.assign(urlInicio);
          return;
        }
        await Linking.openURL(urlInicio);
        return;
      }

      const resultado = await WebBrowser.openAuthSessionAsync(urlInicio, urlRetorno);
      if (resultado?.type === 'success' && resultado.url) {
        const cod = extraerCodigoOAuth(resultado.url);
        if (cod) {
          await procesarCanjeOAuth(cod);
          return;
        }
      }

      setMostrarCanjeManual(true);
      setAviso({
        tipo: 'info',
        texto:
          'Si el navegador mostró el resultado con un código temporal, pégalo en el campo OAuth para iniciar sesión.'
      });
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message || 'No se pudo abrir el inicio de sesión.' });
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
            <View style={[styles.cabeceraMarca, { marginVertical: spacing.md }]}>
              <View
                style={[
                  styles.logoCirculo,
                  {
                    backgroundColor: colors.primario,
                    borderRadius: radii.lg
                  }
                ]}
              >
                <IconoMarea nombre="water-outline" size={30} color={colors.textoSobrePrimario} />
              </View>
              <Text style={[typography.tituloPantalla, { color: colors.texto, marginTop: spacing.sm }]}>
                Almacenamiento de Personas
              </Text>
              <Text style={[typography.subtitulo, { color: colors.textoSuave, textAlign: 'center' }]}>
                Gestiona personas, teléfonos, redes sociales y reportes PDF desde tu móvil
              </Text>
            </View>

            {avisoSesion ? (
              <BannerEstado
                tipo="aviso"
                mensaje={avisoSesion}
                onCerrar={limpiarAvisoSesion}
              />
            ) : null}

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
                accionTexto={aviso.tipo === 'error' ? 'Reintentar' : undefined}
                onAccion={aviso.tipo === 'error' ? manejarLogin : undefined}
                onCerrar={() => setAviso(null)}
              />
            ) : null}

            <TarjetaMarea modulo="primario">
              <Text style={[typography.tituloSeccion, { color: colors.texto }]}>
                Iniciar sesión
              </Text>
              <Text style={[typography.subtitulo, { color: colors.textoSuave }]}>
                Ingresa con tu cuenta verificada
              </Text>

              <CampoTexto
                etiqueta="Correo electrónico"
                valor={correo}
                onChangeText={(v) => {
                  setCorreo(v);
                  if (erroresCampo.correo) setErroresCampo((p) => ({ ...p, correo: '' }));
                }}
                placeholder="nombre@correo.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => passwordInputRef.current?.focus()}
                error={erroresCampo.correo}
              />

              <CampoTexto
                inputRef={passwordInputRef}
                etiqueta="Contraseña"
                valor={password}
                onChangeText={(v) => {
                  setPassword(v);
                  if (erroresCampo.password) setErroresCampo((p) => ({ ...p, password: '' }));
                }}
                placeholder="Tu contraseña"
                esPassword
                autoCapitalize="none"
                autoComplete="password"
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={manejarLogin}
                error={erroresCampo.password}
              />

              <Boton
                titulo="Iniciar sesión"
                onPress={manejarLogin}
                cargando={cargando}
                accessibilityHint="Inicia sesión en tu cuenta con correo y contraseña"
                style={{ marginTop: spacing.lg }}
              />

              <View style={[styles.enlacesFila, { marginTop: spacing.md, gap: spacing.sm }]}>
                <Pressable
                  onPress={() =>
                    router.push({ pathname: '/registro', params: { correo: correo.trim() } })
                  }
                  accessibilityRole="button"
                  accessibilityHint="Abre el formulario para crear una cuenta nueva"
                  style={styles.enlaceBtn}
                >
                  <Text maxFontSizeMultiplier={1.5} style={[typography.etiqueta, { color: colors.primario }]}>
                    ¿No tienes cuenta? Regístrate
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() =>
                    router.push({ pathname: '/verificar', params: { correo: correo.trim() } })
                  }
                  accessibilityRole="button"
                  style={styles.enlaceBtn}
                >
                  <Text style={[typography.detalle, { color: colors.textoSuave }]}>
                    Tengo un código de verificación
                  </Text>
                </Pressable>
              </View>
            </TarjetaMarea>

            <TarjetaMarea modulo="redes">
              <Text style={[typography.tituloSeccion, { color: colors.texto }]}>
                O continúa con tu cuenta social
              </Text>
              <Text
                style={[
                  typography.subtitulo,
                  { color: colors.textoSuave, marginBottom: spacing.md }
                ]}
              >
                Acceso rápido sin contraseña mediante OAuth 2.0
              </Text>

              <View style={{ gap: spacing.sm }}>
                <Boton
                  titulo="Continuar con Google"
                  variante="google"
                  icono="logo-google"
                  onPress={() => manejarOAuth('google')}
                  deshabilitado={cargando}
                />
                <Boton
                  titulo="Continuar con Facebook"
                  variante="facebook"
                  icono="logo-facebook"
                  onPress={() => manejarOAuth('facebook')}
                  deshabilitado={cargando}
                />
              </View>

              <Pressable
                onPress={() => setMostrarCanjeManual((prev) => !prev)}
                accessibilityRole="button"
                style={[styles.enlaceBtn, { marginTop: spacing.md }]}
              >
                <Text style={[typography.detalle, { color: colors.primario }]}>
                  {mostrarCanjeManual
                    ? 'Ocultar ingreso manual de código OAuth'
                    : '¿El navegador te dio un código OAuth? Pégalo aquí'}
                </Text>
              </Pressable>

              {mostrarCanjeManual ? (
                <View style={{ marginTop: spacing.xs }}>
                  <CampoTexto
                    etiqueta="Código OAuth temporal"
                    valor={codigoOAuth}
                    onChangeText={setCodigoOAuth}
                    placeholder="Pega aquí el código recibido"
                    autoCapitalize="none"
                  />
                  <Boton
                    titulo="Canjear código por sesión"
                    variante="suave"
                    onPress={() => procesarCanjeOAuth(codigoOAuth)}
                    cargando={cargando}
                    style={{ marginTop: spacing.sm }}
                  />
                </View>
              ) : null}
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
  cabeceraMarca: { alignItems: 'center' },
  logoCirculo: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center'
  },
  enlacesFila: { alignItems: 'center' },
  enlaceBtn: { minHeight: 44, justifyContent: 'center', alignItems: 'center' }
});

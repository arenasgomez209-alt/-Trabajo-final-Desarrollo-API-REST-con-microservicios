import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTemaMarea } from '../components/theme';
import { AuthProvider, useAuth } from '../src/context/AuthContext';

function NavegadorRaiz() {
  const { estaAutenticado, cargandoInicial } = useAuth();
  const tema = useTemaMarea();
  const { colors, spacing, typography } = tema;

  if (cargandoInicial) {
    return (
      <View style={[styles.cargador, { backgroundColor: colors.fondo, padding: spacing.lg }]}>
        <ActivityIndicator size="large" color={colors.primario} />
        <Text
          style={[
            typography.subtitulo,
            { color: colors.textoSuave, marginTop: spacing.md, textAlign: 'center' }
          ]}
        >
          Verificando tu sesión guardada...
        </Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style={tema.esOscuro ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, title: 'Almacenamiento de Personas' }}>
        <Stack.Protected guard={estaAutenticado}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={!estaAutenticado}>
          <Stack.Screen name="login" />
          <Stack.Screen name="registro" />
          <Stack.Screen name="verificar" />
          <Stack.Screen name="auth" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavegadorRaiz />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  cargador: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  }
});

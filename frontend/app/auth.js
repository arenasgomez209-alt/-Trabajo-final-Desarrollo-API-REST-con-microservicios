import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * Puente para enlaces profundos de retorno OAuth (ej. mareaapp://auth?codigo=XXXX).
 */
export default function OAuthCallbackBridge() {
  const params = useLocalSearchParams();
  return (
    <Redirect
      href={{
        pathname: '/login',
        params: params?.codigo ? { codigo: String(params.codigo) } : {}
      }}
    />
  );
}

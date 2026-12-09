import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'marea_jwt_token';

/**
 * Guarda únicamente el JWT en almacenamiento cifrado (expo-secure-store en móvil).
 */
export async function guardarTokenSeguro(token) {
  if (!token) {
    await eliminarTokenSeguro();
    return;
  }
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

/**
 * Lee el JWT guardado para restaurar sesión al abrir la aplicación.
 */
export async function obtenerTokenSeguro() {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(TOKEN_KEY);
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
}

/**
 * Elimina el JWT del dispositivo al cerrar sesión o expirar el token.
 */
export async function eliminarTokenSeguro() {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

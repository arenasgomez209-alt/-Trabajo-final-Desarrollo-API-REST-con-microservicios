import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { obtenerPerfilCuenta } from '../services/authService';
import {
  establecerTokenHttp,
  registrarManejadorNoAutorizado
} from '../services/httpClient';
import {
  eliminarTokenSeguro,
  guardarTokenSeguro,
  obtenerTokenSeguro
} from '../utils/almacenamiento';
import { limpiarCachesSesion } from '../utils/cacheLocal';
import { despertarServiciosSilencioso } from '../services/wakeUpService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [usuario, setUsuario] = useState(null);
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [avisoSesion, setAvisoSesion] = useState('');

  const cerrarSesion = useCallback(async (mensajeAviso = '') => {
    establecerTokenHttp(null);
    await Promise.all([eliminarTokenSeguro(), limpiarCachesSesion()]);
    setToken(null);
    setUsuario(null);
    setAvisoSesion(mensajeAviso);
  }, []);

  useEffect(() => {
    registrarManejadorNoAutorizado((mensaje) => {
      cerrarSesion(mensaje);
    });
    return () => registrarManejadorNoAutorizado(null);
  }, [cerrarSesion]);

  useEffect(() => {
    despertarServiciosSilencioso();
  }, []);

  useEffect(() => {
    let activo = true;
    (async () => {
      try {
        const jwt = await obtenerTokenSeguro();
        if (!jwt) return;

        establecerTokenHttp(jwt);
        const perfil = await obtenerPerfilCuenta(jwt);
        if (activo) {
          setToken(jwt);
          setUsuario(perfil);
        }
      } catch (err) {
        if (!activo) return;
        establecerTokenHttp(null);
        await eliminarTokenSeguro();
        setToken(null);
        setUsuario(null);
        if (err?.status === 401) {
          setAvisoSesion('Tu sesión venció. Inicia sesión nuevamente.');
        }
      } finally {
        if (activo) setCargandoInicial(false);
      }
    })();

    return () => {
      activo = false;
    };
  }, []);

  const iniciarSesionConToken = useCallback(async (nuevoToken, datosUsuario = null) => {
    establecerTokenHttp(nuevoToken);
    await guardarTokenSeguro(nuevoToken);
    setToken(nuevoToken);
    setAvisoSesion('');
    if (datosUsuario) {
      setUsuario(datosUsuario);
      return;
    }
    try {
      const perfil = await obtenerPerfilCuenta(nuevoToken);
      setUsuario(perfil);
    } catch {
      // Si falla solo el refresco puntual del perfil, el usuario queda autenticado igualmente
    }
  }, []);

  const refrescarPerfil = useCallback(async () => {
    const perfil = await obtenerPerfilCuenta();
    setUsuario(perfil);
    return perfil;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        estaAutenticado: Boolean(token),
        usuario,
        cargandoInicial,
        avisoSesion,
        limpiarAvisoSesion: () => setAvisoSesion(''),
        iniciarSesionConToken,
        cerrarSesion,
        refrescarPerfil
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return ctx;
}

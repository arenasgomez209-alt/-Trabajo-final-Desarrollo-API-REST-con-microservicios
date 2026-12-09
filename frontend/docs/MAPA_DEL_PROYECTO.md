# Mapa del Proyecto — `personal-marea-app` (`frontend/`)

Guía rápida de dónde está cada archivo, para qué sirve y cómo abrirlo.

## 1. Raíz y configuración (`frontend/`)

| Archivo | Qué hace | Cómo verlo / abrirlo |
|---|---|---|
| `package.json` | Dependencias Expo SDK 58 y scripts (`start`, `android`, `ios`, `web`, `lint`) | Editor de código en `frontend/package.json` |
| `app.json` | Nombre `"Almacenamiento de Personas"`, `scheme: "mareaapp"`, `userInterfaceStyle: "automatic"` | Editor de código en `frontend/app.json` |
| `.env.example` | Plantilla de las 3 URLs de Render y esquema OAuth | Editor de código en `frontend/.env.example` |
| `.env` | Variables activas locales (excluido de Git) | Editor de código en `frontend/.env` |
| `.gitignore` | Excluye `.env`, `node_modules/`, `.expo/` y llaves | Editor de código en `frontend/.gitignore` |
| `eslint.config.js` | Reglas ESLint de Expo | Editor de código en `frontend/eslint.config.js` |
| `README.md` | Manual completo de instalación, ejecución y OAuth | Vista previa Markdown o GitHub |

## 2. Rutas de navegación (`frontend/app/`)

| Archivo | Qué hace |
|---|---|
| `app/_layout.js` | Envuelve la app con `AuthProvider`, `SafeAreaProvider` y protege rutas con `Stack.Protected` |
| `app/login.js` | Ruta pública `/login` (Bienvenida, Login con correo, Google, Facebook) |
| `app/registro.js` | Ruta pública `/registro` (Registro con validación en vivo) |
| `app/verificar.js` | Ruta pública `/verificar` (Código de 6 dígitos + reenvío con espera) |
| `app/auth.js` | Puente para capturar el enlace profundo `mareaapp://auth?codigo=...` |
| `app/(tabs)/_layout.js` | Barra de 4 pestañas inferiores con colores de módulo Marea |
| `app/(tabs)/index.js` | Pestaña **Personas** |
| `app/(tabs)/redes.js` | Pestaña **Redes sociales y Perfiles** |
| `app/(tabs)/reportes.js` | Pestaña **Reportes PDF** |
| `app/(tabs)/perfil.js` | Pestaña **Mi Perfil** |

## 3. Tema Marea y componentes UI (`frontend/components/`)

| Archivo | Qué hace |
|---|---|
| `components/theme.js` | Paleta "Marea" completa (modo claro y oscuro con `useColorScheme`), radios, espaciados y sombras |
| `components/ui/icons.jsx` | Íconos `Ionicons` tematizados por módulo |
| `components/ui/Boton.jsx` | Botón accesible (>= 48 px) con variantes `primario`, `suave`, `reportes`, `peligro`, `google`, `facebook` |
| `components/ui/CampoTexto.jsx` | Campo de entrada con soporte contraseña (mostrar/ocultar) y error por campo |
| `components/ui/SelectorFecha.jsx` | Selector de fecha `AAAA-MM-DD` (impide fechas futuras) |
| `components/ui/SelectorLista.jsx` | Selector desplegable estilizado Marea |
| `components/ui/TarjetaMarea.jsx` | Tarjeta base con franja lateral de `4 px` según el módulo |
| `components/ui/BannerEstado.jsx` | Avisos de éxito, error, info o arranque en frío de Render |
| `components/ui/EstadoVista.jsx` | Pantallas de estado: cargando, vacío (con acción) y error (con reintentar) |
| `components/ui/EncabezadoModulo.jsx` | Cabecera uniforme de módulo con ícono y contador |
| `components/ui/ModalFormulario.jsx` | Modal de formulario a pantalla completa con pie fijo |
| `components/ui/ModalConfirmacion.jsx` | Diálogo de confirmación antes de eliminar registros o cerrar sesión |

## 4. Lógica, servicios y módulos (`frontend/src/`)

| Archivo | Qué hace |
|---|---|
| `src/utils/almacenamiento.js` | Guarda y lee el JWT cifrado en `expo-secure-store` (con respaldo en web) |
| `src/utils/validaciones.js` | Validación en cliente de correo, contraseña fuerte, fecha no futura, teléfono y URL |
| `src/services/httpClient.js` | 3 instancias `axios` (`authApi`, `gestionApi`, `reportesApi`), timeout 75 s, traducción `{ error, detalles }` y manejo global de `401` |
| `src/services/authService.js` | Llamadas a `/api/auth/*` |
| `src/services/gestionService.js` | Llamadas a `/api/usuarios`, `/api/telefonos`, `/api/redes-sociales` y `/api/perfiles-sociales` |
| `src/services/reportesService.js` | Descarga con progreso de `reporte_personas_AAAA-MM-DD.pdf` y hoja nativa para compartir |
| `src/context/AuthContext.jsx` | Estado global de sesión persistente y cierre automático si expira el JWT (`401`) |
| `src/modules/auth/LoginModule.jsx` | Pantalla de Login + Google/Facebook OAuth + captura de código |
| `src/modules/auth/RegistroModule.jsx` | Pantalla de Registro con validación en vivo de contraseña |
| `src/modules/auth/VerificarModule.jsx` | Pantalla de Verificación de 6 dígitos y temporizador de reenvío |
| `src/modules/personas/PersonasModule.jsx` | Lista de personas, buscador, pull-to-refresh, crear/editar/eliminar |
| `src/modules/personas/PersonaDetalleModal.jsx` | Detalle de persona con CRUD de Teléfonos y Perfiles sociales |
| `src/modules/redes/RedesYPerfilesModule.jsx` | CRUD de catálogo de redes sociales y perfiles (incluyendo manejo claro de `409`) |
| `src/modules/reportes/ReportesModule.jsx` | Descarga del PDF con barra de progreso |
| `src/modules/perfil/PerfilModule.jsx` | Datos de la cuenta autenticada, proveedores y cerrar sesión |

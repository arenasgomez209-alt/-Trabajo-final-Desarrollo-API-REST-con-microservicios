# Almacenamiento de Personas — React Native (Expo)

Aplicación móvil y web en **React Native + Expo Router** con diseño **"Marea"** (soporte automático de modo claro y oscuro) conectada a los 3 microservicios desplegados de **Gestión de Personal**:

- **Autenticación:** `srv-autenticacion` (`https://srv-autenticacion-f5zz.onrender.com`)
- **Gestión de Personal:** `srv-gestion` (`https://srv-gestion-ckkr.onrender.com`)
- **Reportes PDF:** `srv-reportes` (`https://srv-reportes-lxci.onrender.com`)

---

## Capturas sugeridas para tu portafolio / evidencias

1. **Login y Registro** en modo claro y modo oscuro (paleta Marea con Google y Facebook).
2. **Verificación de correo** (código de 6 dígitos y temporizador de reenvío).
3. **Lista de Personas** con franja lateral azul petróleo, buscador y edad calculada por el servidor.
4. **Detalle de Persona** mostrando sus **Teléfonos** (franja verde menta) y **Perfiles Sociales** (franja violeta).
5. **Redes y Perfiles** (mostrando el manejo del error `409` si intentas borrar una red en uso).
6. **Reportes PDF** con botón ámbar, barra de progreso y descarga del archivo `reporte_personas_AAAA-MM-DD.pdf`.
7. **Perfil de cuenta** mostrando correo verificado y proveedores vinculados.

---

## Requisitos e instalación

1. Tener instalado **Node.js 20+** y **npm**.
2. Entra a la carpeta del proyecto e instala dependencias:

```bash
cd frontend
npm install
```

3. Crea tu archivo `.env` copiando `.env.example` (nunca subas `.env` a Git):

```bash
cp .env.example .env
```

En PowerShell (Windows):

```powershell
Copy-Item .env.example .env
```

---

## Variables de entorno (`.env`)

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `EXPO_PUBLIC_AUTH_URL` | URL base del microservicio de autenticación | `https://srv-autenticacion-f5zz.onrender.com` |
| `EXPO_PUBLIC_GESTION_URL` | URL base del microservicio de gestión | `https://srv-gestion-ckkr.onrender.com` |
| `EXPO_PUBLIC_REPORTES_URL` | URL base del microservicio de reportes PDF | `https://srv-reportes-lxci.onrender.com` |
| `EXPO_PUBLIC_APP_SCHEME` | Esquema de enlace profundo definido en `app.json` | `mareaapp` |

*(No incluyas secretos, `JWT_SECRET` ni claves de Google/Facebook en la app móvil; todo el flujo OAuth lo maneja el backend).*

---

## Cómo ejecutar la app

### En teléfono físico (Expo Go)
1. Instala **Expo Go** en tu Android o iPhone y conéctate al mismo Wi-Fi de tu PC.
2. Ejecuta:
   ```bash
   npm start
   ```
3. Escanea el QR que sale en la terminal con **Expo Go** (Android) o la cámara (iPhone).

### En emulador Android o iOS
* **Android Studio:** abre tu emulador Android y ejecuta:
  ```bash
  npm run android
  ```
* **Simulador iOS (solo Mac):**
  ```bash
  npm run ios
  ```

### En navegador Web (PC)
```bash
npm run web
```

*(Nota sobre Render gratuito: tras 15 minutos sin uso, los servidores tardan entre 45 y 60 segundos en despertar. La app usa timeouts de 75 s y muestra un aviso amigable mientras responden).*

---

## Configuración de enlaces profundos y OAuth (`APP_REDIRECT_URL`)

El esquema de la app configurado en `app.json` es **`mareaapp`** (`mareaapp://auth`).

### Diferencia entre Expo Go y Development Build
- **Con Development Build o APK compilado (`npx expo run:android` / EAS Build):**
  Tu celular ya reconoce el esquema `mareaapp://auth`. En Render debes configurar:
  `APP_REDIRECT_URL=mareaapp://auth`
- **Con Expo Go:**
  Expo Go no registra esquemas personalizados como `mareaapp://`, sino enlaces propios tipo `exp://TU_IP:8081/--/auth` (que cambian si cambia tu IP local). Por eso:
  1. Si quieres regreso automático en Expo Go, pon en `APP_REDIRECT_URL` la URL `exp://.../--/auth` que muestra Metro al iniciar.
  2. Si dejas `APP_REDIRECT_URL=https://srv-autenticacion-f5zz.onrender.com/api/auth/oauth/resultado`, la pantalla de Login de esta app incluye la opción **"¿El navegador te dio un código OAuth? Pégalo aquí"** para copiar el `codigo` y canjearlo por el JWT al instante sin perder la compatibilidad con Postman ni con pruebas web.

---

## Comparación frente a `storeApp`

- **Se replicó:** estructura `app/` + `components/` + `src/modules/`, `expo-router` con `Stack.Protected` y barra de pestañas centrada, `AuthContext`, cliente `axios`, modales de pantalla completa (`ModalFormulario`), campos reutilizables, buscadores en vivo y `pull-to-refresh`.
- **Se adaptó:** un cliente `axios` por cada uno de los 3 microservicios, almacenamiento cifrado del JWT con `expo-secure-store`, paleta **"Marea"** con soporte automático claro/oscuro (`useColorScheme`) y franjas laterales de `4 px`, selector de fecha sin fechas futuras, confirmación antes de eliminar, manejo de arranque en frío (75 s), OAuth 2.0 y descarga de PDF con progreso.
- **No aplicó de `storeApp`:** catálogo de platos/países, credenciales demo quemadas en pantalla, `.env` sin ignorar en `.gitignore`, token en `AsyncStorage` plano y librerías sin uso.

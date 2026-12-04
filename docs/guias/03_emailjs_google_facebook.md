# Guía 03: Configurar EmailJS, Google OAuth 2.0 y Facebook OAuth 2.0

## 1. Qué vas a hacer y para qué sirve
Vas a crear las credenciales gratuitas de **EmailJS** (para enviar el código/enlace real de verificación de correo), **Google Cloud Console** (para iniciar sesión con Google) y **Meta for Developers** (para iniciar sesión con Facebook), usando tu dirección pública de Render (`https://srv-autenticacion-f5zz.onrender.com`).

> **Regla de seguridad:** tus claves secretas van **únicamente** en `.worktrees\srv-autenticacion\.env` (en tu PC) y en **Environment Variables** de Render. Nunca las escribas en código ni las pegues en el chat.

---

## Parte A. EmailJS (envío de correo real desde el backend)

### 2A. Dónde entro
- https://www.emailjs.com → **Sign Up Free** (o **Sign In**).

### 3A. Los pasos, uno por uno
1. **Conectar tu servicio de correo:**
   - En el menú izquierdo entra a **Email Services** → **Add New Service**.
   - Elige **Gmail** (o tu proveedor), pulsa **Connect Account**, autoriza tu cuenta de correo y pulsa **Create Service**.
   - Copia el **Service ID** (ej. `service_xxxxxxx`).
2. **Crear la plantilla de verificación:**
   - En el menú izquierdo entra a **Email Templates** → **Create New Template**.
   - En el campo **To Email** (arriba a la derecha de la plantilla), escribe exactamente:
     ```text
     {{to_email}}
     ```
     *(¡Muy importante! Si dejas tu correo fijo en "To Email", no llegará a otros destinatarios).*
   - En **Subject** (asunto), pon por ejemplo: `Verifica tu cuenta - {{app_name}}`.
   - En el cuerpo del mensaje (**Content**), escribe algo como:
     ```text
     Hola {{to_name}},

     Tu código de verificación es: {{verification_code}}
     (Vence en {{expiration_minutes}} minutos).

     También puedes verificar haciendo clic en este enlace (vence en 24 horas):
     {{verification_link}}
     ```
   - Pulsa **Save** y copia el **Template ID** (ej. `template_xxxxxxx`).
3. **Obtener claves y activar peticiones desde servidor (NO navegador):**
   - En el menú izquierdo entra a **Account** (tu perfil abajo a la izquierda).
   - En la pestaña **General** copia tu **Public Key**.
   - En la pestaña **Security**:
     1. En **API Settings**, selecciona **`Server-side`** (o `Hybrid`; por defecto viene en *Client-side* y bloquea las peticiones desde Node.js con error `403`).
     2. Pulsa **Save Changes**.
     3. En la pestaña **General**, copia tu **Private Key**.
   - *(Cuota gratuita: 200 envíos/mes y 1 petición por segundo).*

### 4A. Variables para `srv-autenticacion`
- `EMAILJS_SERVICE_ID`
- `EMAILJS_TEMPLATE_ID`
- `EMAILJS_PUBLIC_KEY`
- `EMAILJS_PRIVATE_KEY`

---

## Parte B. Google Cloud Console (OAuth 2.0 con Google)

### 2B. Dónde entro
- https://console.cloud.google.com

### 3B. Los pasos, uno por uno
1. Arriba a la izquierda selecciona o crea un **Proyecto nuevo** (ej. `SENA-Microservicios`).
2. En el buscador superior escribe **Google Auth Platform** (o entra al menú **APIs y servicios → Pantalla de consentimiento de OAuth**):
   - Tipo de usuario / Público: **Externo**.
   - Nombre de la app: `Gestión de Personal SENA`.
   - Correo de asistencia y desarrollador: tu correo de Gmail.
   - En **Público (Audience) → Usuarios de prueba (Test users)**: pulsa **+ Add users** y agrega **tu propio correo de Google** (y cualquier otro correo con el que vayas a probar mientras la app esté en modo prueba).
3. Entra a **Clientes** (o **Credenciales → + Crear credenciales → ID de cliente de OAuth**):
   - Tipo de aplicación: **Aplicación web**.
   - Nombre: `srv-autenticacion-render`.
   - En **URI de redireccionamiento autorizados**, pulsa **+ Agregar URI** y pega exactamente:
     ```text
     https://srv-autenticacion-f5zz.onrender.com/api/auth/google/callback
     ```
     *(Si también quieres probar en local con un túnel HTTPS como ngrok/cloudflared, agrega la URL HTTPS del túnel + `/api/auth/google/callback` o usa directamente Render).*
   - Pulsa **Crear**.
4. Copia el **ID de cliente** y el **Secreto del cliente**.

### 4B. Variables para `srv-autenticacion`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_CALLBACK_URL=https://srv-autenticacion-f5zz.onrender.com/api/auth/google/callback`

---

## Parte C. Meta for Developers (OAuth 2.0 con Facebook)

### 2C. Dónde entro
- https://developers.facebook.com → **Mis apps**.

### 3C. Los pasos, uno por uno
1. Pulsa **Crear app**.
2. Elige **Autenticar y solicitar datos de los usuarios con el inicio de sesión con Facebook** (o caso de uso *Authenticate and request data...* / tipo *Consumidor*).
3. Pon un nombre (ej. `GestionPersonalSENA`) y tu correo de contacto.
4. Dentro del panel de tu app, en el menú izquierdo entra a **Casos de uso → Autenticación y creación de cuentas → Personalizar** (o **Inicio de sesión con Facebook → Configuración**):
   - Asegúrate de agregar/activar los permisos: **`email`** y **`public_profile`**.
   - En **URI de redireccionamiento de OAuth válidos**, pega exactamente:
     ```text
     https://srv-autenticacion-f5zz.onrender.com/api/auth/facebook/callback
     ```
   - Pulsa **Guardar cambios**.
5. En el menú izquierdo entra a **Configuración de la app → Básica**:
   - Copia el **Identificador de la app** (`App ID`).
   - Pulsa **Mostrar** en **Clave secreta de la app** (`App Secret`) y cópiala.
6. En **Roles de la app → Roles** confirma que tu cuenta de Facebook aparezca como Administrador/Desarrollador (en modo desarrollo solo entran cuentas con rol en la app).

### 4C. Variables para `srv-autenticacion`
- `FACEBOOK_APP_ID`
- `FACEBOOK_APP_SECRET`
- `FACEBOOK_CALLBACK_URL=https://srv-autenticacion-f5zz.onrender.com/api/auth/facebook/callback`
- `BASE_URL=https://srv-autenticacion-f5zz.onrender.com`
- `APP_REDIRECT_URL=https://srv-autenticacion-f5zz.onrender.com/api/auth/oauth/resultado`

---

## 5. Cómo compruebo que quedó bien
1. Carga todas las variables anteriores en **Render** (`sena-srv-autenticacion` → **Environment**) y en `.worktrees\srv-autenticacion\.env`.
2. Cuando subamos los endpoints de `srv-autenticacion` en la Etapa 3:
   - Probaremos `POST /api/auth/registro` con un correo real distinto al tuyo para verificar que llegue el correo desde EmailJS.
   - Abriremos `https://srv-autenticacion-f5zz.onrender.com/api/auth/google` y `/api/auth/facebook` en el navegador para confirmar que redirigen, regresan con el código de un solo uso y lo cambiamos por el JWT.

---

## 6. Errores comunes y cómo solucionarlos

| Error / Síntoma | Causa probable | Solución |
|---|---|---|
| EmailJS devuelve `403 API calls are disabled for non-browser applications` | No activaste la casilla en EmailJS | Entra a EmailJS → **Account → Security** y activa **Allow EmailJS API for non-browser applications**. |
| El correo siempre llega a tu propio Gmail y no al usuario que se registra | El campo **To Email** de la plantilla tiene tu correo escrito fijo | Cámbialo por `{{to_email}}` y guarda la plantilla. |
| Google muestra `Error 400: redirect_uri_mismatch` | La URL en Google Cloud no coincide letra por letra con `GOOGLE_CALLBACK_URL` | Verifica que sea exactamente `https://srv-autenticacion-f5zz.onrender.com/api/auth/google/callback` (sin barra final extra). |
| Google muestra `Access blocked: app has not completed verification` | Tu correo no está en Test Users | En Google Cloud → **Público / Audience → Test users** agrega el correo con el que intentas entrar. |
| Facebook no entrega correo electrónico | La cuenta de Facebook se registró solo por teléfono o no tiene email confirmado | Nuestra API detecta si falta correo y responde un error controlado; prueba con una cuenta de Facebook que tenga correo verificado y rol en la app. |

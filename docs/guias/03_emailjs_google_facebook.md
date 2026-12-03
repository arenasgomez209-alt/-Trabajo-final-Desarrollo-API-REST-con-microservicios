# Guía 03: Configurar EmailJS, Google OAuth 2.0 y Facebook OAuth 2.0

Tu servicio de autenticación ya tiene dirección pública HTTPS:
`https://srv-autenticacion-f5zz.onrender.com`

---

## PARTE A: EmailJS (envío real de correos de verificación)

### 1. Qué voy a hacer y para qué sirve
Crearás una cuenta gratuita en **EmailJS**, conectarás tu Gmail (u otro correo), crearás la plantilla de verificación y activarás el permiso para enviar correos desde nuestro backend (`@emailjs/nodejs`). *(Cuota gratuita: 200 correos/mes, máx. 1 petición por segundo).*

### 2. Dónde entro
https://www.emailjs.com

### 3. Los pasos, uno por uno
1. Entra a https://www.emailjs.com y pulsa **Sign Up Free** para crear tu cuenta.
2. En el menú izquierdo entra a **Email Services** → **Add New Service**:
   - Elige **Gmail** (recomendado), pulsa **Connect Account**, inicia sesión y acepta los permisos para enviar correo.
   - Copia el **Service ID** (ej. `service_xxxxxxx`).
3. En el menú izquierdo entra a **Email Templates** → **Create New Template**:
   - En el campo **To Email** (arriba a la derecha) escribe exactamente: `{{to_email}}` *(esto es obligatorio para que llegue a cualquier destinatario real, no solo a tu propio correo)*.
   - En **Subject** escribe: `Verifica tu cuenta - Código de confirmación`
   - En el cuerpo del correo pega algo como:
     ```text
     Hola {{to_name}},

     Tu código de verificación es: {{codigo}}
     (Válido por 15 minutos, máximo 5 intentos).

     También puedes verificar haciendo clic en este enlace (válido por 24 horas):
     {{enlace}}
     ```
   - Pulsa **Save** y copia el **Template ID** (ej. `template_xxxxxxx`).
4. En el menú izquierdo entra a **Account** → pestaña **General** / **API Keys**:
   - Copia tu **Public Key** y tu **Private Key**.
5. **Paso crítico:** en **Account** → pestaña **Security**, marca la casilla **"Allow EmailJS API for non-browser applications"** (viene desactivada por defecto; sin esto el backend fallará con 403). Pulsa **Save**.

### 4. Qué dato debes guardar y en qué variable va
En `.worktrees/srv-autenticacion/.env` y en Render (`sena-srv-autenticacion` → **Environment**):
- `EMAILJS_SERVICE_ID`
- `EMAILJS_TEMPLATE_ID`
- `EMAILJS_PUBLIC_KEY`
- `EMAILJS_PRIVATE_KEY`

---

## PARTE B: Google OAuth 2.0 (Google Cloud Console)

### 1. Qué voy a hacer y para qué sirve
Crearás credenciales OAuth 2.0 en Google para que los usuarios inicien sesión con su cuenta de Google y regresen a tu microservicio.

### 2. Dónde entro
https://console.cloud.google.com

### 3. Los pasos, uno por uno
1. Entra a https://console.cloud.google.com y crea un proyecto nuevo (por ejemplo `trabajo-final-sena`).
2. En el menú izquierdo ve a **APIs y servicios → Pantalla de consentimiento de OAuth** (o *Google Auth Platform*):
   - Tipo de usuario: **External** (Externo) → **Create**.
   - Llena **App name** (ej. `Gestion Personal SENA`), **User support email** (tu correo) y **Developer contact email** (tu correo).
   - En **Scopes** (Permisos) deja o agrega: `openid`, `email`, `profile`.
   - En **Test users** (Usuarios de prueba), **agrega tu correo de Gmail** (y cualquier otro correo que vayas a usar para probar o que use el instructor si es en modo prueba). Guarda.
3. Ve a **APIs y servicios → Credenciales** → **+ Crear credenciales → ID de cliente de OAuth**:
   - Tipo de aplicación: **Aplicación web**.
   - Nombre: `srv-autenticacion`.
   - En **URIs de redireccionamiento autorizados** agrega:
     `https://srv-autenticacion-f5zz.onrender.com/api/auth/google/callback`
     *(Opcional para pruebas locales: `http://localhost:3001/api/auth/google/callback`)*
4. Pulsa **Crear** y copia el **ID de cliente** y el **Secreto del cliente**.

### 4. Qué dato debes guardar y en qué variable va
En `.worktrees/srv-autenticacion/.env` y en Render (`srv-autenticacion`):
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_CALLBACK_URL=https://srv-autenticacion-f5zz.onrender.com/api/auth/google/callback`

---

## PARTE C: Facebook OAuth 2.0 (Meta for Developers)

### 1. Qué voy a hacer y para qué sirve
Crearás una aplicación en Meta for Developers para permitir el inicio de sesión con Facebook usando `email` y `public_profile`.

### 2. Dónde entro
https://developers.facebook.com

### 3. Los pasos, uno por uno
1. Entra a https://developers.facebook.com e inicia sesión con tu cuenta de Facebook.
2. Ve a **Mis aplicaciones → Crear aplicación**:
   - Elige el caso de uso: **Autenticar y solicitar datos de usuarios con Inicio de sesión con Facebook** (o *Consumidor* / *Otro*).
   - Ponle nombre (ej. `Gestion Personal SENA`) y crea la app.
3. En el menú izquierdo entra a **Inicio de sesión con Facebook → Configuración** (o **Personalizar → Inicio de sesión con Facebook**):
   - Activa el permiso **`email`** y **`public_profile`**.
   - En **URI de redireccionamiento de OAuth válidos** pega exactamente:
     `https://srv-autenticacion-f5zz.onrender.com/api/auth/facebook/callback`
   - Pulsa **Guardar cambios**.
4. Ve a **Configuración de la aplicación → Básica**:
   - Copia el **Identificador de la aplicación** (*App ID*) y pulsa **Mostrar** para copiar la **Clave secreta de la aplicación** (*App Secret*).
5. En **Roles de la aplicación → Roles**: mientras la app esté en modo Desarrollo, solo pueden iniciar sesión cuentas con rol en la app (tu cuenta ya es Administradora; puedes agregar cuentas de prueba aquí si necesitas otra).

### 4. Qué dato debes guardar y en qué variable va
En `.worktrees/srv-autenticacion/.env` y en Render (`srv-autenticacion`):
- `FACEBOOK_APP_ID`
- `FACEBOOK_APP_SECRET`
- `FACEBOOK_CALLBACK_URL=https://srv-autenticacion-f5zz.onrender.com/api/auth/facebook/callback`

*(Y en Render también asegúrate de tener `BASE_URL=https://srv-autenticacion-f5zz.onrender.com` y `APP_REDIRECT_URL=https://srv-autenticacion-f5zz.onrender.com/api/auth/oauth/resultado` para la entrega).*

---

## 5. Cómo compruebo que quedó bien
- **EmailJS:** al registrar una cuenta con `POST /api/auth/registro`, llega el correo real a la bandeja de entrada (o spam) con código y enlace.
- **Google y Facebook:** al abrir en el navegador `/api/auth/google` y `/api/auth/facebook`, te lleva al login del proveedor y regresa a `/api/auth/oauth/resultado?codigo=...` mostrando el código temporal en pantalla.

## 6. Errores comunes y solución
- *EmailJS responde 403 `API calls are disabled for non-browser applications`*: olvidaste activar la casilla en **Account → Security**.
- *EmailJS no envía a otros correos*: en la plantilla pusiste un correo fijo en **To Email** en vez de `{{to_email}}`.
- *Google error `redirect_uri_mismatch`*: la URL en Google Cloud Console debe ser idéntica carácter por carácter a `GOOGLE_CALLBACK_URL` (sin `/` extra al final).
- *Google error `Access blocked: app has not completed verification`*: agrega tu correo en **Test users** en la pantalla de consentimiento.
- *Facebook no entrega correo*: algunas cuentas registradas solo con teléfono en Facebook no tienen email público; nuestro backend lo detecta y responde un error `400` claro.

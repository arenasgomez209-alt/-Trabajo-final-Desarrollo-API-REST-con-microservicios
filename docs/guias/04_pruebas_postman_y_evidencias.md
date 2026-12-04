# Guía 04: Probar todo en Postman, generar el PDF de ejemplo y tomar evidencias

## 1. Qué vas a hacer y para qué sirve
Vas a probar todo el sistema desplegado en **Render** usando **Postman**, comprobar que el correo de EmailJS, Google y Facebook entregan un JWT válido, descargar el reporte real en PDF como `docs/reporte_ejemplo.pdf` y guardar las capturas de pantalla requeridas en `docs/evidencias/` (sin mostrar claves ni contraseñas).

---

## 2. Dónde entro
- **Postman** (app de escritorio o web): https://web.postman.com
- **Tu navegador** (para probar Google y Facebook OAuth):
  - Google: `https://srv-autenticacion-f5zz.onrender.com/api/auth/google`
  - Facebook: `https://srv-autenticacion-f5zz.onrender.com/api/auth/facebook`
- **Carpetas locales de `main`**:
  - `postman\Microservicios_Personal_SENA.postman_collection.json`
  - `docs\evidencias\`
  - `docs\reporte_ejemplo.pdf`

---

## 3. Los pasos, uno por uno

### Parte A. Importar y configurar Postman
1. Abre **Postman** y pulsa **Import** (arriba a la izquierda).
2. Selecciona el archivo `postman\Microservicios_Personal_SENA.postman_collection.json` (de la rama `main`).
3. Haz clic en el nombre de la colección → pestaña **Variables**.
4. Verifica que ya apuntan a tus URLs de Render:
   - `auth_url`: `https://srv-autenticacion-f5zz.onrender.com`
   - `gestion_url`: `https://srv-gestion-ckkr.onrender.com`
   - `reportes_url`: `https://srv-reportes-lxci.onrender.com`
5. Cambia **`test_email`** por un **correo real tuyo distinto al de Gmail con el que conectaste EmailJS** (por ejemplo un Hotmail/Outlook o segundo Gmail) para comprobar que EmailJS entrega a cualquier destinatario. Pulsa **Save** (`Ctrl + S`).

### Parte B. Probar los flujos completos en el despliegue
1. **Despertar servicios:** ejecuta las 3 peticiones de la carpeta `0. Estado de Servicios (Health)` (la primera vez pueden tardar ~50 s si Render estaba dormido).
2. **Registro y verificación EmailJS:**
   - Ejecuta `Registro exitoso (201 + EmailJS)`.
   - Revisa la bandeja (o Spam) del correo que pusiste en `test_email`. Copia el código de 6 dígitos.
   - *(Prueba de error 403)*: ejecuta `Error: Login cuenta sin verificar (403)`.
   - En Postman Variables pega el código recibido en `test_codigo`, guarda (`Ctrl + S`) y ejecuta `Verificar correo con código (200)`.
   - Ejecuta `Login exitoso (200 - guarda jwt_token)`. Automáticamente Postman guardará el JWT en la variable `jwt_token`.
   - Ejecuta `Perfil de cuenta (200 con JWT)`.
3. **Google y Facebook OAuth 2.0:**
   - En el navegador abre `https://srv-autenticacion-f5zz.onrender.com/api/auth/google`, inicia sesión con tu Gmail de prueba y verás la pantalla JSON con `"codigo": "..."`.
   - Copia ese código, pégalo en la variable `oauth_codigo` de Postman, guarda y ejecuta `OAuth: Intercambiar código por JWT (200)`.
   - Repite abriendo `https://srv-autenticacion-f5zz.onrender.com/api/auth/facebook` en el navegador e intercambia su código en Postman.
4. **CRUD de Gestión y errores controlados:**
   - Ejecuta las peticiones de `2. Gestión de Personal` (`Personas`, `Teléfonos`, `Redes Sociales`, `Perfiles Sociales`) y verifica los códigos `200`, `201`, `400`, `401` y `409`.
5. **Descargar el PDF real del sistema desplegado:**
   - En la carpeta `3. Reportes PDF`, abre `Descargar Reporte PDF de Personas (200 application/pdf)`.
   - Al lado del botón azul **Send**, haz clic en la flechita del botón y elige **Send and Download**.
   - Guarda el archivo descargado exactamente en la rama `main` como:
     ```text
     docs\reporte_ejemplo.pdf
     ```
   - Ábrelo para verificar título, fecha/hora, correo solicitante, total de personas, teléfonos, perfiles, `"Sin registros"`, tildes/eñes y `"Página X de Y"`.

---

## 4. Lista exacta de capturas para `docs/evidencias/`

Guarda estas capturas (en `.png` o `.jpg`) dentro de **`docs\evidencias\`** en la rama `main`. **Antes de capturar, oculta o recorta cualquier contraseña, token completo o secreto (`JWT_SECRET`, `DATABASE_URL`, Client Secrets, Private Key):**

1. `01_render_despliegues.png`: Panel de Render mostrando los 3 servicios activos (**Live**) y su rama respectiva (`srv-autenticacion`, `srv-gestion`, `srv-reportes`).
2. `02_supabase_tablas.png`: Supabase **Table Editor** mostrando los esquemas `authentication` y `personal_management`.
3. `03_registro_y_correo_emailjs.png`: Respuesta `201` de `/api/auth/registro` y captura del correo recibido en la bandeja real (tapa el código si deseas o usa un usuario de prueba).
4. `04_oauth_google.png`: Respuesta de `/api/auth/oauth/resultado` tras iniciar sesión con Google (y el intercambio `200` en `/api/auth/oauth/token`).
5. `05_oauth_facebook.png`: Respuesta de `/api/auth/oauth/resultado` tras iniciar sesión con Facebook.
6. `06_crud_personas_telefonos.png`: Operación en Postman de `/api/usuarios` y `/api/telefonos`.
7. `07_crud_redes_perfiles.png`: Operación en Postman de `/api/redes-sociales` y `/api/perfiles-sociales`.
8. `08_errores_controlados.png`: Captura de errores `400`, `401`, `403` y `409` con el formato uniforme `{ "error": "...", "detalles": [] }`.
9. `09_reporte_pdf_descargado.png`: Vista del archivo `reporte_ejemplo.pdf` abierto mostrando los datos y la paginación.

---

## 5. Checklist final antes de enviar al instructor y antes de la revisión en clase

### Para enviar al instructor antes del viernes 4 de diciembre de 2026, 11:59 p. m.
1. Sube tus capturas (`docs/evidencias/`) y `docs/reporte_ejemplo.pdf` a la rama `main` en GitHub (`git add docs/ ; git commit -m "docs: agrega evidencias y reporte PDF de ejemplo" ; git push origin main`).
2. Envía al instructor **por un medio privado** (nunca en el repositorio):
   - Enlace del repositorio GitHub: `https://github.com/arenasgomez209-alt/-Trabajo-final-Desarrollo-API-REST-con-microservicios`
   - Las 3 URLs públicas:
     - `https://srv-autenticacion-f5zz.onrender.com`
     - `https://srv-gestion-ckkr.onrender.com`
     - `https://srv-reportes-lxci.onrender.com`
   - **Una cuenta de prueba ya verificada** (correo y contraseña de la cuenta que creaste y verificaste en el Paso B).

### Antes de la revisión en clase (con React Native)
1. Entra a Supabase y verifica que tu proyecto **no esté pausado** (si pasaron 7 días sin uso, pulsa *Restore project*).
2. Abre en el navegador las 3 URLs de Render para despertarlas antes de iniciar la sustentación.
3. En Render → `srv-autenticacion` → **Environment**, cambia `APP_REDIRECT_URL` al enlace profundo de la app móvil (ej. `miapp://auth`) y guarda para que OAuth vuelva directo a la app.

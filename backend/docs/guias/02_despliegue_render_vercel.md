# Guía 02: Probar la conexión local (`db:test`) y desplegar la versión mínima en Render o Vercel

## 1. Qué voy a hacer y para qué sirve
Primero probarás desde tu computador que los servicios `srv-gestion` y `srv-autenticacion` se conectan correctamente a Supabase (`npm run db:test`). Luego desplegarás la versión mínima (`GET /`) de las tres ramas (`srv-gestion`, `srv-autenticacion`, `srv-reportes`) en **Render** (recomendado) o **Vercel**, para obtener desde ya tus tres direcciones HTTPS públicas.

---

## 2. Dónde entro
- **En tu computador**: carpetas `.worktrees/srv-gestion/` y `.worktrees/srv-autenticacion/` dentro del proyecto.
- **Para desplegar en Render (recomendado)**: https://dashboard.render.com
- **Alternativa en Vercel**: https://vercel.com/dashboard

---

## 3. Los pasos, uno por uno

### Parte A. Probar la conexión a Supabase desde tu computador (`npm run db:test`)
1. Crea un archivo llamado **`.env`** dentro de `.worktrees/srv-gestion/` copiando el contenido de `.env.example` (puedes copiar y pegar el archivo y renombrarlo a `.env`).
2. En ese `.env` reemplaza `DATABASE_URL` con tu cadena del **Session pooler** de Supabase (puerto `5432`, con tu contraseña real y `?sslmode=require`) y cambia `JWT_SECRET` por una frase secreta larga.
3. Haz lo mismo creando un archivo **`.env`** dentro de `.worktrees/srv-autenticacion/` (puedes copiar el mismo `DATABASE_URL` y el **mismo** `JWT_SECRET`).
4. Abre una terminal en cada carpeta y ejecuta:
   - En `.worktrees/srv-gestion`:
     ```powershell
     npm run db:test
     ```
   - En `.worktrees/srv-autenticacion`:
     ```powershell
     npm run db:test
     ```
5. En ambos debe imprimir `✅ Conexión exitosa a PostgreSQL (Supabase)...` y listar las tablas del esquema correspondiente.

> **Importante:** los archivos `.env` están protegidos por `.gitignore` y **nunca** se suben a GitHub.

---

### Parte B. Desplegar los 3 servicios en Render (Recomendado)
Repite estos pasos **3 veces** (una por cada rama: `srv-gestion`, `srv-autenticacion` y `srv-reportes`):

1. Entra a https://dashboard.render.com e inicia sesión con tu cuenta de **GitHub**.
2. Pulsa el botón **+ New** → **Web Service**.
3. Conecta tu repositorio `-Trabajo-final-Desarrollo-API-REST-con-microservicios`.
4. Configura los campos así:
   - **Name**: `sena-srv-gestion` (luego `sena-srv-autenticacion` y `sena-srv-reportes`).
   - **Region**: la más cercana (ej. `Ohio` o `Oregon`).
   - **Branch**: elige **exactamente** la rama correspondiente (`srv-gestion`, luego `srv-autenticacion`, luego `srv-reportes`). **¡Nunca elijas `main`!**
   - **Runtime**: `Node`.
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`.
5. Baja a **Environment Variables** y pulsa **Add Environment Variable**:
   - Para **`srv-gestion`**:
     - `DATABASE_URL` = tu cadena **Session pooler** (puerto `5432`, `?sslmode=require`)
     - `JWT_SECRET` = la misma clave secreta compartida para los 3 servicios
     - `CORS_ORIGIN` = `*`
   - Para **`srv-autenticacion`**:
     - `DATABASE_URL` = tu cadena **Session pooler** (puerto `5432`, `?sslmode=require`)
     - `JWT_SECRET` = la **misma** clave secreta
     - `JWT_EXPIRES_IN` = `2h`
     - `CORS_ORIGIN` = `*`
     - *(En la Etapa 3 añadiremos `BASE_URL`, `APP_REDIRECT_URL`, Google, Facebook y EmailJS)*
   - Para **`srv-reportes`**:
     - `JWT_SECRET` = la **misma** clave secreta
     - `GESTION_SERVICE_URL` = la URL pública HTTPS de tu `srv-gestion` en Render (ej. `https://sena-srv-gestion.onrender.com`)
     - `GESTION_TIMEOUT_MS` = `75000`
     - `CORS_ORIGIN` = `*`
6. Pulsa **Create Web Service** y espera 1–3 minutos hasta que el estado diga **Live** (verde).
7. Copia las 3 URLs públicas HTTPS (no las de preview).

### Parte C. (Alternativa) Si decides desplegar alguno en Vercel
1. En https://vercel.com/dashboard pulsa **Add New → Project** e importa el repositorio.
2. En **Settings → Environments → Production → Branch Tracking**, cambia la rama de producción a `srv-gestion`, `srv-autenticacion` o `srv-reportes` según el proyecto.
3. En **Settings → Environment Variables** carga las mismas variables, pero si el servicio usa base de datos cambia `DATABASE_URL` al **Transaction pooler (puerto `6543`)** y agrega `DB_PREPARE=false`.
4. Entrega siempre el **Production Domain** (nunca un enlace de Preview, porque Vercel puede pedir login).

---

## 4. Qué dato debo guardar y en qué variable de entorno va

| Dato obtenido tras desplegar | Dónde se guarda |
|---|---|
| URL pública de `srv-gestion` (ej. `https://sena-srv-gestion.onrender.com`) | Variable `GESTION_SERVICE_URL` en `srv-reportes` (y en Postman) |
| URL pública de `srv-autenticacion` (ej. `https://sena-srv-autenticacion.onrender.com`) | Base para `BASE_URL`, `GOOGLE_CALLBACK_URL`, `FACEBOOK_CALLBACK_URL` y `APP_REDIRECT_URL` (Etapa 3) |
| URL pública de `srv-reportes` | Colección de Postman y entrega al instructor |

---

## 5. Cómo compruebo que quedó bien
1. Abre en tu navegador cada una de las 3 URLs públicas (con `/` al final):
   - `https://TU-SRV-GESTION.../` → debe responder JSON con `"ok": true, "servicio": "srv-gestion"`.
   - `https://TU-SRV-AUTENTICACION.../` → debe responder JSON con `"ok": true, "servicio": "srv-autenticacion"`.
   - `https://TU-SRV-REPORTES.../` → debe responder JSON con `"ok": true, "servicio": "srv-reportes"`.

---

## 6. Errores comunes y cómo solucionarlos

| Error / Síntoma | Causa probable | Solución |
|---|---|---|
| `npm run db:test` falla con `DATABASE_URL` faltante | No creaste el archivo `.env` en `.worktrees/srv-gestion/` o `.worktrees/srv-autenticacion/` | Copia `.env.example` a `.env` dentro de cada carpeta de servicio y coloca tu cadena del Pooler. |
| En Render falla el arranque por `Branch` | Se seleccionó `main` por defecto en lugar de la rama del servicio | En Render → **Settings → Build & Deploy → Branch**, cámbiala a `srv-gestion`, `srv-autenticacion` o `srv-reportes` y pulsa **Manual Deploy → Deploy latest commit**. |
| El servicio gratuito de Render tarda ~50 segundos en responder | Render suspende los servicios gratuitos tras 15 min sin tráfico | Es normal; espera un minuto al primer clic y recarga la página. |
| En Vercel pide iniciar sesión al abrir el link | Copiaste una URL de *Preview* en lugar de la de *Production* | Usa el dominio principal en **Settings → Domains** y configura **Branch Tracking** en Production. |

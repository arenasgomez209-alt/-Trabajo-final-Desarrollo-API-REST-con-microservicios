# Guía 01: Crear la base de datos en Supabase y ejecutar los scripts SQL

## 1. Qué voy a hacer y para qué sirve
Vas a crear un proyecto gratuito de **PostgreSQL** en **Supabase** y ejecutar dos scripts SQL que crean las tablas de los microservicios (`authentication` y `personal_management`). Supabase se usa **solo como base de datos** (no usaremos Supabase Auth ni su API automática).

---

## 2. Dónde entro
- Página principal de Supabase: https://supabase.com
- Panel de tu proyecto (cuando lo crees):
  - **SQL Editor**: menú izquierdo → ícono de consola (`SQL Editor`) → **New query**.
  - **Table Editor**: menú izquierdo → ícono de tabla (`Table Editor`).
  - **Configuración de API**: menú izquierdo → **Project Settings** (tuerca) → **Data API** (o **API**).
  - **Datos de conexión**: botón superior **Connect** (al lado del nombre del proyecto).

---

## 3. Los pasos, uno por uno

### Paso A. Crear cuenta y proyecto en Supabase
1. Entra a https://supabase.com y pulsa **Start your project** (puedes registrarte con tu cuenta de GitHub).
2. Pulsa **New project**.
3. Si es la primera vez, crea una **Organization** con el nombre que quieras (por ejemplo `SENA`) y el plan **Free**.
4. Llena los datos del proyecto:
   - **Name**: por ejemplo `trabajo-final-microservicios`.
   - **Database Password**: crea una contraseña fuerte y **guárdala en un lugar seguro** (un bloc de notas privado o gestor de contraseñas; **nunca** la subas a GitHub).
   - **Region**: elige la más cercana (por ejemplo `East US (North Virginia)`).
5. Pulsa **Create new project** y espera 1 a 2 minutos mientras termina de prepararse.
   > **Nota del plan gratuito:** permite hasta 2 proyectos activos, 500 MB de espacio y pausa el proyecto tras 7 días sin actividad (antes de la revisión en clase puedes reactivarlo con un clic desde el panel).

### Paso B. Ejecutar los dos scripts SQL
1. En el menú izquierdo entra a **SQL Editor** y pulsa **+ New query**.
2. Abre el archivo [01_authentication.sql](../../parametrization/01_authentication.sql) de la rama `main`, copia **todo** su contenido y pégalo en el editor.
3. Pulsa **Run** (o `Ctrl + Enter`). Debe salir `Success. No rows returned`.
4. Pulsa **+ New query** otra vez (para abrir una pestaña limpia).
5. Abre el archivo [02_personal_management.sql](../../parametrization/02_personal_management.sql) de la rama `main`, copia **todo** su contenido y pégalo en el editor.
6. Pulsa **Run**. Al final verás el resultado de los `setval` sin errores.

### Paso C. Verificar los esquemas y ocultar la Data API
1. En el menú izquierdo entra a **Table Editor**.
2. Arriba a la izquierda verás un selector que dice `schema public`. Cámbialo a:
   - `authentication`: debes ver 5 tablas (`cuenta`, `identidad_proveedor`, `codigo_verificacion`, `oauth_state`, `codigo_oauth`).
   - `personal_management`: debes ver 4 tablas (`usuario`, `telefono`, `red_social`, `perfil_social`), con 4 personas ficticias, 5 teléfonos, 4 redes sociales y 4 perfiles sociales.
3. Confirma que en `public` **no** creaste ninguna tabla.
4. Ve a **Project Settings** (tuerca) → **Data API** (o **API**) → busca **Exposed schemas**. Confirma que `authentication` y `personal_management` **NO** aparezcan allí (solo debe estar `public` o ninguno). Así nadie puede leer tus tablas desde la API pública de Supabase.

### Paso D. Obtener los datos de conexión por Pooler
1. En la parte superior del panel pulsa el botón **Connect**.
2. Cambia a la pestaña **Connection string** o **ORMs / Node.js**, y selecciona el método **Session pooler** o **Transaction pooler** (**NO** uses *Direct connection*, porque en el plan gratuito usa solo IPv6 y falla en muchos computadores y servidores como Render).
3. Copia estos datos de la pantalla **Connect**:
   - **Host**: algo como `aws-0-us-east-1.pooler.supabase.com`
   - **User**: `postgres.[ref-del-proyecto]` (ej. `postgres.abcdefghijklmnop`)
   - **Database**: `postgres`
   - **Password**: la contraseña que guardaste en el Paso A.
4. Qué modo y puerto usar según dónde corra el servicio:
   - **En tu PC (local) y en Render**: **Session pooler**, puerto **`5432`**.
   - **En Vercel**: **Transaction pooler**, puerto **`6543`**, y en el paquete `postgres` se pasa la opción `{ prepare: false }` (si alguna consulta en Vercel se queda colgada, se cambia al paquete `pg`).

---

## 4. Qué dato debo guardar y en qué variable de entorno va

| Dato copiado de Supabase | Variable de entorno | Dónde se guarda |
|---|---|---|
| Cadena completa del pooler (o armada manualmente) con SSL | `DATABASE_URL` | En `.env` local de `srv-autenticacion` y `srv-gestion`, y en el panel de Render/Vercel |
| Host del pooler | `DB_HOST` | Igual (alternativa desglosada si se usa) |
| Puerto (`5432` local/Render, `6543` Vercel) | `DB_PORT` | Igual |
| Usuario (`postgres.<ref>`) | `DB_USER` | Igual |
| Contraseña de la base de datos | `DB_PASSWORD` | Igual |
| Nombre de la base (`postgres`) | `DB_NAME` | Igual |

Formato de `DATABASE_URL` (ejemplo, reemplaza con tus datos reales):
```env
DATABASE_URL=postgresql://postgres.TU_REF_AQUI:TU_CONTRASENA@aws-0-us-east-1.pooler.supabase.com:5432/postgres?sslmode=require
```
> **Seguridad:** `.env` está en `.gitignore` y **NUNCA** se sube a GitHub. En producción (Render o Vercel) estos valores se escriben en el panel web de la plataforma.

---

## 5. Cómo compruebo que quedó bien
1. **Desde Supabase (SQL Editor)**: ejecuta en una nueva consulta:
   ```sql
   SELECT table_schema, table_name
   FROM information_schema.tables
   WHERE table_schema IN ('authentication', 'personal_management')
   ORDER BY table_schema, table_name;
   ```
   Deben salir exactamente 9 filas (5 de `authentication` y 4 de `personal_management`).
2. **Desde tu computador (cuando creemos los servicios en la siguiente etapa)**:
   Ejecutarás `npm run db:test` dentro de `srv-gestion` y `srv-autenticacion`. Ese script se conectará con SSL usando tu `.env` y ejecutará `SELECT 1 AS ok`, mostrando un mensaje de éxito.

---

## 6. Errores comunes y cómo solucionarlos

| Error / Síntoma | Causa probable | Solución |
|---|---|---|
| `password authentication failed for user "postgres..."` | Contraseña mal copiada o tiene caracteres especiales (`@`, `#`, `/`) sin codificar en la URL | Verifica la contraseña en Supabase (**Project Settings → Database → Reset database password** si la olvidaste). Si tiene símbolos especiales, usa variables separadas (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_PORT`, `DB_NAME`) o codifica el símbolo en URL (`@` → `%40`). |
| `ENETUNREACH` o `connect ETIMEDOUT` al conectar | Copiaste la **Direct connection** (`db.xxx.supabase.co`) que solo usa IPv6 | Abre **Connect** y cambia a **Session pooler** (`...pooler.supabase.com`, puerto `5432`) o **Transaction pooler** (puerto `6543`). |
| `no pg_hba.conf entry for host ... SSL off` o error de SSL | Falta activar SSL en la conexión | Agrega `?sslmode=require` al `DATABASE_URL` y configura `ssl: { rejectUnauthorized: false }` en el cliente de PostgreSQL. |
| `relation "usuario" does not exist` | Se consultó sin el prefijo del esquema (`personal_management.usuario`) o el script falló | Asegúrate de haber ejecutado ambos scripts y de que las consultas usen `authentication.tabla` o `personal_management.tabla`. |
| El servicio deja de conectar después de varios días sin uso | El proyecto gratuito de Supabase se pausó por inactividad (7 días) | Entra a https://supabase.com, abre tu proyecto y pulsa **Restore project**. Espera 2 minutos. |

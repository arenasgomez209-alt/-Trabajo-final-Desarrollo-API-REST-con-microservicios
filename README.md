# Backend de Gestión de Personal — Microservicios, OAuth 2.0 y Reportes PDF

Backend desarrollado en **Node.js 20.12+** y **Express** con arquitectura de **3 microservicios independientes**, base de datos **PostgreSQL en Supabase**, autenticación propia por **correo (EmailJS)** + **Google** + **Facebook (OAuth 2.0)** con emisión de **JWT (HS256)**, CRUD de personal con núcleo genérico adaptable a cualquier dominio, y generación de reportes **PDF** en memoria con **`pdfkit`**.

---

## 1. Arquitectura y ramas del repositorio

```mermaid
flowchart LR
    Cliente["App React Native o Postman"] -->|HTTPS / JSON| Auth["1. srv-autenticacion\n(Render · puerto local 3001)\nFirma JWT HS256"]
    Cliente -->|HTTPS + Bearer JWT| Gestion["2. srv-gestion\n(Render · puerto local 3000)\nVerifica JWT"]
    Cliente -->|HTTPS + Bearer JWT| Reportes["3. srv-reportes\n(Render · puerto local 3002)\nVerifica JWT · pdfkit"]

    Reportes -->|HTTPS + reenvío JWT| Gestion
    Auth -->|SQL parametrizado SSL| DBAuth[("Supabase PostgreSQL\nesquema authentication")]
    Gestion -->|SQL parametrizado SSL| DBGest[("Supabase PostgreSQL\nesquema personal_management")]
    Auth -->|"@emailjs/nodejs"| EmailJS["EmailJS API"]
    Auth -->|OAuth 2.0 Code| Google["Google OAuth"]
    Auth -->|OAuth 2.0 Code| Facebook["Facebook OAuth"]
```

### Ramas y servicios desplegados

| Microservicio | Rama Git | Plataforma | Dirección pública HTTPS | Puerto local | Base de datos |
|---|---|---|---|---|---|
| Documentación y SQL | `main` | GitHub (no se despliega) | — | — | Scripts en `parametrization/` |
| **Autenticación** | `srv-autenticacion` | Render (Web Service) | https://srv-autenticacion-f5zz.onrender.com | `3001` | Esquema `authentication` |
| **Gestión de personal** | `srv-gestion` | Render (Web Service) | https://srv-gestion-ckkr.onrender.com | `3000` | Esquema `personal_management` |
| **Reportes PDF** | `srv-reportes` | Render (Web Service) | https://srv-reportes-lxci.onrender.com | `3002` | Sin base de datos propia |

> Cada servicio vive en su propia rama huérfana con `package.json`, `.env.example`, `.gitignore`, `src/` y `npm start` en la raíz. Ningún servicio consulta las tablas de otro.

---

## 2. Paquete utilizado para generar el PDF

En el microservicio **`srv-reportes`** (rama `srv-reportes`) se utiliza el paquete **`pdfkit`** (`^0.15.0`), declarado en `dependencies` de `package.json`.

Comando de instalación:
```bash
npm install pdfkit
```

El PDF se genera 100 % en memoria (`Buffer`, sin escribir archivos en disco), con `bufferPages: true` para calcular la paginación exacta (`Página X de Y`), soporte de tildes/eñes, control de saltos de página para evitar cortes o superposiciones, mensaje `"Sin registros"` cuando una persona no tiene teléfonos o perfiles, y respuesta controlada en JSON (`502`/`503`) si `srv-gestion` no responde.

---

## 3. Base de datos PostgreSQL en Supabase

Se utiliza **Supabase únicamente como base de datos PostgreSQL** (sin Supabase Auth y sin exponer los esquemas personalizados en la Data API).

1. Crea un proyecto gratuito en https://supabase.com.
2. En **SQL Editor → + New query**, ejecuta en orden los scripts de la carpeta `parametrization/` de esta rama `main`:
   - Primero: `parametrization/01_authentication.sql` (crea el esquema `authentication` con `cuenta`, `identidad_proveedor`, `codigo_verificacion`, `oauth_state`, `codigo_oauth`).
   - Segundo: `parametrization/02_personal_management.sql` (crea el esquema `personal_management` con `usuario`, `telefono`, `red_social`, `perfil_social` y datos ficticios).
3. En **Project Settings → Data API → Exposed schemas**, confirma que `authentication` y `personal_management` **no** estén expuestos.
4. Obtén la cadena de conexión desde el botón **Connect** usando el **Pooler** (nunca *Direct connection*, que usa solo IPv6) y con SSL activado:
   - **Render y local:** **Session pooler** (puerto `5432`).
   - **Vercel (alternativa):** **Transaction pooler** (puerto `6543`) con `DB_PREPARE=false` (`{ prepare: false }` en el paquete `postgres`).
5. Para comprobar la conexión desde local:
   ```bash
   npm run db:test
   ```
   *(Ver guía detallada en [docs/guias/01_supabase_base_de_datos.md](docs/guias/01_supabase_base_de_datos.md)).*

---

## 4. Instalación local y despliegue

### Instalación local
Cada rama de servicio se ejecuta de forma independiente:

```bash
# 1. Clonar la rama del servicio (nota: el repo empieza con guion, usar "--")
git clone -b srv-gestion -- https://github.com/arenasgomez209-alt/-Trabajo-final-Desarrollo-API-REST-con-microservicios.git srv-gestion
cd srv-gestion

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env
# Edita .env con tus credenciales locales (nunca subir .env a Git)

# 4. Probar conexión a Supabase (aplica en srv-gestion y srv-autenticacion)
npm run db:test

# 5. Arrancar el servicio
npm start
```

Repite el mismo proceso para las ramas `srv-autenticacion` y `srv-reportes`.

### Despliegue en Render (usado en este proyecto)
Para cada una de las 3 ramas (`srv-autenticacion`, `srv-gestion`, `srv-reportes`):
1. En https://dashboard.render.com → **+ New → Web Service**.
2. Selecciona el repositorio y la **rama exacta del servicio** (no `main`).
3. **Build Command:** `npm install` · **Start Command:** `npm start`.
4. Carga las variables de entorno en **Environment** (con `DATABASE_URL` del Session pooler puerto `5432` y el mismo `JWT_SECRET` en los 3 servicios).
5. *(Si usas Vercel)*: configura un proyecto por servicio, selecciona la rama en **Settings → Environments → Production → Branch Tracking**, usa Transaction pooler puerto `6543` + `DB_PREPARE=false`, y entrega el dominio de Production.

---

## 5. Variables de entorno

Las plantillas sin secretos están en `.env.example` en la raíz de cada rama de servicio.

| Variable | Servicio(s) | Descripción |
|---|---|---|
| `PORT` / `SERVER_PORT` | Todos | Puerto HTTP (`PORT` lo asigna Render; `3000`, `3001`, `3002` en local) |
| `CORS_ORIGIN` | Todos | Orígenes permitidos (`*` o lista separada por comas) |
| `JWT_SECRET` | Todos | Clave secreta compartida para firmar y verificar tokens JWT HS256 |
| `JWT_EXPIRES_IN` | `srv-autenticacion` | Vigencia del token (ej. `2h`) |
| `DATABASE_URL` | `srv-autenticacion`, `srv-gestion` | URI PostgreSQL del Pooler de Supabase con `?sslmode=require` |
| `DB_PREPARE` / `DB_SSL` | `srv-autenticacion`, `srv-gestion` | `true` en Render/local (`false` si usas Transaction pooler `6543`) |
| `BASE_URL` | `srv-autenticacion` | URL pública del servicio de autenticación |
| `APP_REDIRECT_URL` | `srv-autenticacion` | Destino final OAuth (`.../api/auth/oauth/resultado` en entrega; deep link ej. `miapp://auth` en la app) |
| `EMAILJS_SERVICE_ID` | `srv-autenticacion` | ID del servicio conectado en EmailJS |
| `EMAILJS_TEMPLATE_ID` | `srv-autenticacion` | ID de la plantilla de verificación en EmailJS |
| `EMAILJS_PUBLIC_KEY` | `srv-autenticacion` | Public Key de EmailJS |
| `EMAILJS_PRIVATE_KEY` | `srv-autenticacion` | Private Key de EmailJS (solo backend) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | `srv-autenticacion` | Credenciales OAuth 2.0 de Google Cloud Console |
| `GOOGLE_CALLBACK_URL` | `srv-autenticacion` | `https://srv-autenticacion-f5zz.onrender.com/api/auth/google/callback` |
| `FACEBOOK_APP_ID` / `FACEBOOK_APP_SECRET` | `srv-autenticacion` | Credenciales OAuth 2.0 de Meta for Developers |
| `FACEBOOK_CALLBACK_URL` | `srv-autenticacion` | `https://srv-autenticacion-f5zz.onrender.com/api/auth/facebook/callback` |
| `GESTION_SERVICE_URL` | `srv-reportes` | URL pública de `srv-gestion` (`https://srv-gestion-ckkr.onrender.com`) |
| `GESTION_TIMEOUT_MS` | `srv-reportes` | Tiempo de espera en ms para despertar Render gratuito (`75000`) |

---

## 6. Configuración de servicios externos (EmailJS, Google y Facebook)

- **EmailJS:**
  1. Conecta un servicio de correo (Gmail) en **Email Services**.
  2. Crea una plantilla en **Email Templates** poniendo exactamente **`{{to_email}}`** en el campo **To Email** (para entregar a cualquier destinatario) y usando las variables `{{to_name}}`, `{{app_name}}`, `{{verification_code}}`, `{{expiration_minutes}}` y `{{verification_link}}`.
  3. En **Account → Security → API Settings**, selecciona **`Server-side`** (o `Hybrid`) para permitir peticiones desde aplicaciones que no son un navegador.
- **Google Cloud Console:**
  1. Configura la pantalla de consentimiento (**Google Auth Platform**) como **Externo** y agrega tu correo en **Test users**.
  2. Crea un cliente OAuth de tipo **Aplicación web** con URI de redireccionamiento autorizado:
     `https://srv-autenticacion-f5zz.onrender.com/api/auth/google/callback`
- **Meta for Developers (Facebook):**
  1. Crea una app con caso de uso de **Inicio de sesión con Facebook**, activa los permisos **`email`** y **`public_profile`** y registra como URI de redireccionamiento válido:
     `https://srv-autenticacion-f5zz.onrender.com/api/auth/facebook/callback`
  2. En **Roles de la app**, asegúrate de incluir las cuentas de prueba mientras la app esté en modo desarrollo.

*(Ver guía ilustrada paso a paso en [docs/guias/03_emailjs_google_facebook.md](docs/guias/03_emailjs_google_facebook.md)).*

---

## 7. Endpoints e integración con React Native

Todas las respuestas son JSON (salvo el archivo PDF y las redirecciones OAuth), la sesión usa el encabezado `Authorization: Bearer <token>` y todos los errores siguen el formato uniforme:

```json
{
  "error": "Mensaje descriptivo del error",
  "detalles": [
    { "campo": "nombre_campo", "mensaje": "Detalle de validación" }
  ]
}
```

### Microservicio de Autenticación (`srv-autenticacion`)

| Método y ruta | Protección | Descripción y códigos HTTP |
|---|---|---|
| `GET /` | Pública | Confirma que el servicio está activo (`200`) |
| `POST /api/auth/registro` | Pública | Crea cuenta pendiente, guarda clave con `scrypt` + sal y envía EmailJS (`201`, `400`, `409`) |
| `POST /api/auth/verificar` | Pública | Verifica código de 6 dígitos (máx. 15 min, máx. 5 intentos) (`200`, `400`) |
| `GET /api/auth/verificar?token=...` | Pública | Verifica enlace enviado por correo (máx. 24 h) (`200`, `400`) |
| `POST /api/auth/reenviar-verificacion` | Pública | Anula códigos previos y envía uno nuevo por EmailJS (`200`, `400`, `404`, `502`) |
| `POST /api/auth/login` | Pública | Inicia sesión y entrega JWT HS256 (`200`, `401` mismo mensaje, `403` sin verificar) |
| `GET /api/auth/google` y `/google/callback` | Pública | Flujo OAuth 2.0 Google con `state` en BD; redirige a `APP_REDIRECT_URL?codigo=...` (`302`, `400`) |
| `GET /api/auth/facebook` y `/facebook/callback` | Pública | Flujo OAuth 2.0 Facebook con `state` en BD; valida email entregado (`302`, `400`) |
| `POST /api/auth/oauth/token` | Pública | Cambia el código temporal (máx. 5 min, un solo uso) por JWT (`200`, `401`) |
| `GET /api/auth/oauth/resultado` | Pública | Muestra el código OAuth recibido para pruebas sin app móvil (`200`, `400`) |
| `GET /api/auth/perfil` | JWT | Devuelve los datos de la cuenta sin secretos ni hashes (`200`, `401`) |

### Microservicio de Gestión de Personal (`srv-gestion`) — Todos exigen JWT

| Recurso | Endpoints | Reglas clave |
|---|---|---|
| **Estado** | `GET /` | Pública (`200`) |
| **Personas** | `GET /api/usuarios`, `GET /api/usuarios/completo`, `GET /api/usuarios/:id`, `POST /api/usuarios`, `PUT /api/usuarios/:id`, `DELETE /api/usuarios/:id` | Borrado lógico (`estado = 0`), edad calculada en servidor, fecha no futura, `:id` incluye teléfonos y perfiles, `/completo` entrega todo junto |
| **Teléfonos** | `GET /api/telefonos`, `GET /api/telefonos/usuario/:usuarioId`, `POST /api/telefonos`, `PUT /api/telefonos/:id`, `DELETE /api/telefonos/:id` | 7–15 dígitos (`+` inicial), tipos `Celular`, `Fijo`, `Trabajo`, `Otro` |
| **Redes sociales** | `GET /api/redes-sociales`, `GET /api/redes-sociales/:id`, `POST /api/redes-sociales`, `PUT /api/redes-sociales/:id`, `DELETE /api/redes-sociales/:id` | Nombre único (`409`); no permite eliminar si tiene perfiles (`409`) |
| **Perfiles sociales** | `GET /api/perfiles-sociales`, `GET /api/perfiles-sociales/usuario/:usuarioId`, `POST /api/perfiles-sociales`, `PUT /api/perfiles-sociales/:redSocialId/:usuarioId`, `DELETE /api/perfiles-sociales/:redSocialId/:usuarioId` | URL `http://`/`https://`; impide repetir red social por persona (`409`) |

### Microservicio de Reportes (`srv-reportes`)

| Método y ruta | Protección | Descripción y códigos HTTP |
|---|---|---|
| `GET /` | Pública | Confirma que el servicio está activo (`200`) |
| `GET /api/reportes/personas` | JWT | Consulta por HTTPS a `srv-gestion` reenviando el token y responde PDF descargable (`200`, `401`, `502`, `503`) |

---

## 8. Patrones de diseño implementados

| Patrón | Servicio y archivo | Problema que resuelve | Justificación |
|---|---|---|---|
| **Repository** | `srv-gestion/src/core/repositories/BaseRepository.js`<br>`srv-autenticacion/src/repositories/AuthRepository.js` | Mezclar SQL dentro de controladores o servicios dificulta cambiar tablas o adaptar el dominio. | Centraliza el SQL parametrizado (`$1, $2...`) y las operaciones CRUD (`INSERT ... RETURNING *`) en un único punto desacoplado. |
| **Factory Method** | `srv-gestion/src/core/factories/ResourceFactory.js`<br>`srv-autenticacion/src/factories/AuthStrategyFactory.js` | Instanciar manualmente cada recurso o estrategia con `if/else` acopla el servidor al dominio. | Descubre archivos `*.resource.js` y crea dinámicamente repositorio, servicio, controlador y rutas; en auth selecciona la estrategia según el método. |
| **Strategy** | `srv-autenticacion/src/strategies/CorreoAuthStrategy.js`, `BaseOAuthStrategy.js`, `GoogleAuthStrategy.js`, `FacebookAuthStrategy.js` | Tres flujos de login distintos (correo, Google, Facebook) en una sola clase generarían condicionales gigantes. | Encapsula cada método de autenticación bajo la interfaz común `autenticar(...)`, manteniendo la emisión homogénea del JWT. |
| **Adapter** | `srv-autenticacion/src/adapters/OAuthProfileAdapter.js` | Google y Facebook devuelven estructuras de perfil diferentes (`sub`/`email` vs `id`/`name`/`email`). | Traduce ambos formatos externos al modelo interno común `{ proveedor, proveedorUid, correo, nombre }`. |
| **Observer** | `srv-autenticacion/src/observers/AuthEventBus.js`<br>`srv-autenticacion/src/observers/EmailVerificationObserver.js` | Acoplar el envío de EmailJS dentro del registro haría rígido el flujo si cambian las notificaciones. | Desacopla el evento `cuenta.registrada` / `verificacion.reenviada` de su observador EmailJS, aislando errores sin detener el servicio. |
| **Facade** | `srv-reportes/src/facades/ReporteFacade.js` | El controlador tendría que coordinar fetch HTTPS, zonas horarias, nombres de archivo y `pdfkit`. | Expone un método único `generarReporte()` que oculta la complejidad de consultar datos y construir el PDF. |
| **Decorator** | `srv-reportes/src/decorators/GestionClientTimingDecorator.js` | Los servicios gratuitos de Render tardan en despertar y pueden fallar en el primer intento de red. | Envuelve a `GestionClient` añadiendo medición de tiempos y reintento ante fallos transitorios `503` sin alterar el cliente base. |
| **Singleton** | `src/core/config/db.js`, `src/core/utils/logger.js` | Abrir un pool nuevo por petición agotaría las conexiones gratuitas de Supabase. | Garantiza una única instancia compartida del pool `postgres` (con SSL) y del logger estructurado por servicio. |

---

## 9. Cómo adaptar la API a otro dominio (ejemplo: `usuarios` → `productos`)

El microservicio `srv-gestion` separa el **núcleo genérico (`src/core/`)** de la **definición del dominio (`src/resources/*.resource.js`)**. El núcleo no contiene ningún nombre de tabla, columna ni regla de negocio fija.

Para agregar un recurso nuevo (por ejemplo **`productos`**) o cambiar todo el dominio a un catálogo de tienda **no necesitas editar `BaseModel`, `BaseRepository`, `BaseService`, `BaseController`, `crudRoutes` ni `server.js`**. Solo sigue 2 pasos:

### Paso 1: Crear la tabla en PostgreSQL (Supabase)
Ejecuta en el **SQL Editor** de Supabase:

```sql
CREATE TABLE IF NOT EXISTS personal_management.producto (
  id          INTEGER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  nombre      VARCHAR(120) NOT NULL,
  categoria   VARCHAR(40)  NOT NULL CHECK (categoria IN ('Electrónica', 'Hogar', 'Ropa', 'Otro')),
  precio      INTEGER      NOT NULL CHECK (precio > 0),
  estado      SMALLINT     NOT NULL DEFAULT 1 CHECK (estado IN (0, 1))
);
```

### Paso 2: Crear `src/resources/producto.resource.js`
Copia cualquier archivo de `src/resources/` (por ejemplo `usuario.resource.js`) y créalo como `src/resources/producto.resource.js`:

```js
import { AppError } from '../core/errors/AppError.js';

export default {
  nombre: 'Producto',
  rutaBase: '/api/productos',
  esquema: 'personal_management',
  tabla: 'producto',
  llavePrimaria: 'id',
  columnas: ['id', 'nombre', 'categoria', 'precio', 'estado'],
  ordenPorDefecto: 'id ASC',
  protegido: true,
  borradoLogico: {
    campo: 'estado',
    valorActivo: 1,
    valorInactivo: 0
  },
  camposControlados: ['id', 'estado'],
  campos: {
    nombre: { tipo: 'string', requerido: true, maxLength: 120 },
    categoria: {
      tipo: 'string',
      requerido: true,
      maxLength: 40,
      valoresPermitidos: ['Electrónica', 'Hogar', 'Ropa', 'Otro']
    },
    precio: { tipo: 'integer', requerido: true, enteroPositivo: true },
    estado: { tipo: 'smallintFlag', soloLectura: true }
  },
  camposCalculados: {
    precio_con_iva: (datos) => Math.round(Number(datos.precio) * 1.19)
  },
  mensajesError: {
    noEncontrado: 'Producto no encontrado',
    validacion: 'Datos inválidos para el producto'
  },
  hooks: {
    async beforeCreate(datos, { repository }) {
      const duplicado = await repository.query(
        'SELECT id FROM personal_management.producto WHERE LOWER(nombre) = LOWER($1) AND estado = 1 LIMIT 1',
        [datos.nombre]
      );
      if (duplicado.length > 0) {
        throw AppError.conflict(`Ya existe un producto activo llamado "${datos.nombre}"`);
      }
      return datos;
    }
  }
};
```

Al reiniciar el servicio (`npm start`), `ResourceFactory` detectará `producto.resource.js` y montará automáticamente `GET /api/productos`, `GET /api/productos/:id`, `POST /api/productos`, `PUT /api/productos/:id` y `DELETE /api/productos/:id`, todos protegidos con JWT, con borrado lógico, validación `400`, conflicto `409` y campo calculado `precio_con_iva`.

---

## 10. Colección de Postman y evidencias

- Colección exportada: [`postman/Microservicios_Personal_SENA.postman_collection.json`](postman/Microservicios_Personal_SENA.postman_collection.json) (ya configurada con las 3 URLs públicas de Render y guardado automático de `jwt_token`).
- Guías paso a paso: carpeta [`docs/guias/`](docs/guias/).
- Mapa completo de archivos y configuraciones: [`docs/MAPA_DEL_PROYECTO.md`](docs/MAPA_DEL_PROYECTO.md).
- Capturas de evidencia: carpeta [`docs/evidencias/`](docs/evidencias/).
- Reporte PDF generado en producción: [`docs/reporte_ejemplo.pdf`](docs/reporte_ejemplo.pdf).

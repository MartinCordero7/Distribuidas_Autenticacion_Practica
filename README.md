# SecureTask

SecureTask es una aplicación web para organizar tareas personales. Firebase Authentication gestiona la identidad. Express verifica la sesión y los permisos antes de consultar las tareas en PostgreSQL.

## Contexto académico

Proyecto práctico de **Aplicaciones Distribuidas**, Universidad de las Fuerzas Armadas ESPE. La actividad compara Firebase Authentication, Amazon Cognito y Microsoft Entra External ID y aplica el proveedor seleccionado en un sistema distribuido.

## Objetivos

- Integrar registro, autenticación, recuperación y cierre de sesión mediante Firebase.
- Proteger una API REST con ID tokens, roles administrativos y reglas de propiedad.
- Ejecutar la aplicación con Docker y demostrar su comportamiento mediante pruebas y evidencias reproducibles.

## Por qué Firebase Authentication

El SDK web ofrece acceso con contraseña y Google, persistencia de sesión y recuperación de contraseña. El SDK administrativo permite verificar tokens y asignar roles desde un entorno autorizado. Auth Emulator permite probar los flujos locales con las mismas APIs de los SDK. [Firebase Authentication](https://firebase.google.com/docs/auth)

## Tecnologías

| Componente | Tecnologías |
| --- | --- |
| Frontend | React 19, Vite 8, TypeScript, React Router, Nginx |
| Backend | Node.js 24, Express 5, TypeScript, Zod, Firebase Admin SDK |
| Datos | PostgreSQL 17, nodo cliente `pg`, migraciones SQL |
| Autenticación | Firebase Client SDK, Firebase Authentication, Auth Emulator |
| Ejecución y verificación | Docker Compose, Git, npm, Vitest, Playwright |

## Arquitectura

```mermaid
flowchart LR
  browser["Navegador · React y Firebase Client SDK"]
  firebase["Firebase Authentication · Identidad y claims"]
  subgraph docker["Docker Compose"]
    frontend["Frontend · Nginx"]
    backend["Backend · Express y Firebase Admin SDK"]
    database[("PostgreSQL · Tareas")]
    frontend -->|Proxy /api con Bearer| backend
    backend -->|SQL parametrizado con UID| database
  end
  browser -->|Carga de la SPA y API REST| frontend
  browser <-->|Inicio de sesión e ID token| firebase
  backend <-->|Verificación de sesión y consulta de cuentas| firebase
```

En el modo emulado, el componente de identidad se ejecuta dentro de un contenedor local adicional. La interacción entre frontend, API e identidad se describe en [Arquitectura](docs/arquitectura.md).

## Características principales

- Registro e ingreso con correo y contraseña, inicio de sesión con Google, recuperación y cierre de sesión.
- Panel personal, perfil, filtros de estado y operaciones de creación, edición, consulta, finalización y eliminación de tareas.
- Administración de solo lectura con listado de usuarios, listado de tareas y estadísticas generales.

## Roles y permisos

| Operación | USER | ADMIN |
| --- | --- | --- |
| Panel personal y perfil | Sí | Sí |
| Crear y gestionar tareas propias | Sí | Sí |
| Consultar usuarios, tareas globales y estadísticas | — | Sí |
| Editar o eliminar tareas ajenas | — | — |
| Asignar roles desde la aplicación | — | — |

Firebase incluye el claim `admin: true` en el ID token de la cuenta administradora. Cualquier otro valor otorga permisos de USER. El backend comprueba la propiedad de la tarea en cada operación personal.

## Requisitos previos

- Docker Desktop en modo contenedores Linux o Docker Engine con Docker Compose **2.24.4 o posterior**. En Windows, inicia Docker Desktop antes de ejecutar los comandos.
- Puertos locales 18083 para la aplicación, 9099 para Auth Emulator y 4000 para su interfaz.
- Conectividad para descargar imágenes y dependencias al construir. El modo real también necesita salida a Firebase durante su ejecución.
- Node.js 24 y npm para ejecutar Vitest y Playwright directamente en el equipo anfitrión. La aplicación en Compose solo requiere Docker.
- Un proyecto Firebase para el modo real. Para las pruebas con el emulador basta el proyecto local `demo-securetask`.

## Configuración de Firebase desde cero

1. Abre [Firebase Console](https://console.firebase.google.com/), crea un proyecto para la práctica y anota su **ID del proyecto**. Puedes omitir Google Analytics. Mantén el plan gratuito si cubre la práctica.
2. En **Configuración del proyecto → General → Tus apps**, registra una aplicación web con el botón **`</>`**. Copia los valores públicos `projectId`, `apiKey`, `authDomain` y `appId`.
3. Abre **Authentication → Comenzar → Sign-in method**. Habilita **Correo electrónico/contraseña** y guarda. Luego habilita **Google**, selecciona un correo de asistencia para el proyecto y guarda.
4. En **Authentication → Settings → Authorized domains**, agrega `localhost` para el entorno local. Escribe el dominio sin protocolo ni puerto. Abre la aplicación usando `localhost` de forma consistente.
5. En **Configuración del proyecto → Cuentas de servicio**, usa una cuenta autorizada del mismo proyecto con permisos de Firebase Authentication para consultar cuentas, gestionar claims y revocar sesiones. Para la práctica, genera la clave privada desde Firebase Console si la política del proyecto lo permite. Guarda el archivo como `secrets/service-account.json` o en una ruta privada fuera del repositorio.
6. Copia `.env.example` como `.env` y completa la configuración pública, la ruta a la cuenta privada y una contraseña local para PostgreSQL.
7. Ejecuta Docker Compose, abre la aplicación y registra una cuenta de prueba. Comprueba que la cuenta aparece en **Authentication → Users**.
8. Elige otra cuenta de prueba para ADMIN o promueve la cuenta existente con el script de administración. Vuelve a iniciar sesión y verifica ambos roles.

## Variables de entorno

En PowerShell puedes copiar la plantilla con `Copy-Item .env.example .env`. En Bash usa `cp .env.example .env`.

| Variables | Uso |
| --- | --- |
| `APP_PORT`, `APP_ORIGIN` | Puerto local y origen exacto permitido por la API. Actualiza ambos si cambias el puerto. |
| `FIREBASE_PROJECT_ID`, `FIREBASE_WEB_API_KEY`, `FIREBASE_WEB_AUTH_DOMAIN`, `FIREBASE_WEB_APP_ID` | Configuración pública del SDK web. El ID también identifica el proyecto en Firebase Admin. |
| `FIREBASE_SERVICE_ACCOUNT_FILE` | Ruta privada del JSON montado en modo de solo lectura en el backend. Usa barras `/` en rutas Windows. |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Parámetros de la base de datos de modo real. Cambia la contraseña de ejemplo. |
| `FIREBASE_AUTH_PORT`, `FIREBASE_UI_PORT` | Puertos locales del emulador. Solo se usan con la configuración emulada. |

El SDK web se configura al construir el frontend. Reconstruye la imagen si cambias las variables públicas. Las variables de activación del emulador se establecen mediante el segundo archivo Compose.

## Ejecución con Firebase Authentication real

Desde la carpeta del proyecto con el archivo `.env` configurado, ejecuta:

```powershell
docker compose -p securetask-real up --build -d
docker compose -p securetask-real ps
```

Abre [SecureTask](http://localhost:18083). La API responde en [el endpoint de salud](http://localhost:18083/api/health) una vez que termina la migración y está disponible PostgreSQL.

```powershell
docker compose -p securetask-real logs --tail=100 frontend backend postgres
```

El proyecto Compose `securetask-real` usa su propia red y su propio volumen de PostgreSQL. Así se conservan las cuentas y tareas del emulador y cada entorno mantiene su base de datos. PostgreSQL se comunica por la red interna sin publicar un puerto en el anfitrión.

El estudiante comprobó el registro y el acceso con correo y contraseña, el inicio de sesión con Google y el acceso administrativo en el proyecto Firebase `task-692b5`. [Resultados de las pruebas y comprobaciones manuales](docs/pruebas.md).

## Ejecución mediante Firebase Authentication Emulator

Puedes iniciar el modo emulado sin configurar un proyecto real ni montar credenciales:

```powershell
docker compose -f compose.yaml -f compose.emulator.yaml up --build -d
docker compose -f compose.yaml -f compose.emulator.yaml ps
```

Abre [SecureTask](http://localhost:18083) y comprueba la etiqueta **Emulador local**. La consola del emulador está en `http://localhost:4000/auth`. Usa cuentas de prueba con datos de ejemplo. El emulador expone acciones de recuperación en su endpoint local `http://localhost:9099/emulator/v1/projects/demo-securetask/oobCodes`. El correo de recuperación se entrega cuando se usa el proveedor real.

```bash
docker compose -f compose.yaml -f compose.emulator.yaml logs --tail=100
docker compose -f compose.yaml -f compose.emulator.yaml down
```

Ambos modos usan el puerto 18083 de forma predeterminada. Para ejecutarlos al mismo tiempo, configura un puerto y origen `APP_PORT` y `APP_ORIGIN` diferentes para uno de ellos. Detén el emulador normalmente para que exporte sus cuentas al volumen local.

## Creación y asignación de administradores

Primero registra la cuenta. Desde el entorno autorizado que controla el contenedor backend, ejecuta:

```powershell
docker compose -p securetask-real exec backend node backend/dist/scripts/admin-role.js grant "email:usuario@ejemplo.com"
docker compose -p securetask-real exec backend node backend/dist/scripts/admin-role.js revoke "email:usuario@ejemplo.com"
```

También puedes pasar `uid:UID_DE_FIREBASE`. En el emulador, antepón `docker compose -f compose.yaml -f compose.emulator.yaml exec -T backend` al mismo comando `node`. Después de asignar o retirar el rol, cierra sesión e ingresa de nuevo para actualizar los permisos. La retirada de ADMIN también revoca las sesiones de la cuenta.

## API REST

| Método | Ruta | Permiso | Éxito |
| --- | --- | --- | --- |
| GET | `/api/health` | Público | 200 |
| GET | `/api/auth/me` | Sesión válida | 200 |
| GET | `/api/tasks` | Sesión válida, tareas propias | 200 |
| POST | `/api/tasks` | Sesión válida | 201 |
| GET | `/api/tasks/:id` | Propietario | 200 |
| PATCH | `/api/tasks/:id` | Propietario | 200 |
| DELETE | `/api/tasks/:id` | Propietario | 204 |
| GET | `/api/admin/users` | ADMIN | 200 |
| GET | `/api/admin/tasks` | ADMIN | 200 |
| GET | `/api/admin/stats` | ADMIN | 200 |

Las rutas protegidas reciben `Authorization: Bearer <ID_TOKEN>`. Las respuestas incluyen `data` o `error`, salvo HTTP 204 que devuelve cuerpo vacío. Las solicitudes inválidas reciben 400, las sesiones inválidas reciben 401, la falta de permiso administrativo recibe 403 y las tareas inexistentes o ajenas reciben 404. El límite por IP devuelve 429 y los errores internos controlados reciben 500.

Para crear una tarea, envía `title` y, opcionalmente, `description`, `status` y `priority`. Los estados API son `pending`, `in_progress` y `completed`. Las prioridades son `low`, `medium` y `high`. En `PATCH` envía los campos que deseas cambiar. El backend determina el propietario con el UID autenticado.

`GET /api/admin/users` responde con `items` y `nextCursor`. Envía el valor como `?cursor=...` para avanzar. `GET /api/admin/tasks?page=1` devuelve `items` y `hasNext`. Ambos listados usan páginas de 25 registros.

## Pruebas automatizadas

Con Node.js 24 y npm instalados, ejecuta desde la raíz:

```bash
npm ci
npm test
npx playwright install chromium
npm run test:e2e
npm run test:persistence
```

Inicia primero los servicios con la configuración del emulador para Playwright y persistencia. Vitest se ejecuta de forma independiente. El script de persistencia detiene y vuelve a levantar los contenedores emulados, por lo que debes ejecutarlo cuando no haya pruebas de navegador en curso. Consulta el detalle en [Pruebas y evidencias](docs/pruebas.md).

Si PowerShell restringe los lanzadores de npm, usa `npm.cmd` y `npx.cmd`.

En PowerShell puedes generar un conjunto nuevo con una ventana de 1920 × 1080 y conservar las evidencias de entrega.

```powershell
$env:SECURETASK_CAPTURE = '1'
$env:SECURETASK_CAPTURE_DIR = '.local/evidence'
npm run test:e2e -- evidence.spec.ts
Remove-Item Env:SECURETASK_CAPTURE
Remove-Item Env:SECURETASK_CAPTURE_DIR
```

Playwright y el script de persistencia leen el archivo `.env` si existe. Si pruebas otro origen desde la terminal, puedes establecer `APP_ORIGIN` y `SECURETASK_TEST_AUTH_URL` en el entorno.

## Capturas reales del funcionamiento

### Funcionamiento con Firebase Authentication Emulator

Las capturas de la aplicación se tomaron con Playwright y cuentas de prueba de Firebase Authentication Emulator. La evidencia de infraestructura se obtuvo directamente en Docker Desktop.

#### Autenticación

**E01 · Inicio de sesión.** El formulario permite entrar con correo y contraseña y ofrece la opción de continuar con Google.

![Formulario de inicio de sesión](docs/screenshots/01-inicio-sesion.png)

**E02 · Registro de usuarios.** La persona crea su cuenta con correo y confirmación de contraseña.

![Registro de cuenta](docs/screenshots/02-registro.png)

#### Funcionalidades del usuario

**E03 · Panel personal.** Una cuenta USER recién registrada accede al resumen de sus tareas.

![Panel personal](docs/screenshots/03-dashboard-usuario.png)

**E04 · Creación de una tarea.** El formulario define el título, la descripción, el estado y la prioridad.

![Creación de una tarea](docs/screenshots/04-creacion-tarea.png)

**E05 · Gestión de tareas.** El listado confirma la creación y ofrece acciones de edición, finalización y eliminación.

![Gestión de tareas propias](docs/screenshots/05-gestion-tareas.png)

**E06 · Perfil.** El perfil muestra el rol y el método de acceso de la cuenta de demostración.

![Perfil de usuario](docs/screenshots/06-perfil-usuario.png)

#### Funcionalidades administrativas

**E07 · Panel administrativo.** La cuenta ADMIN consulta el número de usuarios y las tareas agrupadas por estado.

![Panel administrativo con estadísticas](docs/screenshots/07-dashboard-administrador.png)

**E08 · Usuarios registrados.** El listado muestra las cuentas de prueba, su rol y su estado.

![Listado administrativo de usuarios](docs/screenshots/08-gestion-usuarios.png)

#### Control de acceso

**E09 · Acceso denegado.** Una cuenta USER recibe el aviso al intentar abrir el panel administrativo.

![Acceso administrativo denegado](docs/screenshots/09-acceso-denegado.png)

#### Cierre de sesión

**E10 · Sesión cerrada.** La aplicación vuelve al formulario de ingreso tras cerrar la sesión.

![Confirmación de cierre de sesión](docs/screenshots/10-cierre-sesion.png)

#### Infraestructura Docker

**E12 · Contenedores en ejecución.** Docker Desktop muestra PostgreSQL, Express, Nginx y Firebase Authentication Emulator en el grupo `securetask-demo`.

![Contenedores de SecureTask en Docker Desktop](docs/screenshots/11-contenedores-docker.jpg)

#### Integración con Firebase

**E11 · Firebase Authentication Emulator.** La consola local muestra las cuentas utilizadas durante las pruebas.

![Consola de Firebase Authentication Emulator](docs/screenshots/12-firebase-authentication.png)

### Funcionamiento con Firebase Authentication real

Las capturas corresponden a la comprobación manual del estudiante. Por privacidad se ocultaron los nombres, iniciales, correos, UID y detalles privados del entorno local que aparecían en pantalla. Se conservaron los proveedores de acceso, los roles, las tareas y el estado de los servicios.

**E13 · Inicio de sesión mediante Google.** El selector de cuentas de Google muestra la solicitud de acceso al proyecto Firebase de SecureTask.

![Selector de cuentas de Google para SecureTask](docs/screenshots/13-inicio-sesion-google.png)

**E14 · Panel después de la autenticación.** El panel muestra una sesión activa con el rol USER y el resumen de las tareas de la cuenta.

![Panel personal después de iniciar sesión con Google](docs/screenshots/14-dashboard-firebase-real.png)

**E15 · Usuarios registrados en Firebase Console.** La consola muestra cuentas registradas con correo electrónico y con Google, identificadas por sus respectivos iconos.

![Cuentas registradas con correo electrónico y Google en Firebase Console](docs/screenshots/15-usuarios-firebase-real.png)

**E16 · Acceso al panel con el rol ADMIN.** El rol visible en la cabecera habilita la sección de administración y la consulta de tareas de otras cuentas.

![Vista de tareas del sistema con el rol ADMIN](docs/screenshots/16-administrador-firebase-real.png)

**E17 · Contenedores del entorno real.** Docker Desktop muestra frontend, backend y PostgreSQL bajo `securetask-real`, con respuestas HTTP 200 en los registros de la aplicación.

![Tres servicios del entorno real en Docker Desktop](docs/screenshots/17-docker-firebase-real.png)

## Solución de problemas

| Síntoma | Comprobación |
| --- | --- |
| Compose no conecta con Docker | Inicia Docker Desktop en modo Linux y consulta el entorno real con `docker compose -p securetask-real ps`. |
| El backend no inicia en modo real | Verifica la ruta del JSON, que el usuario del contenedor pueda leerlo y que el ID corresponda al mismo proyecto de Firebase. Consulta los logs del backend. |
| El navegador muestra error de dominio al entrar con Google | Agrega `localhost` en los dominios autorizados, confirma que el proveedor está habilitado y permite ventanas emergentes. |
| La API responde 403 a una cuenta recién promovida | Cierra la sesión, vuelve a iniciar sesión y comprueba el rol en el perfil. |
| El navegador recibe 403 al cambiar el puerto | Ajusta `APP_PORT` y `APP_ORIGIN` y vuelve a crear los servicios. Usa el mismo host y puerto configurados. |
| PostgreSQL mantiene la contraseña anterior | La imagen aplica las variables al crear el volumen. Cambia la contraseña en la base existente o crea un volumen nuevo si puedes descartar sus datos. |
| El emulador no levanta por un puerto ocupado | Detén la instancia anterior o ajusta `FIREBASE_AUTH_PORT` y `FIREBASE_UI_PORT`. Si ajustas `FIREBASE_AUTH_PORT`, reconstruye el frontend emulado. |

## Consideraciones de seguridad

- Firebase Admin verifica el token y la revocación en cada solicitud protegida. El SDK web utiliza persistencia de la pestaña y la aplicación no guarda tokens manualmente.
- Cerrar sesión elimina la sesión local. Firebase no revoca automáticamente los tokens ya emitidos por ese cierre local. El script de retirada de ADMIN sí solicita revocar sesiones y los endpoints administrativos verifican el claim vigente.
- El UID verificado determina la propiedad. La API valida entradas, usa consultas parametrizadas y aplica Helmet, CORS de origen exacto y límite de solicitudes por IP.
- Nginx publica la aplicación en loopback. Un despliegue externo requiere HTTPS y un origen autorizado específico. CORS complementa la autorización de Firebase.
- Las credenciales de la cuenta de servicio se montan exclusivamente en el backend. Conserva los secretos fuera de Git y usa cuentas de prueba para las capturas.

## Repositorio de entrega

El remoto de entrega es [Distribuidas_Autenticacion_Practica](https://github.com/MartinCordero7/Distribuidas_Autenticacion_Practica). Antes de publicar, revisa los archivos candidatos y las imágenes con `npm run check:publication`.

Con los archivos en el índice, `npm run check:publication -- --staged` revisa el contenido preparado. La rama de entrega es `main`. La [secuencia de publicación desde PowerShell](docs/pruebas.md#publicación-desde-powershell) incluye los comandos de revisión, entrega y verificación del commit remoto.

## Referencias oficiales

- [Acceso con correo y contraseña en Firebase](https://firebase.google.com/docs/auth/web/password-auth)
- [Acceso con Google en Firebase](https://firebase.google.com/docs/auth/web/google-signin)
- [Persistencia de autenticación de Firebase](https://firebase.google.com/docs/auth/web/auth-state-persistence)
- [Configuración de Firebase Admin SDK](https://firebase.google.com/docs/admin/setup)
- [Verificación de ID tokens](https://firebase.google.com/docs/auth/admin/verify-id-tokens)
- [Firebase Custom Claims](https://firebase.google.com/docs/auth/admin/custom-claims)
- [Administración de sesiones Firebase](https://firebase.google.com/docs/auth/admin/manage-sessions)
- [Firebase Authentication Emulator](https://firebase.google.com/docs/emulator-suite/connect_auth)
- [Docker Compose](https://docs.docker.com/compose/)
- [PostgreSQL](https://www.postgresql.org/docs/17/)
- [Playwright](https://playwright.dev/docs/intro)
- [Vitest](https://vitest.dev/guide/)

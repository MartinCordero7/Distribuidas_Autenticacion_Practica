# Pruebas y evidencias de SecureTask

## Resultados de la revisión final

La revisión final se ejecutó el 12 de diciembre de 2026 en Windows con Docker Desktop. Se usó el proyecto `demo-securetask` en `http://localhost:18083`, con Firebase Authentication Emulator en los puertos 9099 y 4000.

| Verificación | Resultado |
| --- | --- |
| Docker Compose | Los cuatro servicios del emulador alcanzaron el estado `healthy`. La API de salud devolvió HTTP 200. Las imágenes del modo real compilaron. |
| Vitest | 9 de 9 aprobadas en Node.js 24 dentro de Docker. La instalación local de dependencias Linux carecía del lanzador de Vitest para Windows. |
| Playwright | 12 de 12 aprobadas en Chromium con captura habilitada. Cubren CP01 a CP14, página de inicio, perfil, recuperación y evidencias. |
| CP15 | Aprobada tras detener y levantar los cuatro servicios. La cuenta conservó su UID y PostgreSQL devolvió la misma tarea. |
| CP16 | Pendiente. El entorno local carece de la configuración web y la cuenta de servicio del proyecto real. |
| Capturas | 11 capturas anteriores conservadas y 1 captura nueva de Docker Desktop. Las capturas nuevas de Playwright se generaron en un directorio temporal para comprobar los flujos sin sobrescribir las evidencias aprobadas. |
| Repositorio de entrega | GitHub confirmó la visibilidad pública de `MartinCordero7/Distribuidas_Autenticacion_Practica`. El remoto estaba vacío al finalizar la revisión. El entorno de revisión bloqueó la escritura del índice Git. |

Se revisó la integración del modo real en el código y las configuraciones. El SDK web usa los proveedores de Firebase y el backend inicializa Firebase Admin con la cuenta de servicio del mismo proyecto. El modo real rechaza la configuración del emulador. La comprobación con un proyecto real requiere configurar los proveedores y ejecutar el flujo de Google.

## Cobertura

| ID | Escenario | Verificación |
| --- | --- | --- |
| CP01 | Registro con correo | Playwright valida el panel, rol USER y sesión tras recargar. |
| CP02 | Inicio de sesión válido | Playwright valida acceso a Mi panel. |
| CP03 | Contraseña incorrecta | Playwright valida rechazo con mensaje en español. |
| CP04 | Cierre de sesión | Playwright comprueba el aviso y el bloqueo posterior. |
| CP05 | Acceso privado anónimo | Playwright valida redirección al formulario de ingreso. |
| CP06 | API sin token | HTTP 401 con Express y en la pila emulada. |
| CP07 | API con token inválido | HTTP 401 con Express y en la pila emulada. |
| CP08 | Creación de tarea | Playwright confirma la tarea y su prioridad. |
| CP09 | Edición de tarea propia | Playwright comprueba los cambios y el marcado como completada. |
| CP10 | Eliminación de tarea propia | Playwright comprueba cancelación y eliminación confirmada. |
| CP11 | Acceso a tarea ajena | Playwright comprueba 404 para consulta, edición y eliminación. |
| CP12 | Acceso administrativo como USER | Playwright comprueba 403 en la API y acceso denegado en la UI. |
| CP13 | Acceso administrativo como ADMIN | Playwright usa Firebase Admin SDK y la función del script para conceder y retirar el claim, y verifica el panel y el acceso efectivo. |
| CP14 | Manipulación del rol desde el cliente | Playwright comprueba rechazo de campos inesperados y que el usuario sigue siendo USER. |
| CP15 | Persistencia después del reinicio | El script de persistencia reinicia los servicios y compara el UID y la tarea guardada. |
| CP16 | Google con Firebase real | Iniciar sesión con una cuenta Google de prueba y verificar el acceso a Mi panel. Pendiente de comprobación manual. |

Vitest valida reglas de dominio, respuestas HTTP de Express, entornos de Firebase y mensajes de autenticación. Las pruebas de navegador e integración usan cuentas nuevas del emulador por ejecución. La recuperación de contraseña verifica que Firebase Emulator emite la acción de restablecimiento.

Para verificar CP15 con los comandos Docker en otra terminal, ejecuta `npm run test:persistence -- --external-restart`. Cuando el script indique que guardó la tarea, ejecuta `docker compose -f compose.yaml -f compose.emulator.yaml stop` y después `docker compose -f compose.yaml -f compose.emulator.yaml up -d --wait`. Presiona Entrar en la primera terminal para comparar los datos después del reinicio.

## Requisitos académicos

| Requisito | Verificación de entrega |
| --- | --- |
| Integrar la herramienta de autenticación investigada | Firebase Authentication integrado. Verificación funcional con Auth Emulator y configuración del modo real revisada. |
| Inicio y cierre de sesión | Aprobados con correo y contraseña en CP02 y CP04. El acceso con Google queda sujeto a CP16. |
| Funcionalidades exclusivas | CP05 y CP08 a CP11 verifican rutas privadas, gestión de tareas y aislamiento por propietario. |
| Roles USER y ADMIN | CP12 a CP14 verifican acceso administrativo, retirada del rol y rechazo de privilegios enviados por el cliente. |
| Ejecución con Docker | Los cuatro servicios de la pila emulada operaron y conservaron los datos en CP15. |
| Código fuente en un repositorio público | Visibilidad pública confirmada. Publicación del código pendiente de crear los commits y enviarlos al remoto. |
| Descripción, tecnologías y configuración | El [README](../README.md) reúne la arquitectura, los requisitos y los comandos para ambos modos. |
| Capturas de funcionamiento | 12 evidencias revisadas y enlazadas en el README. E13 depende de CP16. |

## Evidencias de infraestructura e identidad

E12 corresponde al grupo `securetask-demo` desplegado en Docker Desktop. Para comprobar de nuevo el estado de los servicios, ejecuta `docker compose -f compose.yaml -f compose.emulator.yaml ps`. E11 muestra las cuentas de demostración en `http://localhost:4000/auth`.

## Verificación manual de Firebase real

1. En [Firebase Console](https://console.firebase.google.com/), registra una app web en el proyecto de la práctica, habilita **Correo electrónico/contraseña** y **Google** en **Authentication → Sign-in method** y añade `localhost` a **Authorized domains**.
2. Ejecuta `Copy-Item .env.example .env.firebase` y completa ese archivo local con `FIREBASE_PROJECT_ID`, `FIREBASE_WEB_API_KEY`, `FIREBASE_WEB_AUTH_DOMAIN`, `FIREBASE_WEB_APP_ID` y una contraseña de PostgreSQL. Guarda el JSON privado de una cuenta de servicio autorizada en `secrets/service-account.json` o usa una ruta privada y configúrala en `FIREBASE_SERVICE_ACCOUNT_FILE`. Ambos archivos están excluidos de Git.
3. Para mantener el emulador disponible en 18083, usa `APP_PORT=18084` y `APP_ORIGIN=http://localhost:18084` en `.env.firebase`. Ejecuta `docker compose --env-file .env.firebase up --build -d --wait` y abre `http://localhost:18084`.
4. Registra una cuenta de prueba con correo y contraseña. Crea una tarea, abre el perfil, cierra la sesión y comprueba que `/panel` exige volver a ingresar. Comprueba el correo de recuperación con esa cuenta. Para verificar roles, añade `--env-file .env.firebase` a los comandos de administración del README.
5. Pulsa **Continuar con Google** y completa el acceso con una cuenta de prueba. Confirma que se abre **Mi panel** y que **Mi perfil** muestra **Google** como método de acceso. Registra ese resultado para CP16.
6. Guarda la pantalla de **Mi perfil** con el método **Google** en `docs/screenshots/13-inicio-sesion-google.png` y el panel posterior en `docs/screenshots/14-dashboard-google.png`. Si la sección **Authentication → Users** de Firebase Console muestra exclusivamente datos de prueba aptos para publicar, guarda también `docs/screenshots/15-firebase-authentication-real.png`. Excluye correos, nombres o identificadores personales del encuadre.

## Publicación desde PowerShell

Abre PowerShell en la raíz del proyecto con una cuenta que pueda escribir en `.git` y que tenga acceso de publicación al repositorio. Ejecuta los bloques en orden y detente si algún comando devuelve un error.

```powershell
git status --short
git remote -v
git branch --show-current
git var GIT_AUTHOR_IDENT
git ls-remote origin
git ls-files --others --exclude-standard
node scripts/check-publication.mjs
```

Comprueba que la rama es `main` y que el remoto `origin` apunta a `https://github.com/MartinCordero7/Distribuidas_Autenticacion_Practica.git`. Revisa la identidad de autor antes de continuar.

```powershell
git add -- .gitignore .gitattributes package.json package-lock.json backend/package.json backend/tsconfig.json backend/src backend/migrations backend/scripts frontend/package.json frontend/tsconfig.json frontend/index.html frontend/src firebase/package.json
git diff --cached --stat
git diff --cached --check
git status --short
git commit -m "Implementa SecureTask con Firebase Authentication"

git add -- .dockerignore .env.example compose.yaml compose.emulator.yaml backend/Dockerfile frontend/Dockerfile frontend/nginx.conf firebase/Dockerfile firebase/firebase.json
git diff --cached --stat
git diff --cached --check
git status --short
git commit -m "Configura Docker Compose y Firebase Authentication Emulator"

git add -- backend/tests frontend/tests tests scripts playwright.config.ts vitest.config.mts
git diff --cached --stat
git diff --cached --check
git status --short
git commit -m "Agrega pruebas de autenticación, roles y persistencia"

git add -- README.md docs
node scripts/check-publication.mjs --staged
git diff --cached --stat
git diff --cached --check
git status --short
git commit -m "Documenta la entrega y sus evidencias de funcionamiento"
```

```powershell
git push -u origin main
git rev-parse HEAD
git ls-remote origin refs/heads/main
git status --short
```

Los dos identificadores de commit deben coincidir y `git status --short` debe quedar vacío. Abre el [repositorio de entrega](https://github.com/MartinCordero7/Distribuidas_Autenticacion_Practica) sin iniciar sesión y comprueba el README, las capturas y la visibilidad pública.

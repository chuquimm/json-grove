# json-grove

[![CI](https://github.com/chuquimm/json-grove/actions/workflows/ci.yml/badge.svg)](https://github.com/chuquimm/json-grove/actions/workflows/ci.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/chuquimm/json-grove/badge)](https://scorecard.dev/viewer/?uri=github.com/chuquimm/json-grove)

[English](README.md)

Un explorador y editor local-first de JSON y JSONL que se abre directamente desde la terminal.

`json-grove` inspecciona, filtra y edita archivos `.json` y `.jsonl` en tu máquina mediante una interfaz web local: sin subidas a la nube, sin telemetría y sin contenido remoto.

## Instalación

Requiere Node.js >= 26.14.0.

```bash
npm i -g json-grove
```

O con pnpm:

```bash
pnpm add -g json-grove
```

## Uso

Abre un archivo o carpeta desde la terminal con `jgrove` (alias: `json-grove`):

```bash
# Abrir un archivo JSON o JSONL
jgrove file.json

# Abrir una carpeta (usa el directorio actual si se omite)
jgrove ./folder

# Forzar un servidor Node local en lugar de Docker
jgrove file.json --local

# Usar un puerto personalizado (por defecto JGROVE_PORT o 47615)
jgrove file.json --port 47620

# Imprimir la URL en lugar de abrir el navegador
jgrove file.json --no-open
```

Si ya hay un servidor activo en el puerto configurado, `jgrove` lo reutiliza. En caso contrario inicia el servicio de Docker si está disponible, o levanta un servidor Node local en segundo plano.

## Docker

`json-grove` puede ejecutarse como un contenedor Docker siempre activo, enlazado únicamente a loopback en `127.0.0.1:47615`.

Cuando Docker Compose está disponible, ejecutar `jgrove` inicia el contenedor automáticamente (salvo que se pase `--local`) y monta `JGROVE_ROOTS` en la misma ruta absoluta dentro del contenedor. También puedes gestionarlo manualmente:

```bash
docker compose up -d
docker compose down
```

El contenedor se ejecuta como el usuario no privilegiado `node` con sistema de archivos raíz en solo lectura, capacidades de Linux eliminadas (`cap_drop: [ALL]`), `no-new-privileges`, límite de PIDs y `healthcheck` en `/api/health`.

## Configuración

| Variable           | Por defecto                                                             | Descripción                                                                                                                       |
| ------------------ | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `JGROVE_ROOTS`     | Directorio de trabajo actual (`$HOME/dev` o `$HOME` en modo CLI Docker) | Lista de directorios raíz permitidos separados por el delimitador de rutas del sistema                                            |
| `JGROVE_PORT`      | `47615`                                                                 | Puerto del servidor HTTP/WebSocket local                                                                                          |
| `JGROVE_POLL`      | `0`                                                                     | Usa `1` para activar sondeo (polling) en la detección de cambios de archivos (útil en Docker en macOS/Windows o volúmenes de red) |
| `JGROVE_MAX_BYTES` | `52428800` (50 MiB)                                                     | Tamaño máximo de archivo permitido para lectura y escritura, en bytes                                                             |

## Modelo de seguridad

`json-grove` está diseñado para inspeccionar archivos JSON locales potencialmente no confiables sin exponer tu sistema de archivos a otras pestañas ni a la red:

- **Solo loopback**: el servidor escucha en `127.0.0.1` (y Docker publica únicamente en `127.0.0.1:47615`), nunca en la red local.
- **Validación de `Host` y `Origin`**: cada petición HTTP y WebSocket debe presentar una cabecera `Host` de loopback para el puerto configurado y, cuando existe, un `Origin` de loopback coincidente, bloqueando DNS rebinding y peticiones cross-origin.
- **Token por sesión en el fragmento de la URL**: la autenticación usa un token aleatorio de 256 bits pasado en el fragmento (`#token=...`), de modo que nunca se envía en rutas HTTP ni cabeceras `Referer`. Las llamadas a la API se autentican con `Authorization: Bearer <token>` y comparación en tiempo constante.
- **Lista blanca de raíces con `realpath`**: cada ruta de archivo o carpeta se valida tanto léxicamente como con `realpath` contra `JGROVE_ROOTS`, bloqueando path traversal y enlaces simbólicos que escapen de las raíces permitidas.
- **Escrituras atómicas con respaldo `.bak`**: antes de sobrescribir un archivo, `json-grove` copia el original a `<archivo>.bak`, escribe el nuevo contenido en un archivo temporal preservando permisos, vacía el búfer y lo renombra atómicamente.
- **Content Security Policy estricta**: las respuestas establecen `default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`, `form-action 'none'`, junto con `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cross-Origin-Resource-Policy: same-origin`, `Cross-Origin-Opener-Policy: same-origin` y `X-Frame-Options: DENY`.
- **Sin telemetría ni contenido remoto**: las fuentes y recursos se empaquetan localmente, no hay CDNs ni analíticas, y los valores JSON se renderizan siempre como texto (nunca como HTML) sin cargar URLs remotas presentes en los datos.

Para reportar vulnerabilidades y consultar el modelo de amenazas completo, revisa [SECURITY.md](SECURITY.md).

## Desarrollo

Las versiones de las herramientas se gestionan con [mise](https://mise.jdx.dev/).

```bash
mise install
pnpm install

# Iniciar el servidor de desarrollo y la interfaz Vite
mise run dev

# Ejecutar lint, typecheck, pruebas unitarias y build
mise run check

# Compilar y ejecutar pruebas end-to-end con Playwright (locales en y es)
mise run e2e
```

Consulta [CONTRIBUTING.md](CONTRIBUTING.md) y [AGENTS.md](AGENTS.md) antes de abrir un pull request.

## Licencia

[MIT](LICENSE) © 2026 Marcos Chuquicondor

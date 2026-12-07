# Práctica individual 4.1 · Aislamiento de procesos

Ejecuta los comandos desde la raíz del repositorio, con PHP 8.5, Docker en modo Linux y las dependencias locales del backend instaladas para la primera comprobación. El endpoint GET /api/health devuelve HTTP 200 y {"status":"ok"}. Comprueba que Laravel responde.

```powershell
Set-Location backend
php artisan serve --host=127.0.0.1 --port=18080
```

Desde otra terminal en la raíz, comprueba la API local y construye la imagen.

```powershell
curl.exe -i http://127.0.0.1:18080/api/health
docker build -f practica-individual-4.1/Dockerfile -t is803-api:v1 backend
```

Para la demostración puedes usar un archivo de configuración temporal con `APP_ENV=local`, `APP_DEBUG=false`, `LOG_CHANNEL=stderr`, `CACHE_STORE=array` y `SESSION_DRIVER=array`. Mantén ese archivo fuera del contexto de construcción. Para operaciones protegidas, proporciona una clave de aplicación y credenciales reales al ejecutar el contenedor mediante el mecanismo de secretos de tu entorno.

```powershell
$envFile = Join-Path $env:TEMP 'is803-41.env'
@('APP_ENV=local','APP_DEBUG=false','LOG_CHANNEL=stderr','CACHE_STORE=array','SESSION_DRIVER=array') |
    Set-Content -LiteralPath $envFile -Encoding ASCII
docker run -d --name is803-api-a --env-file $envFile -p 127.0.0.1:18081:8000 is803-api:v1
docker run -d --name is803-api-b --env-file $envFile -p 127.0.0.1:18082:8000 is803-api:v1
docker ps --filter 'name=is803-api'
curl.exe -i http://127.0.0.1:18081/api/health
curl.exe -i http://127.0.0.1:18082/api/health
docker stop is803-api-a
curl.exe -i --max-time 4 http://127.0.0.1:18081/api/health
curl.exe -i http://127.0.0.1:18082/api/health
docker rm -f is803-api-a is803-api-b
```

El contexto de compilación es `backend`, así que Docker aplica `backend/.dockerignore` y excluye `.env`, archivos de claves, directorios de credenciales y dependencias locales. Composer instala las dependencias bloqueadas en una etapa de compilación. Los dos contenedores comparten la imagen y tienen procesos y puertos publicados separados. Artisan se usa como servidor de laboratorio.


En un entorno con Docker Engine instalado en WSL, ejecuta los comandos de Docker en esa distribución. Las consultas a los puertos publicados se realizan desde Windows cuando WSL reenvía el tráfico local.

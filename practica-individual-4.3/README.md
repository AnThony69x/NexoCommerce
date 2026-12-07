# Práctica individual 4.3 · Cinco componentes

Ejecuta `sh practica-individual-4.3/demo.sh` desde la raíz con Docker Engine y Docker Compose. El script genera una clave temporal en memoria y aprovisiona un proyecto llamado `is80343`. Utiliza un volumen de base de datos del laboratorio y retira sus recursos al terminar.

El cliente comparte la red de entrada con NGINX. El proxy comparte la red API con Laravel. El backend comparte la red de datos con PostgreSQL y con el servidor HTTP de archivos de prueba. Solo el proxy publica un puerto en el anfitrión, `127.0.0.1:18430`.

La demostración valida Compose y NGINX, verifica el HTTP de salud desde el cliente y desde el proxy, confirma la conexión Laravel → PostgreSQL mediante readiness, lee un archivo desde Laravel y prueba que el cliente no puede conectar directamente con la IP de PostgreSQL ni con la IP del backend. El archivo de muestra se monta en solo lectura. El servidor de archivos del laboratorio usa HTTP interno.

El Dockerfile de Laravel se reutiliza desde la práctica 4.1 y construye con el contexto `backend`, sujeto a su `.dockerignore`. No guardes claves reales en Compose. La práctica 4.4 tiene su configuración y sus puertos por separado.

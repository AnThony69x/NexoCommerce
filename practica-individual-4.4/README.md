# Práctica individual 4.4 · Observabilidad y resiliencia

Requiere Windows con PowerShell, curl.exe, PHP compatible con el backend y la extensión pdo_pgsql, las dependencias Composer del backend, PostgreSQL y NGINX. Ejecuta desde la raíz del repositorio, en una terminal nueva.

```powershell
.\practica-individual-4.4\demo.ps1 -Php "C:\ruta\php.exe" -Nginx "C:\ruta\nginx.exe" -PgBin "C:\ruta\PostgreSQL\bin"
```

El script crea un clúster PostgreSQL vacío en el directorio temporal, enlazado a localhost:55584. También usa los puertos locales 18401 y 18402 para Laravel y 18480 para NGINX. El clúster se inicia con autenticación local de laboratorio y no utiliza datos ni credenciales del proyecto.

- Grupo 06: la instancia A recibe tres peticiones a cada sonda por fase. El script detiene y restablece PostgreSQL. Health comprueba que Laravel responde. Readiness ejecuta SELECT 1; si la conexión falla, devuelve 503. El script establece DB_CONNECT_TIMEOUT=2 para limitar la espera al conectar con PostgreSQL. Ambos devuelven el UUID de correlación y la instancia.
- Grupo 07: se comprueba la sintaxis con nginx -t. El proxy recibe diez solicitudes por fase, con ambas instancias disponibles, solo B disponible y finalmente con A restaurada. Sus registros distinguen el HTTP final de los estados intermedios de upstream.

El archivo evidencia.json incluye la salida de curl, los registros correlacionados y las transiciones observadas. Se guarda junto con los logs en el directorio temporal anunciado por el script. Los servicios de laboratorio se detienen al terminar.

La política de reintentos solo se aplica a las sondas GET del laboratorio. Para operaciones que cambian estado, un reintento puede duplicar efectos si el primer servidor completó la operación antes de perderse su respuesta.

# Dulces Aesca · Android

La app abre el frontend React de `frontend-web` en un WebView. El catálogo, la cuenta, la personalización, el carrito, el checkout y los pedidos usan los mismos componentes y servicios Axios que el navegador. Laravel sigue atendiendo las solicitudes bajo `/api/v1`.

## Desarrollo

1. En `frontend-web`, instala las dependencias e inicia Vite en modo Android:

   ```powershell
   npm install
   npm run dev -- --mode android --host 0.0.0.0
   ```

   Crea un archivo local `.env.android` con `VITE_API_URL=/api/v1`; este archivo no se versiona. Configura `API_PROXY_TARGET` en un archivo `.env.local` ignorado por Git o en la terminal antes de iniciar Vite. Vite reenvía esas peticiones al backend indicado; no hay un servidor remoto predeterminado. Usa la URL del servidor sin el sufijo `/api/v1`:

   ```powershell
   $env:API_PROXY_TARGET = 'http://127.0.0.1:8001'
   npm run dev -- --mode android --host 0.0.0.0
   ```

   Desde la máquina que ejecuta Vite, comprueba que `http://localhost:5173/api/v1/salud` responde y que `http://localhost:5173/catalogo` carga productos.

2. Abre `app-movil` en Android Studio. Usa el Gradle Wrapper, JDK 17 o 21, Android SDK Platform 35 y Build Tools 35.0.0.
3. En el emulador Android, la compilación debug abre `http://10.0.2.2:5173/` por defecto. Para un teléfono físico, conecta el equipo y el teléfono a la misma red Wi-Fi y agrega la IP LAN del equipo que ejecuta Vite a `app-movil/local.properties`, conservando `sdk.dir`:

   ```properties
   WEB_URL=http://<IP_LOCAL>:5173/
   ```

   Verifica desde el navegador del teléfono que la URL de Vite abre. Si falla, comprueba la red y el acceso al puerto 5173. Sincroniza Gradle y ejecuta la configuración `app`.

```powershell
.\gradlew.bat :app:assembleDebug :app:testDebugUnitTest
```

## Distribución

Si el servidor del frontend reenvía `/api/v1` a Laravel, compila desde `frontend-web` con `npm run build -- --mode android`. Si Laravel usa otro origen, define su URL completa en `VITE_API_URL`, compila con `npm run build` y agrega el origen HTTPS del frontend a la configuración CORS del backend. Sirve `frontend-web/dist` por HTTPS y configura el servidor para entregar `index.html` en las rutas de React.

Define `WEB_URL=https://tu-tienda.example/` en `local.properties` o mediante `-PWEB_URL=https://tu-tienda.example/` al compilar release. Usa la URL HTTPS definitiva de la tienda. HTTP está habilitado en debug. El APK release requiere firma y la tienda debe estar disponible en red al usarlo.

`API_URL` y las pruebas de `ApiClient` pertenecen al cliente Compose anterior. La app que se abre desde el launcher usa `WEB_URL`, y la configuración `VITE_API_URL` del frontend determina su conexión a Laravel.

Contrato de integración [guía web/móvil](../docs/04-api/guia-integracion-web-movil.md).

# Backend 2 — Debian 13

## Identificación

- Máquina virtual: Debian_13_Backend2.
- Hostname: backend2.
- Dirección Tailscale: 100.125.123.80.
- HTTPS privado: https://backend2.tail364ad0.ts.net.
- Acceso SSH local mediante NAT: puerto 2226.
- Sistema operativo: Debian 13 Trixie.
- Commit validado: 714050b05535deb50591eb7ec89cd74abc21e243.

## Aprovisionamiento

El segundo backend se obtuvo mediante una clonación de
Backend 1, regenerando las identidades independientes:

- Hostname y resolución local.
- Machine ID.
- Claves de host SSH.
- Identidad y estado de Tailscale.

La identidad Tailscale de Backend 1 no fue revocada.

## Configuración compartida

Backend 2 utiliza las configuraciones de ../backend/:

- Nginx.
- PHP 8.5 FPM.
- OPcache.
- Servicio y temporizador systemd para CD.
- Permisos sudoers específicos.

Ambos nodos utilizan PostgreSQL y SFTP compartidos.
La APP_KEY coincide en ambos servidores.

## Exposición privada

El servidor HTTP escucha en 127.0.0.1:8000.

Tailscale Serve proporciona HTTPS privado:

    sudo tailscale serve --bg http://127.0.0.1:8000

Backend 2 no utiliza Tailscale Funnel.

## Despliegue continuo

    sudo systemctl enable --now nexocommerce-deploy.timer

El temporizador realiza una comprobación aproximadamente
cinco minutos después de finalizar la ejecución anterior.

La primera ejecución posterior a la activación finalizó
correctamente, sin actualizaciones disponibles.

SHA-256 del script CD validado:

81deb4593f463ccf83a61689eb93dff8fcc1fe1b50fc1b5e667b7dfbb5a4efb1

## Balanceo

HAProxy distribuye solicitudes mediante Round Robin
con pesos iguales y verificación TLS individual.

El nodo se reincorpora automáticamente al balanceador
después de superar las comprobaciones de salud.

## Limitaciones

- Caché Laravel local por nodo.
- Despliegues independientes, sin coordinación central.
- Health check /up sin comprobación integral de dependencias.
- Conectividad directa o DERP dependiente de la red.
- PostgreSQL y SFTP siguen siendo servicios compartidos
  sin redundancia demostrada.

No se incluyen credenciales, claves privadas ni archivos .env.

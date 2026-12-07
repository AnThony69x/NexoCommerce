# Registro de aplicación y reversión: corrección printf del deploy backend

La aplicación manual ya fue reportada el 2026-12-06 a las 23:15:39 Ecuador. La guía se conserva para trazabilidad y una eventual reversión; no repetir la aplicación. Los resultados reportados incluyen pausa/reactivación timer, flock exclusivo, ausencia de pending, respaldo, sustitución atómica, bash -n, hash posterior y health check local exitosos. La ejecución automática posterior fue exitosa (Result=success, ExecMainStatus=0). El despliegue de commit nuevo y rollback real siguen pendientes.

Comandos usados como procedimiento de referencia (no ejecutar de nuevo sin autorización). En la aplicación manual se respaldó el original en `/home/user/.local/bin/nexocommerce-deploy.sh.backup.20261207T041539Z`:

```bash
scp -o 'ProxyJump=user@127.0.0.1:2222' \
  infra/debian/backend/proposed/nexocommerce-deploy.sh \
  user@100.102.235.126:/tmp/nexocommerce-deploy.sh.proposed
```

La verificación de integridad debe usar los SHA registrados en `provenance.md`:

```bash
set -eu
script=/home/user/.local/bin/nexocommerce-deploy.sh
stamp=$(date -u +%Y%m%dT%H%M%SZ)
install -m 700 -o user -g user "$script" "$script.backup.$stamp"
sha256sum "$script" "$script.backup.$stamp" /tmp/nexocommerce-deploy.sh.proposed
bash -n /tmp/nexocommerce-deploy.sh.proposed
```

Verificar el diff antes de sustituirlo; debe contener únicamente los dos formatos `printf` documentados. Instalar atómicamente conservando usuario y modo:

```bash
install -m 700 -o user -g user /tmp/nexocommerce-deploy.sh.proposed "$script.new"
bash -n "$script.new"
cmp -s "$script.new" /tmp/nexocommerce-deploy.sh.proposed
mv -T "$script.new" "$script"
```

Reversión manual si la revisión posterior detecta un problema:

```bash
install -m 700 -o user -g user "$script.backup.<UTC_STAMP>" "$script.rollback"
mv -T "$script.rollback" "$script"
bash -n "$script"
```

Para revertir, usar el respaldo exacto indicado arriba (y verificar que existe y conserva el hash esperado); el bloque de reversión abajo es orientativo. La corrección no recupera automáticamente una transacción vieja malformada. Inspeccionar el marker existente antes de ejecutar un despliegue y preservar copia; no borrar ni editar `pending-deploy` a ciegas. Tras un cambio autorizado, observar la siguiente ejecución del oneshot y revisar resultado/health check. No se ejecutaron comandos de aplicación ni reversión durante esta actualización documental.

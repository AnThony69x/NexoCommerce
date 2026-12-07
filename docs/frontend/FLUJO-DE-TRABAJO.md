# Flujo de trabajo del frontend (UI/UX y lógica)

Acordado entre las dos personas para trabajar en paralelo, con menos rondas de revisión dentro de los PR. Complementa a `README-tienda.md` y `README-admin.md`.

## 1. Reparto por especialidad y ramas

> **Vigente desde el 2026-12-07.** Hasta esa fecha el trabajo se repartió por zonas (A: tienda del cliente; B: administración y cuenta). Para la etapa final se reparte por especialidad, sobre todo el frontend. Los PR abiertos no cambian y no se pierde ningún avance.

| Persona | Responsabilidad | Incluye |
|---|---|---|
| **UI/UX y parte visual** | La capa visual de **toda** la aplicación (tienda y administración) | Diseño responsivo, componentes visuales, estilos, animaciones, accesibilidad visual, consistencia de interfaces, Lighthouse y rendimiento visual |
| **Lógica de negocio e integración** | Todo lo funcional | Validaciones, contratos de la API, servicios y hooks, estados y permisos, formularios, manejo de errores, pruebas funcionales, integración con el backend, WebSockets, infraestructura y CI/CD |

**Frontera entre ambas:** UI/UX edita JSX, clases, estilos, animaciones y accesibilidad visual; no toca hooks, servicios, validaciones, manejadores de envío ni contratos. Lógica no edita estilos ni la estructura visual. Cuando un componente mezcle ambas cosas se separa **de forma progresiva** en un hook (lógica) y un componente visual (presentación), y **se acuerda antes** quién lo separa, para no modificar el mismo archivo a la vez.

**Orden de trabajo en el panel administrativo:** la parte visual del panel empieza cuando los PR funcionales de administración (V1 a V4) estén integrados, para no generar conflictos sobre los mismos archivos.

- Ambas personas trabajan en ramas independientes `frontend-web/<tema>`, creadas desde `feat/desarrollo`. El nombre debe empezar por `frontend-web/` para que el CI corra en cada push.
- Si algo **compartido** (`index.html`, `index.css`, `AppRouter.tsx`, `package.json`, `components/common/`, `services/api.ts`, `utils/validaciones/`) o un archivo **cuya lógica o cuya capa visual es del otro** necesita cambiar, **se coordina antes de implementarlo**: se avisa, se acuerda quién lo hace y se hace en una rama aparte, con el cambio mínimo.
- `feat/desarrollo` es la rama de integración. A `main` solo llega código terminado, con CI en verde y la revisión del otro.

## 2. Pasos de cada cambio

1. **Implementar** en una rama independiente, con cambios pequeños y frecuentes.
2. **Verificar en local** desde `frontend-web/`: `npx tsc -b`, `npm run lint`, `npm run test`, `npm run build` y las pruebas funcionales que correspondan (por ejemplo, contra el backend local).
3. **Autorrevisión** con Codex o Claude antes de publicar: leer el propio diff buscando errores, mensajes inseguros, estados no cubiertos y archivos que no deberían tocarse.
4. **Publicar la rama sin abrir todavía el PR.** El CI corre por push a las ramas `frontend-web/**`.
5. **El otro revisa el diff** con la vista de comparación de GitHub: `https://github.com/AnThony69x/NexoCommerce/compare/feat/desarrollo...frontend-web/<tema>`.
6. **Corregir los hallazgos que bloquean** (ver sección 3) en la misma rama.
7. **Abrir el PR definitivo** hacia `feat/desarrollo`, comprobar que el CI pasa y pedir la **aprobación formal en GitHub** (Files changed, Review changes, Approve). **El autor integra su propio PR** después de recibirla.

## 3. Cómo se clasifican los hallazgos

| Nivel | Qué es | Qué se hace |
|---|---|---|
| **P0** | Rompe la app, expone datos o falla la seguridad | Bloquea: se corrige antes de integrar |
| **P1** | Error reproducible o incumple un requisito acordado | Bloquea: se corrige antes de integrar |
| **P2** | Mejora o riesgo menor, no bloqueante | Se documenta como pendiente para una mejora posterior |
| **P3** | Detalle menor (nombre, comentario, estilo) | Se documenta; se corrige si es barato |

Un P2 o P3 pasa a bloquear si **incumple un requisito acordado** (por ejemplo, una regla del acuerdo de validaciones).

## 4. Mantener las ramas al día

- **Al empezar cada jornada**, cada uno trae `feat/desarrollo` a su rama (`git fetch origin` y `git merge origin/feat/desarrollo`), para que los conflictos sean pequeños.
- **Mantener los cambios pequeños:** un tema por rama y un PR por tema. Un PR grande tarda más en revisarse y es más difícil de corregir.
- Si un PR lleva a otro (por ejemplo, un núcleo compartido y su adopción), el primero se integra antes y el segundo se actualiza sobre `feat/desarrollo`.

## 5. Reglas que se mantienen

- Los commits y las descripciones de PR **no llevan atribución a herramientas** (sin `Co-Authored-By` ni "Generated with…").
- No se suben credenciales, `.env` ni datos de producción. El desarrollo local usa `docker-compose.local.yml` y credenciales propias (ver el README de la raíz).
- Las reglas de validación y el manejo de errores salen de `utils/validaciones/` (ver `ACUERDO-VALIDACIONES.md` y `GUIA-VALIDACIONES.md`); no se escriben a mano en cada pantalla.

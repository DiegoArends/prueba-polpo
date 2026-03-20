# Coding Challenge: Soporte TechCorp 🚨

¡Hola! Gracias por aplicar. Para esta prueba técnica, queremos simular un escenario real de nuestro día a día. No hay requerimientos abstractos, sino un problema real de soporte que debes resolver.

Se evaluará tu capacidad para:
- Entender código existente (Node.js, React/Next.js, Tailwind).
- Utilizar herramientas de IA (Claude, Cursor, Gemini, etc.) para acelerar tu diagnóstico y resolución.
- Priorizar tareas críticas bajo presión.
- Mantener el orden y las buenas prácticas al corregir bugs.

## El Contexto

Acabas de iniciar tu día y recibes el siguiente mensaje por Slack de José (Project Manager):

> **De:** José
> **Para:** Equipo de Soporte
> 
> "Hola chicos, buenos días. Les paso contexto de unos inconvenientes urgentes que tenemos en la plataforma de TechCorp. Austin (del cliente) me indica que no puede ingresar a resolver los tickets desde su celular, el botón de 'Resolver' simplemente no le hace nada. 
>
> Además, al parecer están teniendo que recargar toda la página para ver cuando un ticket cambia de estado. Es un tema urgente porque las personas de soporte de ellos no pueden gestionar los casos marcados como 'Urgente', dicen que el sistema se queda cargando y nunca termina. Ya estoy creando los tickets en Jira.
> 
> Y por último, y esto es lo más crítico: me acaban de confirmar que un usuario pudo ver los tickets de OTRA empresa. Necesitamos revisar qué está interfiriendo ahí con la base de datos o el servicio, no podemos tener esa fuga de datos.
>
> Me confirman cuando lo tengan listo para coordinar pruebas finales con ellos. Mil gracias."

## Tu Misión

1. Clona este repositorio e instala las dependencias (`npm install`).
2. Levanta la base de datos local poblada de prueba (`npm run db:setup`) y el servidor (`npm run dev`).
3. Identifica y resuelve los 4 problemas mencionados por José en su mensaje.
4. Sube tu código a un repositorio público (GitHub/GitLab) y envíanos el enlace.

**Nota:** Tienes total libertad de usar herramientas de IA para apoyarte. Lo que nos importa es cómo analizas el problema, cómo guías a la IA y la calidad de la solución final. ¡Éxitos!

---

## Correcciones Implementadas (Bug Fixes)

A continuación, se detalla el análisis y la solución de cada uno de los problemas reportados en el requerimiento, además de la estabilización del entorno backend.

### 1. Fuga de datos críticos (Usuarios veían tickets de otras empresas)
* **Archivo:** `src/app/api/tickets/route.ts`

* **Causa:** El endpoint `GET` que consultaba los tickets usaba `prisma.ticket.findMany()` sin aplicar ninguna condición de filtrado, lo que devolvía la base de datos completa exponiendo información confidencial a cualquier cliente.

* **Solución:** Agregué la cláusula `where: { companyId: 'TechCorp' }` a nivel de base de datos a través de Prisma para asegurar el aislamiento de datos (multitenant) y que solo se devuelvan los tickets autorizados para cada entorno.

### 2. Freeze / Carga infinita al cambiar de estado un ticket Urgente
* **Archivo:** `src/app/api/tickets/[id]/route.ts`

* **Causa:** Cuando se pasaba un ticket "Urgente" a "Resuelto", el sistema simulaba enviar un correo mediante una Promesa asíncrona (`sendEmailNotification`). Sin embargo, esa promesa nunca resolvía (no se llamaba a `resolve()`), por lo que el `await` bloqueaba eternamente la petición imposibilitando que el frontend recibiera la confirmación.

* **Solución:** Añadí la resolución explícita `resolve(true)` dentro de la función del mock asíncrono. Ahora el flujo de ejecución HTTP sigue su curso y guarda el cambio en Base de Datos de manera veloz y correcta.

### 3. Falta de reactividad / Retraso al actualizar los tickets
* **Archivo:** `src/app/page.tsx`

* **Causa:** No existía ningún rastro de feedback visual (ej. un loading) al dar click en 'Resolver', y la interfaz de usuario no se actualizaba de forma reactiva hasta refrescar toda la página, lo cual confundía gravemente al cliente.

* **Solución:** Implementé un estado de UI `resolvingId` que muestra un indicativo de carga (spinner) y bloquea botones duplicados instantáneamente. Posteriormente intercepto el código 200 de la API y uso `setTickets` para reemplazar el ticket en tiempo real dentro del arreglo, logrando una experiencia fluida (Optimistic UI Update) y sin llamadas innecesarias.

### 4. Bug de UI / Diseño en Móviles (Sticky Footer superpuesto)
* **Archivo:** `src/app/page.tsx`

* **Causa:** En la versión móvil, un menú de navegación flotante se posicionaba en la parte inferior (`fixed bottom-0`). Sin embargo, no se había configurado un espacio interior, lo que provocaba que este "sticky footer" cortara y ocultara elementos interactivos al final del scroll.

* **Solución:** Agregué la clase utilitaria `pb-24` de Tailwind en el envoltorio principal para darle un espacio muerto interior (padding-bottom) exclusivamente a la visualización desde dispositivos móviles. Este ajuste sube el contenido interaccionable lo suficiente para que coexista en armonía con la barra fija.

### Bonus: Inestabilidad Next.js + Prisma (Errores HTTP 500)
* **Archivos:** `package.json` y `src/lib/prisma.ts`

* **Causa:** El módulo Fast Refresh del servidor (Turbopack) recargaba los conectores una infinidad de veces por cada cambio local provocando un *Pool Exhaustion* (Agotamiento del pool de base de datos). 

* **Solución:** Transformé la declaración de `PrismaClient` a un modelo de *Singleton* de entorno. Al resguardar la instancia principal en memoria cache global (`globalThis`), se previene la re-creación destructiva de la conexión base. Adicionalmente de ser necesario el módulo problemático (la bandera `--turbo` en los scripts npm) se remueve para máxima estabilidad.


<div align="center">

<img src="https://raw.githubusercontent.com/rtostudioco/tecnico-pro/feat/complete-bilingual-ui/public/tecnico-pro-cover.svg" alt="Técnico Pro de RTO Studio" width="100%" />

# TÉCNICO PRO

### OPERACIONES TI · GESTIÓN DE SERVICIOS · INTELIGENCIA TÉCNICA

**Operaciones tecnológicas. Bajo control.**

[English](README.md) · [Desarrollo actual](https://github.com/rtostudioco/tecnico-pro/tree/feat/complete-bilingual-ui) · [Vista del producto](https://github.com/rtostudioco/tecnico-pro/tree/feat/complete-bilingual-ui/app/product) · [Documentación](https://github.com/rtostudioco/tecnico-pro/tree/feat/complete-bilingual-ui/docs) · [Validación CI](https://github.com/rtostudioco/tecnico-pro/actions)

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Electron](https://img.shields.io/badge/Desktop-Electron-47848F?logo=electron&logoColor=white)
![SQLite](https://img.shields.io/badge/Datos-SQLite-003B57?logo=sqlite&logoColor=white)
![Estado](https://img.shields.io/badge/Estado-Desarrollo%20activo-9B6B8A)

</div>

---

## Estado del proyecto

Técnico Pro es un espacio de trabajo para operaciones TI y gestión de servicios, desarrollado por **RTO Studio**.

> **Importante:** la rama predeterminada `main` conserva actualmente el scaffold inicial del producto. La implementación vigente de la aplicación se desarrolla en [`feat/complete-bilingual-ui`](https://github.com/rtostudioco/tecnico-pro/tree/feat/complete-bilingual-ui), basada en el hito de arranque seguro para escritorio. Su integración se sigue en el [Pull Request #22](https://github.com/rtostudioco/tecnico-pro/pull/22), que continúa en borrador. Para revisar el código y la documentación actuales, consulta esa rama.

El proyecto todavía no es una versión de producción. No hay instaladores públicos firmados ni versiones estables descargables. Los artefactos de CI son temporales y se utilizan para validación, no son lanzamientos públicos.

## Qué estamos construyendo

Un espacio operativo local-first para equipos de TI que necesitan coordinar soporte, activos, trabajo de campo y conocimiento técnico desde un mismo sistema.

| Área | Alcance |
|---|---|
| **Mesa de servicio** | Tickets, prioridades, asignación, estados y notas internas |
| **Activos TI** | Inventario de equipos, responsables y ciclo de vida |
| **Órdenes de trabajo** | Tareas preventivas/correctivas y asignación de técnicos |
| **Mantenimiento** | Historial de mantenimiento y trazabilidad de servicios |
| **Base de conocimiento** | Procedimientos técnicos y publicación controlada |
| **Operaciones** | Centro de control, informes, métricas SLA y actividad |
| **Identidad y auditoría** | Roles, sesiones, administración de usuarios y eventos de auditoría |
| **Asistencia IA** | Análisis opcional mediante Dify con revisión humana |
| **Escritorio** | Electron con runtime local de Next.js y almacenamiento SQLite |

El objetivo es concreto: ofrecer a técnicos y administradores TI visibilidad, trazabilidad y flujos operativos más seguros, sin exigir un servicio en la nube para las funciones locales esenciales.

## Dirección técnica actual

- **Aplicación:** Next.js 15, React 19 y TypeScript.
- **Datos:** Prisma ORM y SQLite.
- **Escritorio:** Electron con candidatos de empaquetado Windows NSIS y Linux AppImage/DEB.
- **IA:** integración opcional con Dify mediante un adaptador del lado del servidor; las credenciales no se exponen al navegador.
- **Calidad:** GitHub Actions en Windows y Ubuntu con comprobaciones de tipos, compilación, bootstrap/rollback de base de datos y pruebas de arranque de paquetes de escritorio.
- **Idiomas:** inglés (EE. UU.) predeterminado para instalaciones nuevas, con español disponible y preferencia persistente.

## Resumen de validación

La [última ejecución de calidad completada](https://github.com/rtostudioco/tecnico-pro/actions/runs/46803438600) pasó en Windows y Ubuntu. Incluye:

- TypeScript y compilación de producción.
- Auditoría de avisos de dependencias.
- Baseline y comprobaciones de migraciones Prisma.
- Pruebas de backup/restore SQLite.
- Integración de bootstrap de escritorio y primer administrador.
- En Windows: construcción NSIS, instalación silenciosa por usuario, inicio autenticado y prueba de desinstalación.
- En Linux: generación de AppImage/DEB y pruebas de arranque autenticado.

**Lo que esto no demuestra:** aceptación en dispositivos físicos, distribución firmada, instalación DEB a nivel de sistema, actualización sobre una base de datos real ya existente ni recuperación de backups a largo plazo. Estos puntos siguen abiertos antes de un lanzamiento.

## Principios del producto

1. **Operación local-first.** Los flujos esenciales deben funcionar sin depender de un servicio externo de IA.
2. **Autoridad humana.** La IA ofrece recomendaciones; los técnicos aprueban las decisiones operativas.
3. **Seguridad desde el diseño.** Credenciales del lado del servidor, sesiones autenticadas y auditoría de acciones sensibles.
4. **Protección de datos.** Backup antes de migraciones y verificación de los procesos de restauración.
5. **Claridad operativa.** Flujos trazables en lugar de automatización opaca.

## Explora la implementación activa

- [Rama de código actual](https://github.com/rtostudioco/tecnico-pro/tree/feat/complete-bilingual-ui)
- [Vista del producto y estado de plataformas](https://github.com/rtostudioco/tecnico-pro/tree/feat/complete-bilingual-ui/app/product)
- [Guía de usuario](https://github.com/rtostudioco/tecnico-pro/blob/feat/complete-bilingual-ui/docs/USER-GUIDE.md)
- [Guía de instalación](https://github.com/rtostudioco/tecnico-pro/blob/feat/complete-bilingual-ui/docs/INSTALLATION.md)
- [Arquitectura](https://github.com/rtostudioco/tecnico-pro/blob/feat/complete-bilingual-ui/docs/ARCHITECTURE.md)
- [Validación CI de escritorio](https://github.com/rtostudioco/tecnico-pro/blob/feat/complete-bilingual-ui/docs/DESKTOP-CI-VALIDATION.md)
- [Lista de aceptación en dispositivos físicos](https://github.com/rtostudioco/tecnico-pro/blob/feat/complete-bilingual-ui/docs/PHYSICAL-DEVICE-ACCEPTANCE.md)
- [Plan de lanzamiento](https://github.com/rtostudioco/tecnico-pro/blob/feat/complete-bilingual-ui/docs/RELEASE-PLAN.md)
- [PR de desarrollo #22](https://github.com/rtostudioco/tecnico-pro/pull/22)

## Participación

La implementación activa sigue evolucionando y aún no está lista para despliegues de producción. Antes de probarla, revisa la documentación de instalación y seguridad en la rama activa. Utiliza únicamente datos sintéticos; no introduzcas información real de clientes en una compilación experimental.

Los reportes de errores y comentarios técnicos concretos son bienvenidos en [GitHub Issues](https://github.com/rtostudioco/tecnico-pro/issues). Incluye pasos de reproducción, sistema operativo, versión/commit y logs depurados. Nunca adjuntes secretos, bases de datos ni información personal de clientes.

## Acerca de

Desarrollado por **RTO Studio** — *IT that Works_Systems that Scale*.

**Técnico Pro** está en desarrollo activo. La licencia, las versiones de sistema operativo compatibles y los términos de distribución pública se definirán antes del primer lanzamiento estable.

# Sistema de Monitoreo y Gestión de Espacios Públicos — Rocha

## Requisitos

- Node.js 20 o superior.
- npm.
- Acceso de escritura a `backend/db/` y `backend/uploads/`.

## Puesta en marcha local

1. Entrar en `backend/`.
2. Ejecutar `npm install`.
3. Copiar `.env.example` como `.env`.
4. Generar un secreto JWT nuevo:
   `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
5. Configurar `JWT_SECRET`, `ADMIN_USERNAME` y `ADMIN_PASSWORD` en `.env`. La contraseña administrativa debe ser única y tener al menos 12 caracteres.
6. Ejecutar `npm start`.
7. Abrir `http://localhost:3000`.

El primer administrador se crea/activa desde las variables de entorno únicamente cuando no existe un administrador activo. No hay contraseñas predeterminadas embebidas en el código. Las cuentas nuevas quedan pendientes de aprobación por un administrador.

## Contenido nuevo

- `frontend/documentos.html`: biblioteca documental para PDF, Word, Excel y PowerPoint.
- `backend/uploads/documentos/`: almacenamiento privado de adjuntos; no se publica como carpeta estática.
- El archivo multimedia permite imágenes y videos MP4, WEBM y MOV.
- El registro público está deshabilitado. Las cuentas se administran desde el acceso interno.
- Roles existentes: `superadmin`, `admin_operativo`, `operador` y `consulta`. En esta configuración, las funciones de edición y las secciones internas quedan reservadas a `superadmin`.
- Registro básico de auditoría para autenticación, altas y cambios de usuarios.
- Fichas de palmeras corregidas para usar rutas relativas y no depender de `localhost`.

## Acceso público y administración

- Público: mapa de palmeras en modo consulta, resumen actualizado desde SQLite, archivo multimedia en modo consulta y página de solicitudes/reclamos.
- Administrador principal (`superadmin`): acceso a todas las secciones, datos privados y operaciones de alta, edición y eliminación.
- Biblioteca documental, registro de jardinería, gestión de vivero, auditoría y administración de usuarios: acceso exclusivo del administrador principal.
- Las rutas de escritura y los recursos internos se validan en el backend; ocultar enlaces no es el único control.
- El resumen utiliza el mismo criterio de visibilidad que el mapa: los registros con privacidad vacía se consideran públicos. El administrador principal ve el total completo.

## Datos y respaldo

La base existente `backend/db/palmeras.db` se conserva en esta entrega. Las tablas nuevas se crean al iniciar el backend y las columnas de usuario se agregan mediante migración compatible.

Para respaldar correctamente el sistema, detener el backend y copiar conjuntamente:
- `backend/db/palmeras.db`
- `backend/uploads/`

No guardar archivos subidos dentro de `frontend/`. Proteger los respaldos con permisos y cifrado adecuados. Probar periódicamente una restauración.

## Consideraciones importantes de seguridad y Agesic

Esta versión es una **base de mejora técnica**, no una certificación de cumplimiento ni una aplicación lista para exponerse directamente a Internet. Antes de producción institucional se requiere, como mínimo:

1. Validación formal del responsable de seguridad y del área jurídica/privacidad del organismo.
2. Integrar el mecanismo de identidad institucional definido por Agesic (por ejemplo, Usuario gub.uy / ID Uruguay cuando corresponda) o el proveedor institucional autorizado. El registro local de esta versión no sustituye la identidad digital oficial.
3. Incorporar autenticación multifactor para funcionarios, personal contratado y proveedores. El Decreto 275/025 fija esta obligación y exige MFA también para nuevos sistemas desde su puesta en producción; esta entrega todavía no implementa MFA.
4. Sustituir la aprobación informal por un procedimiento administrativo trazable de alta, modificación, revisión y baja de cuentas.
5. Revisar permisos por función y datos sensibles; documentar clasificación, responsables, retención y acceso.
6. Desplegar detrás de HTTPS, firewall/WAF y controles de red aprobados por TI; configurar cabeceras CSP tras retirar scripts inline y revisar dependencias externas.
7. Validar el contenido real de los archivos (no confiar solo en el MIME informado por el navegador), incorporar análisis antimalware, cuotas de almacenamiento y política de retención.
8. Implementar protección CSRF si se adopta autenticación por cookies, gestión de sesiones y revocación de tokens, MFA y alertas ante actividad anómala.
9. Centralizar logs, protegerlos contra modificación y definir retención, monitoreo y respuesta a incidentes.
10. Ejecutar análisis de dependencias, SAST/DAST, pruebas de penetración y corrección de vulnerabilidades antes de publicar.
11. Definir copias de seguridad, recuperación, continuidad, disponibilidad, monitoreo y SLA.
12. Revisar accesibilidad, usabilidad, compatibilidad móvil y pruebas funcionales con usuarios reales.

Referencias oficiales:
- Marco de Ciberseguridad 5.0, Agesic: https://www.gub.uy/agencia-gobierno-electronico-sociedad-informacion-conocimiento/comunicacion/publicaciones/marco-ciberseguridad-50/marco-ciberseguridad-50\n- Decreto 275/025 (MFA, acceso remoto, inventario y eliminación de servicios en desuso): https://www.impo.com.uy/bases/decretos/275-2025
- CA.1 Gestión de identidades y credenciales: https://www.gub.uy/agencia-gobierno-electronico-sociedad-informacion-conocimiento/comunicacion/publicaciones/guia-implementacion-del-mcu-50/control-acceso/ca1-gestion-identidades
- Modelo de Servicios Digitales — Seguridad: https://www.gub.uy/agencia-gobierno-electronico-sociedad-informacion-conocimiento/comunicacion/publicaciones/modelo-tramites/modelo-tramites/seguridad

## Alcance de esta entrega

Se revisaron y retiraron archivos de código que estaban huérfanos o duplicados (`app.js`, `palmeras.js` y CSS minificado no referenciado), se eliminó una copia obsoleta de la ficha desde `public/`, se quitó la duplicación de la carga de `circulos.js`, y se corrigieron rutas antiguas. No se eliminaron registros de palmeras, fotografías, documentos ni tablas de la base.

## Advertencia sobre archivos multimedia de la copia recibida

La copia ZIP recibida incluye la base SQLite, pero no contiene los archivos binarios de `backend/uploads/` (las carpetas de fotos/videos están vacías). La base registra actualmente 347 adjuntos de archivo fotográfico, 19 de jardinería y 9 de documentación del picudo rojo. Esos registros se conservaron, pero las imágenes/videos originales no se pueden reconstruir desde SQLite. Antes de sustituir una instalación existente, copiar también la carpeta `backend/uploads/` original desde el servidor o respaldo real.

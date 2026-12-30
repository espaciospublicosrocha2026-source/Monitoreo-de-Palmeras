@@ -0,0 +1,46 @@
# Arquitectura de acceso

## Espacios

- Portal público: `frontend/index.html`. No requiere cuenta.
- Acceso interno: `frontend/acceso.html`.
- Panel de trabajo: `frontend/interno.html`.
- Gestión de cuentas: `frontend/usuarios.html`, exclusiva del rol `superadmin`.
- Auditoría: `frontend/auditoria.html`, exclusiva del rol `superadmin`.

Las páginas de consulta pública consumen endpoints que filtran los datos privados en el backend. La interfaz no es el control de seguridad: las rutas de escritura y administración validan autenticación y rol en el servidor.

## Jerarquía

| Rol | Consulta | Edita registros | Publica documentos | Administra cuentas |
|---|---:|---:|---:|---:|
| `superadmin` | Sí | Sí | Sí | Sí, único rol |
| `admin_operativo` | Sí | Sí | Sí | No |
| `operador` | Sí | Sí | No | No |
| `consulta` | Sí | No | No | No |
| Visitante | Solo información pública | No | No | No |

El sistema impide crear o asignar un segundo `superadmin`. La cuenta principal no puede ser deshabilitada ni modificada desde el endpoint de administración de usuarios.

## Sesiones y cuentas

- Las contraseñas se almacenan con bcrypt.
- El JWT contiene el identificador de usuario, no su rol.
- En cada petición autenticada el backend consulta SQLite para verificar que la cuenta sigue activa y obtener su rol actual. Deshabilitar una cuenta o cambiar su rol aplica inmediatamente.
- Las sesiones duran dos horas.
- El autorregistro está deshabilitado.
- El primer `superadmin` se crea mediante `ADMIN_USERNAME` y `ADMIN_PASSWORD` en el entorno del servidor, solamente si no existe ya uno.

## Visibilidad de la información

- Visitantes: palmeras no privadas y documentos marcados como públicos.
- Usuarios autenticados: información pública e interna.
- Los documentos nuevos son privados por defecto; solo `superadmin` y `admin_operativo` pueden marcarlos como públicos.

## Auditoría

Se registran inicios de sesión, altas/cambios de usuarios y operaciones de escritura autenticadas. El registro se almacena en SQLite; para producción institucional debe centralizarse y protegerse contra alteraciones, con retención definida.

## Pendiente antes de producción

Esta arquitectura no equivale a una certificación de cumplimiento AGESIC. Faltan, entre otros, MFA, integración con identidad institucional si corresponde, análisis antimalware de adjuntos, validación del contenido real de archivos, despliegue HTTPS/WAF, gestión de secretos, pruebas SAST/DAST y penetración, respaldos restaurables y revisión formal de privacidad/accesibilidad.

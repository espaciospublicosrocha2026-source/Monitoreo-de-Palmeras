# Monitoreo de Palmeras — versión demostrativa

Esta carpeta contiene una adaptación estática para GitHub Pages. No requiere usuarios ni contraseñas y no guarda cambios.

## Publicación
1. Subir el contenido de esta carpeta al repositorio GitHub (mantener `frontend` como carpeta publicada o configurar Pages para publicar desde `frontend`).
2. En GitHub: Settings → Pages → Deploy from a branch; seleccionar `main` y la carpeta `/frontend`.
3. Abrir `monitoreoPalmeras.html` desde la URL publicada.

## Datos y privacidad
`frontend/data/demo.json` contiene una instantánea de consulta exportada de la base SQLite. Por tratarse de una web pública, se incluyeron 2.646 palmeras no marcadas como privadas y sus 1.119 intervenciones relacionadas. Se omitieron registros marcados como privados, usuarios, contraseñas y auditoría.

Las imágenes generales que ya estaban en `frontend/assets/img` se conservaron. Los archivos multimedia vinculados a álbumes/documentos no estaban presentes en el ZIP original; sus registros no permiten reconstruir los archivos. Se deberán copiar luego desde la carpeta original de imágenes y ajustar sus rutas.

Esta adaptación es de solo lectura. Algunas herramientas de gestión que dependen del servidor original no pueden operar en GitHub Pages; los intentos de escritura son rechazados.

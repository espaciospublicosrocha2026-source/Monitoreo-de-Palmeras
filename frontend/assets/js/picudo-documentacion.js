// La API se consulta en el mismo origen que sirve la página.
const PICUDO_API = '';

const $ = (id) => document.getElementById(id);
let documentosPicudo = [];
let documentoActual = null;
let modoEdicion = false;
let fotosSeleccionadas = [];
let urlsPreview = [];

const etiquetasTipo = {
  recorrido: 'Recorrido / inspección',
  aplicacion: 'Aplicación de atracticidas',
  tratamiento: 'Tratamiento',
  reunion: 'Reunión / coordinación',
  monitoreo: 'Monitoreo / trampeo',
  comunicacion: 'Comunicación / capacitación',
  otra: 'Otra actuación'
};

function tokenActual() {
  return localStorage.getItem('token');
}

function fechaHoyLocal() {
  const ahora = new Date();
  const ajustada = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000);
  return ajustada.toISOString().slice(0, 10);
}

function fechaLegible(fecha) {
  if (!fecha) return 'Sin fecha';
  const partes = fecha.slice(0, 10).split('-');
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : fecha;
}

function escaparHTML(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (caracter) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[caracter]);
}

async function pedir(url, opciones = {}) {
  const headers = { ...(opciones.headers || {}) };
  if (opciones.body && !(opciones.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  if (opciones.auth) {
    const token = tokenActual();
    if (!token) throw new Error('Para realizar esta acción, primero iniciá sesión.');
    headers.Authorization = `Bearer ${token}`;
  }
  const respuesta = await fetch(`${PICUDO_API}${url}`, { ...opciones, headers });
  const data = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    if (respuesta.status === 401 || respuesta.status === 403) {
      throw new Error('Tu sesión no está activa o venció. Iniciá sesión nuevamente.');
    }
    throw new Error(data.error || 'Ocurrió un error al procesar la solicitud.');
  }
  return data;
}

async function subirFotografias(documentoId) {
  if (!fotosSeleccionadas.length) return;
  const formData = new FormData();
  fotosSeleccionadas.forEach((archivo) => formData.append('fotografias', archivo));
  await pedir(`/picudo/documentos/${documentoId}/fotografias`, {
    method: 'POST', auth: true, body: formData
  });
}

function limpiarPreview() {
  urlsPreview.forEach((url) => URL.revokeObjectURL(url));
  urlsPreview = [];
  fotosSeleccionadas = [];
  const entrada = $('picudo-fotografias');
  if (entrada) entrada.value = '';
  const preview = $('picudo-fotos-preview');
  if (preview) preview.innerHTML = '';
}

function mostrarPreview() {
  const preview = $('picudo-fotos-preview');
  if (!preview) return;
  urlsPreview.forEach((url) => URL.revokeObjectURL(url));
  urlsPreview = [];
  fotosSeleccionadas = Array.from($('picudo-fotografias').files || []);
  preview.innerHTML = fotosSeleccionadas.map((archivo) => {
    const url = URL.createObjectURL(archivo);
    urlsPreview.push(url);
    return `<div class="picudo-foto-item">${archivo.type.startsWith("video/") ? `<video src="${url}" controls style="max-width:100%;max-height:140px"></video>` : `<img src="${url}" alt="Vista previa de ${escaparHTML(archivo.name)}">`}<span>${escaparHTML(archivo.name)}</span></div>`;
  }).join('');
  if (fotosSeleccionadas.length > 10) {
    $('picudo-mensaje').textContent = 'Podés cargar hasta 10 archivos por vez.';
  }
}

function renderizarGaleria(archivos = []) {
  const contenedor = $('picudo-ver-fotografias');
  if (!archivos.length) {
    contenedor.innerHTML = '<p class="picudo-meta">Este documento todavía no tiene archivos multimedia.</p>';
    return;
  }
  const puedeEliminar = !!tokenActual();
  contenedor.innerHTML = archivos.map((archivo) => `
    <div class="picudo-foto-item">
      ${archivo.mime_type?.startsWith('video/')
        ? `<video src="${escaparHTML(archivo.url)}" controls preload="metadata" style="max-width:100%;max-height:220px"></video>`
        : `<a href="${escaparHTML(archivo.url)}" target="_blank" rel="noopener"><img src="${escaparHTML(archivo.url)}" alt="${escaparHTML(archivo.nombre_original || 'Imagen')}" loading="lazy"></a>`}
      <span>${escaparHTML(archivo.nombre_original || 'Archivo')}</span>
      ${puedeEliminar ? `<button type="button" class="picudo-foto-eliminar" data-eliminar-foto="${Number(archivo.id)}">Quitar archivo</button>` : ''}
    </div>`).join('');
  contenedor.querySelectorAll('[data-eliminar-foto]').forEach((boton) => {
    boton.addEventListener('click', async () => {
      if (!confirm('¿Querés quitar este archivo?')) return;
      try {
        await pedir(`/picudo/fotografias/${Number(boton.dataset.eliminarFoto)}`, { method: 'DELETE', auth: true });
        documentoActual = await pedir(`/picudo/documentos/${documentoActual.id}`);
        renderizarGaleria(documentoActual.fotografias || []);
        await cargarDocumentos();
      } catch (error) { alert(error.message); }
    });
  });
}

function abrirModal(id) {
  $(id).style.display = 'flex';
}
function cerrarModal(id) {
  $(id).style.display = 'none';
}

function renderizarDocumentos() {
  const lista = $('picudo-lista');
  const busqueda = $('picudo-buscar').value.trim().toLocaleLowerCase('es');
  const filtrados = documentosPicudo.filter((doc) => {
    const contenido = `${doc.titulo} ${doc.lugar || ''} ${doc.descripcion || ''} ${etiquetasTipo[doc.tipo] || doc.tipo || ''}`.toLocaleLowerCase('es');
    return contenido.includes(busqueda);
  });
  $('picudo-contador').textContent = `${filtrados.length} ${filtrados.length === 1 ? 'documento' : 'documentos'}`;

  if (!filtrados.length) {
    lista.innerHTML = `<div class="picudo-empty">${busqueda ? 'No hay documentos que coincidan con la búsqueda.' : 'Todavía no hay documentos registrados. Iniciá sesión y seleccioná “Nuevo documento” para agregar la primera actuación.'}</div>`;
    return;
  }

  lista.innerHTML = filtrados.map((doc) => `
    <article class="picudo-card">
      <div class="picudo-meta"><span class="picudo-tag">${escaparHTML(etiquetasTipo[doc.tipo] || doc.tipo || 'Actuación')}</span><span>${escaparHTML(fechaLegible(doc.fecha))}</span></div>
      <h3>${escaparHTML(doc.titulo)}</h3>
      ${doc.lugar ? `<div class="picudo-meta">⌖ ${escaparHTML(doc.lugar)}</div>` : ''}
      <p class="picudo-excerpt">${escaparHTML(doc.descripcion)}</p>
      <div class="picudo-card-actions"><button type="button" class="picudo-btn" data-ver-documento="${Number(doc.id)}">Abrir documento</button></div>
    </article>`).join('');

  lista.querySelectorAll('[data-ver-documento]').forEach((boton) => {
    boton.addEventListener('click', () => verDocumento(Number(boton.dataset.verDocumento)));
  });
}

async function cargarDocumentos() {
  $('picudo-lista').innerHTML = '<div class="picudo-empty">Cargando documentación…</div>';
  try {
    documentosPicudo = await pedir('/picudo/documentos');
    renderizarDocumentos();
  } catch (error) {
    $('picudo-lista').innerHTML = `<div class="picudo-empty">No se pudo cargar la documentación. Verificá que el backend esté iniciado en el puerto 3000.<br><br>${escaparHTML(error.message)}</div>`;
    $('picudo-contador').textContent = 'Sin conexión';
  }
}

function limpiarFormulario() {
  $('picudo-form').reset();
  $('picudo-fecha').value = fechaHoyLocal();
  $('picudo-mensaje').textContent = '';
  limpiarPreview();
  $('picudo-guardar').disabled = false;
  $('picudo-guardar').textContent = modoEdicion ? 'Guardar cambios' : 'Guardar documento';
}

function nuevoDocumento() {
  if (!tokenActual()) {
    $('login-mensaje').textContent = 'Iniciá sesión para crear documentos de actuación.';
    $('auth-modal').style.display = 'flex';
    return;
  }
  documentoActual = null;
  modoEdicion = false;
  limpiarFormulario();
  $('picudo-modal-titulo').textContent = 'Nuevo documento';
  abrirModal('picudo-modal');
}

function rellenarFormulario(doc) {
  $('picudo-titulo').value = doc.titulo || '';
  $('picudo-fecha').value = (doc.fecha || fechaHoyLocal()).slice(0, 10);
  $('picudo-tipo').value = doc.tipo || 'otra';
  $('picudo-lugar').value = doc.lugar || '';
  $('picudo-descripcion').value = doc.descripcion || '';
}

async function verDocumento(id) {
  try {
    documentoActual = await pedir(`/picudo/documentos/${id}`);
    $('picudo-ver-titulo').textContent = documentoActual.titulo;
    $('picudo-ver-meta').textContent = `${fechaLegible(documentoActual.fecha)} · ${etiquetasTipo[documentoActual.tipo] || documentoActual.tipo || 'Actuación'}`;
    $('picudo-ver-lugar').textContent = documentoActual.lugar ? `Lugar: ${documentoActual.lugar}` : 'Lugar no especificado';
    $('picudo-ver-descripcion').textContent = documentoActual.descripcion;
    renderizarGaleria(documentoActual.fotografias || []);
    $('picudo-ver-autor').textContent = documentoActual.creado_por ? `Registrado por: ${documentoActual.creado_por}` : '';
    const autenticado = !!tokenActual();
    $('picudo-ver-editar').style.display = autenticado ? '' : 'none';
    $('picudo-ver-eliminar').style.display = autenticado ? '' : 'none';
    abrirModal('picudo-ver-modal');
  } catch (error) {
    alert(error.message);
  }
}

async function guardarDocumento(evento) {
  evento.preventDefault();
  const documento = {
    titulo: $('picudo-titulo').value.trim(),
    fecha: $('picudo-fecha').value,
    tipo: $('picudo-tipo').value,
    lugar: $('picudo-lugar').value.trim(),
    descripcion: $('picudo-descripcion').value.trim()
  };
  if (!documento.titulo || !documento.fecha || !documento.descripcion) {
    $('picudo-mensaje').textContent = 'Completá el título, la fecha y la descripción.';
    return;
  }
  if (fotosSeleccionadas.length > 10) {
    $('picudo-mensaje').textContent = 'Podés cargar hasta 10 archivos por vez.';
    return;
  }
  if (fotosSeleccionadas.some((foto) => foto.size > 50 * 1024 * 1024)) {
    $('picudo-mensaje').textContent = 'Cada archivo debe pesar 50 MB o menos.';
    return;
  }
  const boton = $('picudo-guardar');
  boton.disabled = true;
  boton.textContent = 'Guardando…';
  $('picudo-mensaje').textContent = '';
  try {
    let documentoGuardado;
    if (modoEdicion && documentoActual) {
      documentoGuardado = await pedir(`/picudo/documentos/${documentoActual.id}`, { method: 'PUT', auth: true, body: JSON.stringify(documento) });
    } else {
      documentoGuardado = await pedir('/picudo/documentos', { method: 'POST', auth: true, body: JSON.stringify(documento) });
      // Si falla la carga de imágenes, el siguiente intento editará este
      // documento en lugar de crear un duplicado.
      documentoActual = documentoGuardado;
      modoEdicion = true;
      $('picudo-modal-titulo').textContent = 'Editar documento';
    }
    if (fotosSeleccionadas.length) await subirFotografias(documentoGuardado.id);
    limpiarPreview();
    cerrarModal('picudo-modal');
    cerrarModal('picudo-ver-modal');
    await cargarDocumentos();
  } catch (error) {
    $('picudo-mensaje').textContent = (documentoActual && modoEdicion ? 'El documento quedó guardado. ' : '') + error.message;
    boton.disabled = false;
    boton.textContent = modoEdicion ? 'Guardar cambios' : 'Guardar documento';
  }
}

function editarDocumento() {
  if (!documentoActual) return;
  modoEdicion = true;
  limpiarFormulario();
  rellenarFormulario(documentoActual);
  $('picudo-modal-titulo').textContent = 'Editar documento';
  cerrarModal('picudo-ver-modal');
  abrirModal('picudo-modal');
}

async function eliminarDocumento() {
  if (!documentoActual) return;
  if (!confirm(`¿Querés eliminar el documento “${documentoActual.titulo}”? Esta acción no se puede deshacer.`)) return;
  try {
    await pedir(`/picudo/documentos/${documentoActual.id}`, { method: 'DELETE', auth: true });
    cerrarModal('picudo-ver-modal');
    documentoActual = null;
    await cargarDocumentos();
  } catch (error) {
    alert(error.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  $('picudo-nuevo').addEventListener('click', nuevoDocumento);
  $('picudo-buscar').addEventListener('input', renderizarDocumentos);
  $('picudo-form').addEventListener('submit', guardarDocumento);
  $('picudo-fotografias').addEventListener('change', mostrarPreview);
  $('picudo-cancelar').addEventListener('click', () => cerrarModal('picudo-modal'));
  $('picudo-ver-listo').addEventListener('click', () => cerrarModal('picudo-ver-modal'));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { cerrarModal('picudo-modal'); cerrarModal('picudo-ver-modal'); } });
  $('picudo-ver-editar').addEventListener('click', editarDocumento);
  $('picudo-ver-eliminar').addEventListener('click', eliminarDocumento);
  ['picudo-modal', 'picudo-ver-modal'].forEach((id) => $(id).addEventListener('click', (evento) => {
    if (evento.target === $(id)) cerrarModal(id);
  }));
  cargarDocumentos();
  document.addEventListener('rol-verificado', () => { if (tokenActual()) cargarDocumentos(); });
});

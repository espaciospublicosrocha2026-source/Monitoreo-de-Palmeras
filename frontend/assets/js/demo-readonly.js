/* Modo demostración estático para GitHub Pages. No guarda ni modifica datos. */
(() => {
  const originalFetch = window.fetch.bind(window);
  let snapshotPromise;
  const snapshot = () => snapshotPromise ||= originalFetch(new URL('data/demo.json', document.baseURI).href).then(r => {
    if (!r.ok) throw new Error('No se pudo cargar la información de demostración');
    return r.json();
  });
  const response = (data, status=200) => new Response(JSON.stringify(data), {
    status, headers: {'Content-Type':'application/json; charset=utf-8'}
  });
  window.fetch = async (input, options={}) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = (options.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const path = new URL(url, location.href).pathname.replace(/\/+$/, '') || '/';
    if (path === '/palmeras' || path.endsWith('/palmeras')) {
      if (method !== 'GET') return response({error:'Demo de solo lectura'},403);
      const d = await snapshot(); return response(d.palmeras);
    }
    let m = path.match(/\/palmeras\/(\d+)\/intervenciones$/);
    if (m) {
      if (method !== 'GET') return response({error:'Demo de solo lectura'},403);
      const d=await snapshot(); return response(d.intervenciones.filter(x=>String(x.palmera_id)===m[1]));
    }
    m = path.match(/\/palmeras\/(\d+)$/);
    if (m) {
      if (method !== 'GET') return response({error:'Demo de solo lectura'},403);
      const d=await snapshot(); return response(d.palmeras.find(x=>String(x.id)===m[1]) || {error:'No encontrada'}, d.palmeras.some(x=>String(x.id)===m[1])?200:404);
    }
    if (path === '/resumen') { const d=await snapshot(); return response(d.resumen); }
    if (['/login','/logout','/auth/me'].includes(path)) return response({error:'Autenticación deshabilitada en la demostración'},403);
    if (method !== 'GET' && /^\/(intervenciones|archivo|documentos|jardineria|circulos|picudo)/.test(path)) return response({error:'Demo de solo lectura: los cambios no se guardan'},403);
    return originalFetch(input, options);
  };
  window.estaLogueado = () => false;
  document.documentElement.classList.add('modo-demo');
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('#btn-login, #auth-modal, #login, #modalLogin, a[href="acceso.html"]').forEach(el => el.remove());
    const notice=document.createElement('div');
    notice.textContent='VERSIÓN DEMOSTRATIVA · Información de consulta · Los cambios no se guardan';
    notice.style.cssText='position:sticky;top:0;z-index:99999;background:#173f32;color:#fff;text-align:center;padding:7px 12px;font:600 12px Manrope,Arial,sans-serif;letter-spacing:.3px';
    document.body.prepend(notice);
  });
})();

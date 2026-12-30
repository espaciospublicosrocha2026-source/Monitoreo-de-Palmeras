// En la versión demostrativa no existe inicio de sesión ni edición.
window.estaLogueado = () => false;
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('#btn-login, #auth-modal, #login, #modalLogin, a[href="acceso.html"]').forEach(el => el.remove());
});

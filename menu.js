const token = sessionStorage.getItem('tokenAplicacion');
const botonCerrarSesion = document.getElementById('cerrar-sesion');
const nombreServidor = sessionStorage.getItem('servidorAplicacion');
const saludoServidor = document.getElementById('nombre-servidor');

if (!token) {
  window.location.replace('index.html');
}

if (token && nombreServidor && saludoServidor) {
  saludoServidor.textContent = nombreServidor;
  saludoServidor.hidden = false;
}

botonCerrarSesion.addEventListener('click', cerrarSesion);

async function cerrarSesion() {
  botonCerrarSesion.disabled = true;
  try {
    if (token) {
      await llamarAppsScript({ accion: 'cerrarSesion', token: token });
    }
  } catch (error) {
    console.error('No se pudo revocar la sesión en el servidor.', error);
    window.alert('La sesión se cerrará en este navegador, pero no se pudo confirmar el cierre en el servidor.');
  } finally {
    sessionStorage.removeItem('tokenAplicacion');
    sessionStorage.removeItem('servidorAplicacion');
    window.location.replace('index.html');
  }
}

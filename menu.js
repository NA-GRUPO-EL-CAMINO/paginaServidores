const token = sessionStorage.getItem('tokenAplicacion');
const botonCerrarSesion = document.getElementById('cerrar-sesion');
const nombreServidor = sessionStorage.getItem('servidorAplicacion');
const saludoServidor = document.getElementById('nombre-servidor');
const panelCambiarClave = document.getElementById('panel-cambiar-clave');
const formularioCambiarClave = document.getElementById('form-cambiar-clave');
const campoClaveActual = document.getElementById('clave-actual');
const campoClaveNueva = document.getElementById('clave-nueva');
const campoConfirmarClaveNueva = document.getElementById('confirmar-clave-nueva');
const botonCambiarClave = document.getElementById('boton-cambiar-clave');
const textoCambiarClave = document.getElementById('texto-cambiar-clave');
const mensajeCambiarClave = document.getElementById('mensaje-cambiar-clave');

if (!token) {
  window.location.replace('index.html');
}

if (token && nombreServidor && saludoServidor) {
  saludoServidor.textContent = nombreServidor;
  saludoServidor.hidden = false;
  panelCambiarClave.hidden = false;
  formularioCambiarClave.addEventListener('submit', cambiarClavePropia);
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

async function cambiarClavePropia(evento) {
  evento.preventDefault();
  mensajeCambiarClave.textContent = '';
  mensajeCambiarClave.classList.remove('exito');

  if (campoClaveNueva.value !== campoConfirmarClaveNueva.value) {
    mensajeCambiarClave.textContent = 'La nueva clave y su confirmación no coinciden.';
    campoConfirmarClaveNueva.focus();
    return;
  }

  botonCambiarClave.disabled = true;
  textoCambiarClave.textContent = 'Actualizando…';
  try {
    await llamarAppsScript({
      accion: 'cambiarClavePropia',
      token: token,
      claveActual: campoClaveActual.value,
      claveNueva: campoClaveNueva.value
    });
    formularioCambiarClave.reset();
    mensajeCambiarClave.textContent = 'Tu clave se actualizó correctamente.';
    mensajeCambiarClave.classList.add('exito');
  } catch (error) {
    if (error.code === 'NO_AUTORIZADO') {
      sessionStorage.removeItem('tokenAplicacion');
      sessionStorage.removeItem('servidorAplicacion');
      window.location.replace('index.html');
      return;
    }
    mensajeCambiarClave.textContent = error.message || 'No se pudo actualizar tu clave.';
  } finally {
    botonCambiarClave.disabled = false;
    textoCambiarClave.textContent = 'Actualizar mi clave';
  }
}

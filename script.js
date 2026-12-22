const URL_APPS_SCRIPT = 'PEGA_AQUI_LA_URL_DE_IMPLEMENTACION';
const TIEMPO_LIMITE_MS = 15000;

const formulario = document.getElementById('formulario');
const campoClave = document.getElementById('clave');
const campoNonce = document.getElementById('nonce');
const botonEnviar = document.getElementById('boton-enviar');
const mensaje = document.getElementById('mensaje');
const marcoRespuesta = document.querySelector('iframe[name="respuesta-gas"]');

let noncePendiente = '';
let temporizador;

formulario.action = URL_APPS_SCRIPT;

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();
  mensaje.textContent = '';

  if (URL_APPS_SCRIPT === 'PEGA_AQUI_LA_URL_DE_IMPLEMENTACION') {
    mensaje.textContent = 'Falta configurar la URL de implementación de Apps Script.';
    return;
  }

  noncePendiente = crearNonce();
  campoNonce.value = noncePendiente;
  botonEnviar.disabled = true;
  botonEnviar.textContent = 'Verificando…';
  temporizador = window.setTimeout(mostrarErrorConexion, TIEMPO_LIMITE_MS);
  formulario.submit();
});

window.addEventListener('message', (evento) => {
  if (evento.source !== marcoRespuesta.contentWindow ||
      !evento.data ||
      evento.data.nonce !== noncePendiente) {
    return;
  }

  window.clearTimeout(temporizador);
  restablecerFormulario();

  if (evento.data.valida) {
    document.getElementById('formulario-clave').classList.add('oculto');
    document.getElementById('acceso-concedido').classList.remove('oculto');
    return;
  }

  mensaje.textContent = 'La clave no es correcta. Inténtalo de nuevo.';
  campoClave.focus();
  campoClave.select();
});

function crearNonce() {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function restablecerFormulario() {
  noncePendiente = '';
  botonEnviar.disabled = false;
  botonEnviar.textContent = 'Verificar';
}

function mostrarErrorConexion() {
  restablecerFormulario();
  mensaje.textContent = 'No se pudo verificar la clave. Revisa la conexión e inténtalo de nuevo.';
}

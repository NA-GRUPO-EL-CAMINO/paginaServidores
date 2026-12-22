const URL_APPS_SCRIPT = 'https://script.google.com/macros/s/AKfycbyopXinSK4M0Wja7N30_9l2OSUpDEJzRs7T3tagxHuVEub9QQ74ZTIYuCdPNc3_sUcpEQ/exec';
const TIEMPO_LIMITE_MS = 15000;

const formulario = document.getElementById('formulario');
const campoClave = document.getElementById('clave');
const campoNonce = document.getElementById('nonce');
const botonEnviar = document.getElementById('boton-enviar');
const mensaje = document.getElementById('mensaje');

let noncePendiente = '';
let temporizador;

formulario.action = URL_APPS_SCRIPT;

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();
  mensaje.textContent = '';

  noncePendiente = crearNonce();
  campoNonce.value = noncePendiente;
  botonEnviar.disabled = true;
  botonEnviar.textContent = 'Verificando…';
  temporizador = window.setTimeout(mostrarErrorConexion, TIEMPO_LIMITE_MS);
  formulario.submit();
});

window.addEventListener('message', (evento) => {
  if (!/^https:\/\/(?:[a-z0-9-]+-)?script\.googleusercontent\.com$/i.test(evento.origin) ||
      !evento.data ||
      evento.data.nonce !== noncePendiente ||
      typeof evento.data.valida !== 'boolean') {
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

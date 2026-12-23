const URL_APPS_SCRIPT = 'https://script.google.com/macros/s/AKfycbyopXinSK4M0Wja7N30_9l2OSUpDEJzRs7T3tagxHuVEub9QQ74ZTIYuCdPNc3_sUcpEQ/exec';
const ORIGEN_RESPUESTA = /^https:\/\/(?:[a-z0-9-]+-)?script\.googleusercontent\.com$/i;
const TIEMPO_LIMITE_API_MS = 15000;
let solicitudesApiActivas = 0;

function llamarAppsScript(parametros) {
  return new Promise((resolve, reject) => {
    const marco = document.querySelector('iframe[name="respuesta-gas"]');
    if (!marco) {
      reject(new Error('No se encontró el canal de respuesta del servidor.'));
      return;
    }

    const nonce = crearNonceApi();
    const formularioApi = document.createElement('form');
    formularioApi.method = 'post';
    formularioApi.action = URL_APPS_SCRIPT;
    formularioApi.target = marco.name;
    formularioApi.className = 'marco-oculto';

    let solicitudFinalizada = false;
    let temporizador;

    Object.keys(parametros).forEach((nombre) => {
      const entrada = document.createElement('input');
      entrada.type = 'hidden';
      entrada.name = nombre;
      entrada.value = String(parametros[nombre] == null ? '' : parametros[nombre]);
      formularioApi.appendChild(entrada);
    });

    const entradaNonce = document.createElement('input');
    entradaNonce.type = 'hidden';
    entradaNonce.name = 'nonce';
    entradaNonce.value = nonce;
    formularioApi.appendChild(entradaNonce);

    const limpiar = () => {
      if (solicitudFinalizada) {
        return;
      }
      solicitudFinalizada = true;
      window.clearTimeout(temporizador);
      window.removeEventListener('message', recibirRespuesta);
      formularioApi.remove();
      ocultarCargaApi();
    };

    const recibirRespuesta = (evento) => {
      if (!ORIGEN_RESPUESTA.test(evento.origin) ||
          !evento.data ||
          evento.data.nonce !== nonce) {
        return;
      }

      limpiar();
      if (typeof evento.data.ok !== 'boolean') {
        const error = new Error('Apps Script está desactualizado. Copia el nuevo Code.gs y vuelve a implementar la aplicación web.');
        error.code = 'BACKEND_DESACTUALIZADO';
        reject(error);
        return;
      }

      if (!evento.data.ok) {
        const error = new Error(evento.data.error || 'El servidor no pudo completar la solicitud.');
        error.code = evento.data.code || 'ERROR_SERVIDOR';
        reject(error);
        return;
      }

      resolve(evento.data);
    };

    temporizador = window.setTimeout(() => {
      limpiar();
      reject(new Error('No se recibió respuesta del servidor. Revisa la conexión e inténtalo de nuevo.'));
    }, TIEMPO_LIMITE_API_MS);

    window.addEventListener('message', recibirRespuesta);
    mostrarCargaApi(parametros.accion);
    try {
      document.body.appendChild(formularioApi);
      formularioApi.submit();
    } catch (error) {
      limpiar();
      reject(error);
    }
  });
}

function mostrarCargaApi(accion) {
  let overlay = document.getElementById('loading-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'loading-overlay';
    overlay.className = 'loading-overlay';
    overlay.hidden = true;
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-live', 'polite');
    overlay.innerHTML =
      '<div class="loading-watermark" aria-hidden="true"><img src="assets/na-logo.png" alt=""></div>' +
      '<div class="loading-card"><span class="loading-spinner" aria-hidden="true"></span>' +
      '<span id="loading-texto" class="loading-texto"></span></div>';
    document.body.appendChild(overlay);
  }

  solicitudesApiActivas += 1;
  const textos = {
    verificar: 'Verificando clave…',
    listarServidores: 'Cargando servidores…',
    guardarActa: 'Guardando acta…',
    cambiarClavePropia: 'Actualizando tu clave…',
    obtenerEstadisticas: 'Calculando estadísticas…',
    cerrarSesion: 'Cerrando sesión…'
  };
  const texto = overlay.querySelector('#loading-texto');
  texto.textContent = textos[accion] || 'Conectando…';
  overlay.hidden = false;
}

function ocultarCargaApi() {
  solicitudesApiActivas = Math.max(0, solicitudesApiActivas - 1);
  if (solicitudesApiActivas === 0) {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
      overlay.hidden = true;
    }
  }
}

function crearNonceApi() {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

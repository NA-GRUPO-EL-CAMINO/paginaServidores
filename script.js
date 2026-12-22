const formulario = document.getElementById('formulario');
const campoClave = document.getElementById('clave');
const botonEnviar = document.getElementById('boton-enviar');
const textoBotonEnviar = document.getElementById('boton-enviar-texto');
const botonVerClave = document.getElementById('boton-ver-clave');
const mensaje = document.getElementById('mensaje');

botonVerClave.addEventListener('click', () => {
  const mostrarClave = campoClave.type === 'password';
  const etiqueta = mostrarClave ? 'Ocultar clave' : 'Mostrar clave';

  campoClave.type = mostrarClave ? 'text' : 'password';
  botonVerClave.setAttribute('aria-label', etiqueta);
  botonVerClave.setAttribute('aria-pressed', String(mostrarClave));
  botonVerClave.title = etiqueta;
  campoClave.focus();
});

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  mensaje.textContent = '';
  botonEnviar.disabled = true;
  textoBotonEnviar.textContent = 'Verificando…';

  try {
    const respuesta = await llamarAppsScript({
      accion: 'verificar',
      clave: campoClave.value
    });

    if (!respuesta.valida) {
      mensaje.textContent = 'La clave no es correcta. Inténtalo de nuevo.';
      campoClave.focus();
      campoClave.select();
      return;
    }

    if (!respuesta.token) {
      throw new Error('El servidor no inició una sesión válida.');
    }

    sessionStorage.removeItem('servidorAplicacion');
    if (respuesta.rol === 'servidor' &&
        typeof respuesta.servidor === 'string' &&
        respuesta.servidor.trim()) {
      sessionStorage.setItem('servidorAplicacion', respuesta.servidor.trim());
    }

    sessionStorage.setItem('tokenAplicacion', respuesta.token);
    window.location.replace('menu.html');
  } catch (error) {
    mensaje.textContent = error.message || 'No se pudo verificar la clave. Inténtalo de nuevo.';
  } finally {
    botonEnviar.disabled = false;
    textoBotonEnviar.textContent = 'Ingresar';
  }
});
